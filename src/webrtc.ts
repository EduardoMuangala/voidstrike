import { supabase } from './supabase';

export type PeerStatus = 'connecting' | 'connected' | 'closed';

export interface PeerLink {
  id: string;
  status: PeerStatus;
  ping: number | null;
}

interface SignalMsg {
  to: string;
  from: string;
  kind: 'offer' | 'answer' | 'ice';
  sdp?: RTCSessionDescriptionInit;
  candidate?: RTCIceCandidateInit;
  /** A teammate-to-teammate voice-only connection (see meshLinks), not the host star link. */
  mesh?: boolean;
}

interface RelayMsg {
  to: string | null; // null = everyone in the room
  from: string;
  data: unknown;
}

// Public, free STUN servers — just for NAT traversal discovery, no game traffic goes through them.
const ICE_SERVERS: RTCIceServer[] = [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun1.l.google.com:19302' }];

interface Link {
  pc: RTCPeerConnection;
  /** Reliable + ordered — one-shot events where losing or reordering one is a real problem. */
  dc: RTCDataChannel | null;
  /** Unordered, no retransmits — high-frequency state that the next update supersedes anyway
   *  (snapshots, guest input, shot tracers). A lost packet on `dc` stalls *everything* behind
   *  it until it's retransmitted; this channel just drops it and moves on, so one bad packet
   *  can't freeze the world for a beat and then jump. */
  dcFast: RTCDataChannel | null;
  status: PeerStatus;
  ping: number | null;
  pingTimer: number;
  audioSender: RTCRtpSender | null;
  audioEl: HTMLAudioElement | null;
}

/**
 * Direct peer-to-peer connections between everyone in a room, star-shaped
 * around the host. Supabase Realtime Broadcast is the "introduction
 * service" (it carries the WebRTC offer/answer/ICE candidates) — once
 * connected, game traffic goes straight between browsers, not through Supabase.
 *
 * STUN-only (no TURN server, no extra infrastructure) can't traverse every
 * real network pairing — some users simply never reach a direct P2P link.
 * For those, broadcast()/sendTo() fall back to relaying through the same
 * Supabase channel already used for signaling, so the room still works
 * (slightly higher latency) instead of silently going nowhere.
 */
export class RoomNet {
  private channel: ReturnType<typeof supabase.channel>;
  private links = new Map<string, Link>();
  /** Voice-only connections directly between teammates (the star above only links everyone to the host). */
  private meshLinks = new Map<string, Link>();
  onUpdate: (peers: PeerLink[]) => void = () => {};
  onMessage: (fromId: string, data: unknown) => void = () => {};

  private selfId: string;
  private isHost: boolean;
  private hostId: string;

  constructor(roomId: string, selfId: string, isHost: boolean, hostId: string) {
    this.selfId = selfId;
    this.isHost = isHost;
    this.hostId = hostId;
    this.channel = supabase.channel(`webrtc:${roomId}`, { config: { broadcast: { self: false } } });
    this.channel.on('broadcast', { event: 'signal' }, ({ payload }) => this.onSignal(payload as SignalMsg));
    this.channel.on('broadcast', { event: 'relay' }, ({ payload }) => this.onRelay(payload as RelayMsg));
    this.channel.subscribe((status) => {
      if (status === 'SUBSCRIBED' && !this.isHost) this.connectToHost();
    });
  }

  private send(msg: SignalMsg) {
    this.channel.send({ type: 'broadcast', event: 'signal', payload: msg });
  }

  /** Reserves the audio m-line up front (no track yet) on a fresh connection, for either the
   *  star (host) link or a teammate mesh link — sending voice later never needs renegotiation. */
  private newLink(peerId: string, map: Map<string, Link>, onIce: (candidate: RTCIceCandidateInit) => void): Link {
    const old = map.get(peerId);
    old?.pc.close();
    old?.audioEl?.remove();
    const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
    const link: Link = { pc, dc: null, dcFast: null, status: 'connecting', ping: null, pingTimer: 0, audioSender: null, audioEl: null };
    map.set(peerId, link);
    pc.onicecandidate = (e) => {
      if (e.candidate) onIce(e.candidate.toJSON());
    };
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'failed' || pc.connectionState === 'closed' || pc.connectionState === 'disconnected') {
        link.status = 'closed';
        this.notify();
      }
    };
    link.audioSender = pc.addTransceiver('audio', { direction: 'sendrecv' }).sender;
    pc.ontrack = (e) => {
      // The transceiver is reserved up front (see above) and fires this before
      // any real audio exists, with no associated stream yet — build one from
      // the receiver's own track rather than relying on e.streams[0].
      const audio = link.audioEl || new Audio();
      audio.autoplay = true;
      audio.srcObject = e.streams[0] || new MediaStream([e.track]);
      if (!link.audioEl) {
        link.audioEl = audio;
        document.body.appendChild(audio);
      }
    };
    return link;
  }

  private openLink(peerId: string): Link {
    return this.newLink(peerId, this.links, (candidate) => this.send({ to: peerId, from: this.selfId, kind: 'ice', candidate }));
  }

  private openMeshLink(peerId: string): Link {
    return this.newLink(peerId, this.meshLinks, (candidate) => this.send({ to: peerId, from: this.selfId, kind: 'ice', candidate, mesh: true }));
  }

  /**
   * Opens a direct voice-only connection to each given teammate (skipping the host and
   * anyone already linked) — the star above only connects everyone to the host, so two
   * guests on the same team need this to hear each other. Whoever's id sorts first sends
   * the offer, so both sides don't race to connect at once.
   */
  connectMesh(teammatePeerIds: string[]) {
    for (const peerId of teammatePeerIds) {
      if (peerId === this.selfId || peerId === this.hostId || this.meshLinks.has(peerId)) continue;
      if (this.selfId < peerId) this.openMeshOffer(peerId);
    }
  }

  private async openMeshOffer(peerId: string) {
    const link = this.openMeshLink(peerId);
    const offer = await link.pc.createOffer();
    await link.pc.setLocalDescription(offer);
    this.send({ to: peerId, from: this.selfId, kind: 'offer', sdp: link.pc.localDescription!, mesh: true });
  }

  /** `fast` picks which slot on the Link this channel fills — ping/pong and status tracking
   *  only happen on the reliable one, so the two channels' onopen/onclose don't race each other. */
  private wireDataChannel(peerId: string, dc: RTCDataChannel, fast: boolean) {
    const link = this.links.get(peerId);
    if (!link) return;
    if (fast) link.dcFast = dc;
    else link.dc = dc;
    dc.onopen = () => {
      if (fast) return;
      link.status = 'connected';
      this.notify();
      link.pingTimer = window.setInterval(() => {
        if (dc.readyState === 'open') dc.send(JSON.stringify({ t: 'ping', n: performance.now() }));
      }, 2000);
      dc.send(JSON.stringify({ t: 'ping', n: performance.now() }));
    };
    dc.onclose = () => {
      if (fast) return;
      link.status = 'closed';
      clearInterval(link.pingTimer);
      this.notify();
    };
    dc.onmessage = (e) => {
      let msg: { t: string; n?: number };
      try {
        msg = JSON.parse(e.data);
      } catch {
        return;
      }
      if (msg.t === 'ping') dc.send(JSON.stringify({ t: 'pong', n: msg.n }));
      else if (msg.t === 'pong' && typeof msg.n === 'number') {
        link.ping = Math.max(0, Math.round(performance.now() - msg.n));
        this.notify();
      } else this.onMessage(peerId, msg);
    };
  }

  private connectToHost() {
    const link = this.openLink(this.hostId);
    this.wireDataChannel(this.hostId, link.pc.createDataChannel('game'), false);
    this.wireDataChannel(this.hostId, link.pc.createDataChannel('game-fast', { ordered: false, maxRetransmits: 0 }), true);
    link.pc
      .createOffer()
      .then((offer) => link.pc.setLocalDescription(offer))
      .then(() => this.send({ to: this.hostId, from: this.selfId, kind: 'offer', sdp: link.pc.localDescription! }));
  }

  private async onSignal(msg: SignalMsg) {
    if (msg.to !== this.selfId) return;
    if (msg.mesh) return this.onMeshSignal(msg);
    if (msg.kind === 'offer' && this.isHost) {
      const link = this.openLink(msg.from);
      link.pc.ondatachannel = (e) => this.wireDataChannel(msg.from, e.channel, e.channel.label === 'game-fast');
      await link.pc.setRemoteDescription(msg.sdp!);
      this.forceSendrecv(link.pc);
      const answer = await link.pc.createAnswer();
      await link.pc.setLocalDescription(answer);
      this.send({ to: msg.from, from: this.selfId, kind: 'answer', sdp: link.pc.localDescription! });
    } else if (msg.kind === 'answer') {
      await this.links.get(msg.from)?.pc.setRemoteDescription(msg.sdp!);
    } else if (msg.kind === 'ice') {
      await this.links.get(msg.from)?.pc.addIceCandidate(msg.candidate!).catch(() => {});
    }
  }

  private async onMeshSignal(msg: SignalMsg) {
    if (msg.kind === 'offer') {
      const link = this.openMeshLink(msg.from);
      await link.pc.setRemoteDescription(msg.sdp!);
      this.forceSendrecv(link.pc);
      const answer = await link.pc.createAnswer();
      await link.pc.setLocalDescription(answer);
      this.send({ to: msg.from, from: this.selfId, kind: 'answer', sdp: link.pc.localDescription!, mesh: true });
    } else if (msg.kind === 'answer') {
      await this.meshLinks.get(msg.from)?.pc.setRemoteDescription(msg.sdp!);
    } else if (msg.kind === 'ice') {
      await this.meshLinks.get(msg.from)?.pc.addIceCandidate(msg.candidate!).catch(() => {});
    }
  }

  /** Chromium answers "recvonly" for an audio transceiver with no track attached yet,
   *  even though it was created with direction 'sendrecv' — force it back so we can
   *  still push voice into it later via replaceTrack. */
  private forceSendrecv(pc: RTCPeerConnection) {
    for (const t of pc.getTransceivers()) if (t.receiver.track.kind === 'audio') t.direction = 'sendrecv';
  }

  /**
   * Send to everyone directly connected (for the host: all guests; for a guest: just the host).
   * `reliable` (default true) picks the channel: false is for high-frequency state that the
   * next update supersedes anyway (snapshots, shot tracers) — see the Link.dcFast comment.
   */
  broadcast(data: unknown, reliable = true) {
    let allOpen = this.links.size > 0;
    const json = JSON.stringify(data);
    for (const link of this.links.values()) {
      const dc = reliable ? link.dc : link.dcFast;
      if (dc?.readyState === 'open') dc.send(json);
      else allOpen = false;
    }
    // Some peer isn't (yet, or ever) reachable P2P — relay it through Supabase too.
    if (!allOpen) this.channel.send({ type: 'broadcast', event: 'relay', payload: { to: null, from: this.selfId, data } });
  }

  /** Send to one specific peer only (the host talking to one guest, or a guest talking to the host). */
  sendTo(peerId: string, data: unknown, reliable = true) {
    const link = this.links.get(peerId);
    const dc = reliable ? link?.dc : link?.dcFast;
    if (dc?.readyState === 'open') dc.send(JSON.stringify(data));
    else this.channel.send({ type: 'broadcast', event: 'relay', payload: { to: peerId, from: this.selfId, data } });
  }

  private onRelay(msg: RelayMsg) {
    if (msg.from === this.selfId || (msg.to !== null && msg.to !== this.selfId)) return;
    // Already getting this peer's data over the real P2P link — ignore the relayed copy.
    if (this.links.get(msg.from)?.dc?.readyState === 'open') return;
    this.onMessage(msg.from, msg.data);
  }

  isConnectedTo(peerId: string) {
    return this.links.get(peerId)?.status === 'connected';
  }

  /** Current status/ping for every peer, polled on demand (e.g. once a second by the in-match HUD). */
  peers(): PeerLink[] {
    return Array.from(this.links.entries()).map(([id, l]) => ({ id, status: l.status, ping: l.ping }));
  }

  /**
   * Push-to-talk, filtered per peer: `track` is the local mic track (or null when not
   * holding the talk button/key), `teammateIds` says who should actually hear it — every
   * connection already has an audio slot reserved (see openLink), so this never needs to
   * renegotiate, just swap what each one is sending.
   */
  setVoice(track: MediaStreamTrack | null, teammateIds: ReadonlySet<string>) {
    for (const map of [this.links, this.meshLinks]) {
      for (const [id, link] of map) {
        // Every meshLinks entry is a teammate by construction (see connectMesh), so this
        // only really filters this.links, where the host is linked to allies and foes alike.
        const want = track && teammateIds.has(id) ? track : null;
        if (link.audioSender && link.audioSender.track !== want) link.audioSender.replaceTrack(want).catch(() => {});
      }
    }
  }

  private notify() {
    this.onUpdate(Array.from(this.links.entries()).map(([id, l]) => ({ id, status: l.status, ping: l.ping })));
  }

  dispose() {
    for (const link of this.links.values()) {
      clearInterval(link.pingTimer);
      link.dc?.close();
      link.pc.close();
      link.audioEl?.remove();
    }
    this.links.clear();
    supabase.removeChannel(this.channel);
  }
}
