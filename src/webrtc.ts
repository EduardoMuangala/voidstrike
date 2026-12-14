export type PeerStatus = 'connecting' | 'connected' | 'closed';

export interface PeerLink {
  id: string;
  status: PeerStatus;
  ping: number | null;
}

interface SignalMsg {
  kind: 'offer' | 'answer' | 'ice';
  sdp?: RTCSessionDescriptionInit;
  candidate?: RTCIceCandidateInit;
  /** A teammate-to-teammate voice-only connection (see meshLinks), not the host star link. */
  mesh?: boolean;
}

// The dedicated relay server (server/ in this repo) — replaces Supabase Realtime as the
// transport for both game data and WebRTC voice signaling. One always-on WebSocket per
// client to a real server, instead of STUN-only P2P that simply fails on some networks.
const RELAY_URL = 'wss://voidstrike-production-32c3f6e6.up.railway.app';
const ICE_SERVERS: RTCIceServer[] = [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun1.l.google.com:19302' }];

interface VoiceLink {
  pc: RTCPeerConnection;
  audioSender: RTCRtpSender | null;
  audioEl: HTMLAudioElement | null;
}

/**
 * Game data (snapshots, input, kills, ...) goes over one WebSocket to the dedicated relay
 * server — every client in the room, reachable regardless of NAT/firewall, no STUN needed.
 * Voice still uses direct WebRTC (RTCPeerConnection, audio-only) for real P2P latency, but
 * now signals over this same WebSocket instead of Supabase Realtime.
 */
export class RoomNet {
  private ws: WebSocket;
  private wsOpen = false;
  private wsQueue: string[] = [];
  private voiceLinks = new Map<string, VoiceLink>();
  private meshVoiceLinks = new Map<string, VoiceLink>();
  private peerPing = new Map<string, number | null>();
  private pingTimer = 0;
  onUpdate: (peers: PeerLink[]) => void = () => {};
  onMessage: (fromId: string, data: unknown) => void = () => {};

  private selfId: string;
  private isHost: boolean;
  private hostId: string;

  constructor(roomId: string, selfId: string, isHost: boolean, hostId: string) {
    this.selfId = selfId;
    this.isHost = isHost;
    this.hostId = hostId;
    this.ws = new WebSocket(`${RELAY_URL}/?room=${encodeURIComponent(roomId)}&peer=${encodeURIComponent(selfId)}`);
    this.ws.onopen = () => {
      this.wsOpen = true;
      for (const raw of this.wsQueue) this.ws.send(raw);
      this.wsQueue = [];
      this.notify();
    };
    this.ws.onclose = () => {
      this.wsOpen = false;
      this.notify();
    };
    this.ws.onmessage = (e) => {
      let envelope: { from: string; data: unknown };
      try {
        envelope = JSON.parse(e.data);
      } catch {
        return;
      }
      this.onFrom(envelope.from, envelope.data);
    };
    this.pingTimer = window.setInterval(() => {
      for (const id of this.peerPing.keys()) this.wsSend(id, { t: 'ping', n: performance.now() });
    }, 2000);
  }

  private wsSend(to: string | null, data: unknown) {
    const raw = JSON.stringify({ to, data });
    if (this.wsOpen) this.ws.send(raw);
    else this.wsQueue.push(raw);
  }

  private onFrom(from: string, data: unknown) {
    if (!this.peerPing.has(from)) {
      this.peerPing.set(from, null);
      this.wsSend(from, { t: 'ping', n: performance.now() });
      this.notify();
    }
    const d = data as { t?: string; n?: number; kind?: string };
    if (d?.t === 'ping') {
      this.wsSend(from, { t: 'pong', n: d.n });
    } else if (d?.t === 'pong' && typeof d.n === 'number') {
      this.peerPing.set(from, Math.max(0, Math.round(performance.now() - d.n)));
      this.notify();
    } else if (d?.kind === 'offer' || d?.kind === 'answer' || d?.kind === 'ice') {
      void this.onSignal(from, d as SignalMsg);
    } else {
      this.onMessage(from, data);
    }
  }

  /** Reserves the audio m-line up front (no track yet) so sending voice later never needs
   *  renegotiation — used for both the host voice link and a teammate mesh link. */
  private newVoiceLink(peerId: string, map: Map<string, VoiceLink>): VoiceLink {
    map.get(peerId)?.pc.close();
    map.get(peerId)?.audioEl?.remove();
    const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
    const link: VoiceLink = { pc, audioSender: null, audioEl: null };
    map.set(peerId, link);
    const mesh = map === this.meshVoiceLinks;
    pc.onicecandidate = (e) => {
      if (e.candidate) this.wsSend(peerId, { kind: 'ice', candidate: e.candidate.toJSON(), mesh });
    };
    link.audioSender = pc.addTransceiver('audio', { direction: 'sendrecv' }).sender;
    pc.ontrack = (e) => {
      // The transceiver is reserved up front (see above) and fires this before any real
      // audio exists, with no associated stream yet — build one from the receiver's own
      // track rather than relying on e.streams[0].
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

  /** Called once we know who our teammates are — opens the voice link to the host (if it
   *  isn't us) so push-to-talk has somewhere to send audio even with no teammate guests. */
  connectVoiceToHost() {
    if (this.isHost || this.voiceLinks.has(this.hostId)) return;
    void this.openVoiceOffer(this.hostId, this.voiceLinks, false);
  }

  /**
   * Opens a direct voice-only connection to each given teammate (skipping the host, which
   * uses connectVoiceToHost, and anyone already linked). Whoever's id sorts first sends the
   * offer, so both sides don't race to connect at once.
   */
  connectMesh(teammatePeerIds: string[]) {
    for (const peerId of teammatePeerIds) {
      if (peerId === this.selfId || peerId === this.hostId || this.meshVoiceLinks.has(peerId)) continue;
      if (this.selfId < peerId) void this.openVoiceOffer(peerId, this.meshVoiceLinks, true);
    }
  }

  private async openVoiceOffer(peerId: string, map: Map<string, VoiceLink>, mesh: boolean) {
    const link = this.newVoiceLink(peerId, map);
    const offer = await link.pc.createOffer();
    await link.pc.setLocalDescription(offer);
    this.wsSend(peerId, { kind: 'offer', sdp: link.pc.localDescription!, mesh });
  }

  private async onSignal(from: string, msg: SignalMsg) {
    const map = msg.mesh ? this.meshVoiceLinks : this.voiceLinks;
    if (msg.kind === 'offer') {
      // Anyone can receive a voice offer here: a guest from the host (connectVoiceToHost),
      // or any teammate from another teammate (connectMesh) — no host-only gate needed,
      // since the relay server already scopes delivery to the room.
      const link = this.newVoiceLink(from, map);
      await link.pc.setRemoteDescription(msg.sdp!);
      this.forceSendrecv(link.pc);
      const answer = await link.pc.createAnswer();
      await link.pc.setLocalDescription(answer);
      this.wsSend(from, { kind: 'answer', sdp: link.pc.localDescription!, mesh: msg.mesh });
    } else if (msg.kind === 'answer') {
      await map.get(from)?.pc.setRemoteDescription(msg.sdp!);
    } else if (msg.kind === 'ice') {
      await map.get(from)?.pc.addIceCandidate(msg.candidate!).catch(() => {});
    }
  }

  /** Chromium answers "recvonly" for an audio transceiver with no track attached yet,
   *  even though it was created with direction 'sendrecv' — force it back so we can
   *  still push voice into it later via replaceTrack. */
  private forceSendrecv(pc: RTCPeerConnection) {
    for (const t of pc.getTransceivers()) if (t.receiver.track.kind === 'audio') t.direction = 'sendrecv';
  }

  /** Send to everyone in the room (the relay server fans it out; for the host that's every
   *  guest, for a guest that's just the host, since only the host reads guest messages). */
  broadcast(data: unknown) {
    this.wsSend(null, data);
  }

  /** Send to one specific peer only (the host talking to one guest, or a guest talking to the host). */
  sendTo(peerId: string, data: unknown) {
    this.wsSend(peerId, data);
  }

  isConnectedTo(_peerId: string) {
    return this.wsOpen;
  }

  /** Current status/ping for every peer we've exchanged a message with, polled on demand
   *  (e.g. once a second by the in-match HUD). */
  peers(): PeerLink[] {
    return Array.from(this.peerPing.entries()).map(([id, ping]) => ({ id, status: this.wsOpen ? 'connected' : 'closed', ping }));
  }

  /**
   * Push-to-talk, filtered per peer: `track` is the local mic track (or null when not
   * holding the talk button/key), `teammateIds` says who should actually hear it — every
   * voice connection already has an audio slot reserved, so this never needs to
   * renegotiate, just swap what each one is sending.
   */
  setVoice(track: MediaStreamTrack | null, teammateIds: ReadonlySet<string>) {
    for (const map of [this.voiceLinks, this.meshVoiceLinks]) {
      for (const [id, link] of map) {
        // Every meshVoiceLinks entry is a teammate by construction (see connectMesh), so this
        // only really filters voiceLinks, where the only entry is the host (ally or not).
        const want = track && teammateIds.has(id) ? track : null;
        if (link.audioSender && link.audioSender.track !== want) link.audioSender.replaceTrack(want).catch(() => {});
      }
    }
  }

  private notify() {
    this.onUpdate(this.peers());
  }

  dispose() {
    clearInterval(this.pingTimer);
    for (const link of [...this.voiceLinks.values(), ...this.meshVoiceLinks.values()]) {
      link.pc.close();
      link.audioEl?.remove();
    }
    this.voiceLinks.clear();
    this.meshVoiceLinks.clear();
    this.ws.close();
  }
}
