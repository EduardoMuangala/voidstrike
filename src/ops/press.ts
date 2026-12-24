import * as THREE from 'three';

/**
 * Presses pictures while they load, so that they take a quarter of the memory on the graphics card, or less. The files stay
 * small and common; the card itself packs every square of 4x4 pixels into 16 bytes: two colours and, for each pixel, one of some
 * steps between them. Cards of computers read this as BC7 (mode 6, sixteen steps), those of telephones and tablets as ASTC (eight steps, or four
 * where the picture has holes). Whatever shares its memory with everything else needs this most.
 */
interface Kind { need: string; srgb: number; plain: number; tail: string }
const VS = '#version 300 es\nvoid main(){ gl_Position = vec4( vec2( gl_VertexID & 1, gl_VertexID >> 1 ) * 4. - 1., 0., 1. ); }';
const FS = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
uniform sampler2D t; uniform vec2 px; uniform float lod, gamma, clear; out uvec4 o;
void ends( vec4 e, out vec4 q, out float p ) {
  // seven bits for each channel and one that all of them share
  vec4 a = clamp( floor( e * .5 + .5 ), 0., 127. ), b = clamp( floor( ( e - 1. ) * .5 + .5 ), 0., 127. ), da = a * 2. - e, db = b * 2. + 1. - e, k = vec4( 1., 1., 1., clear );
  p = dot( da * da, k ) < dot( db * db, k ) ? 0. : 1.; q = p < .5 ? a : b;
}
void main() {
  bool holes = clear > .5; float STEPS = LEVELS;
  vec4 c[ 16 ], m = vec4( 0. ), lo = vec4( 255. ), hi = vec4( 0. ); vec2 at = floor( gl_FragCoord.xy ) * 4. + .5;
  for ( int i = 0; i < 16; i++ ) {
    vec4 v = textureLod( t, min( ( at + vec2( i & 3, i >> 2 ) ) * px, 1. - px * .5 ), lod );
    if ( gamma > .5 ) v.rgb = mix( v.rgb * 12.92, 1.055 * pow( max( v.rgb, vec3( 1e-6 ) ), vec3( 1. / 2.4 ) ) - .055, step( .0031308, v.rgb ) );
    v = clamp( v * 255., 0., 255. ); c[ i ] = v; m += v; lo = min( lo, v ); hi = max( hi, v );
  }
  m /= 16.;
  // the line through the colours of the square along which they differ most
  mat4 C = mat4( 0. );
  for ( int i = 0; i < 16; i++ ) { vec4 d = c[ i ] - m; C += outerProduct( d, d ); }
  vec4 a = hi - lo + .01;
  for ( int i = 0; i < 5; i++ ) { a = C * a; a /= max( max( abs( a.x ), abs( a.y ) ), max( abs( a.z ), abs( a.w ) ) ) + 1e-6; }
  a /= max( length( a ), 1e-6 ); float s0 = 0., s1 = 0.;
  for ( int i = 0; i < 16; i++ ) { float q = dot( c[ i ] - m, a ); s0 = min( s0, q ); s1 = max( s1, q ); }
  vec4 e0 = clamp( m + a * s0, 0., 255. ), e1 = clamp( m + a * s1, 0., 255. );
  // which step each pixel takes, and then the two colours that suit these steps best
  for ( int k = 0; k < 2; k++ ) {
    vec4 d = e1 - e0, X = vec4( 0. ), Y = vec4( 0. ); float dd = dot( d, d ), A = 0., B = 0., D = 0.; if ( dd < 1. ) break;
    for ( int i = 0; i < 16; i++ ) { float w = floor( clamp( dot( c[ i ] - e0, d ) / dd, 0., 1. ) * STEPS + .5 ) / STEPS, v = 1. - w; A += v * v; B += v * w; D += w * w; X += c[ i ] * v; Y += c[ i ] * w; }
    float det = A * D - B * B; if ( det < .001 ) break;
    e0 = clamp( ( X * D - Y * B ) / det, 0., 255. ); e1 = clamp( ( Y * A - X * B ) / det, 0., 255. );
  }
  PACK
}`;
const BC7: Kind = { need: 'EXT_texture_compression_bptc', srgb: 0x8e8d, plain: 0x8e8c, tail: `
  vec4 q0, q1; float p0, p1; ends( e0, q0, p0 ); ends( e1, q1, p1 );
  vec4 r0 = q0 * 2. + p0, d = q1 * 2. + p1 - r0; float dd = max( dot( d, d ), 1e-6 ), flip = 0.; uint n[ 16 ];
  for ( int i = 0; i < 16; i++ ) {
    float w = floor( clamp( dot( c[ i ] - r0, d ) / dd, 0., 1. ) * 15. + .5 );
    // the first pixel has no room for its highest bit, so it must be nearer to the first colour
    if ( i == 0 && w > 7.5 ) flip = 1.;
    n[ i ] = uint( flip > .5 ? 15. - w : w );
  }
  uvec4 a0 = uvec4( flip > .5 ? q1 : q0 ), a1 = uvec4( flip > .5 ? q0 : q1 ); uint b0 = uint( flip > .5 ? p1 : p0 ), b1 = uint( flip > .5 ? p0 : p1 );
  o = uvec4( 64u | a0.r << 7 | a1.r << 14 | a0.g << 21 | a1.g << 28, a1.g >> 4 | a0.b << 3 | a1.b << 10 | a0.a << 17 | a1.a << 24 | b0 << 31,
    b1 | n[ 0 ] << 1 | n[ 1 ] << 4 | n[ 2 ] << 8 | n[ 3 ] << 12 | n[ 4 ] << 16 | n[ 5 ] << 20 | n[ 6 ] << 24 | n[ 7 ] << 28,
    n[ 8 ] | n[ 9 ] << 4 | n[ 10 ] << 8 | n[ 11 ] << 12 | n[ 12 ] << 16 | n[ 13 ] << 20 | n[ 14 ] << 24 | n[ 15 ] << 28 );` };
const ASTC: Kind = { need: 'WEBGL_compressed_texture_astc', srgb: 0x93d0, plain: 0x93b0, tail: `
  vec4 q0 = clamp( floor( e0 + .5 ), 0., 255. ), q1 = clamp( floor( e1 + .5 ), 0., 255. );
  // the darker colour comes first, or the card would read the two in another way
  if ( q0.r + q0.g + q0.b > q1.r + q1.g + q1.b ) { vec4 x = q0; q0 = q1; q1 = x; }
  if ( ! holes ) q0.a = q1.a = 255.;
  uvec4 u = uvec4( q0 ), v = uvec4( q1 ); vec4 d = q1 - q0; float dd = max( dot( d, d ), 1e-6 ); int B = holes ? 2 : 3; uint w3 = 0u, w2 = 0u;
  // the steps stand at the end of the sixteen bytes and are written backwards
  for ( int i = 0; i < 16; i++ ) {
    uint k = uint( floor( clamp( dot( ( c[ i ] - q0 ) * vec4( 1., 1., 1., holes ? 1. : 0. ), d ) / dd, 0., 1. ) * STEPS + .5 ) );
    for ( int b = 0; b < B; b++ ) if ( ( ( k >> b ) & 1u ) == 1u ) { int s = B * i + b; if ( s < 32 ) w3 |= 1u << ( 31 - s ); else w2 |= 1u << ( 63 - s ); }
  }
  uint E = u.r | v.r << 8 | u.g << 16 | v.g << 24, F = u.b | v.b << 8; if ( holes ) F |= u.a << 16 | v.a << 24;
  o = uvec4( ( holes ? 66u | 12u << 13 : 83u | 8u << 13 ) | E << 17, E >> 15 | F << 17, F >> 15 | w2, w3 );` };
type Image = TexImageSource & { width: number; height: number };
const levels = (w: number, h: number) => Math.floor(Math.log2(Math.max(w, h))) + 1;

/** The picture is on the card now; nobody needs the file any more. */
export function forget(t: THREE.Texture) { const im = t.image as unknown; t.dispose(); if (im instanceof HTMLImageElement) im.src = ''; t.source = new THREE.TextureSource(null); }

export class Press {
  /** Is there memory to spare? Otherwise all pictures come in half the size. */
  fine = true;
  /** Can this card do it, and does what comes out look like what went in? */
  ok = false;
  /** The name of what they are packed as. */
  get form() { return !this.ok ? 'nenhuma' : this.kind === BC7 ? 'BC7' : 'ASTC'; }
  /** Bytes that the pictures take now, and that they would have taken. */
  bytes = 0;
  raw = 0;
  private gl: WebGL2RenderingContext;
  private r: THREE.WebGLRenderer;
  private prog: WebGLProgram | null = null;
  private at: Record<string, WebGLUniformLocation | null> = {};
  private fb: WebGLFramebuffer | null = null;
  private out: WebGLTexture | null = null;
  private pbo: WebGLBuffer | null = null;
  private vao: WebGLVertexArrayObject | null = null;
  /** Which of the two ways of packing this card can read. */
  private kind: Kind | null = null;
  constructor(r: THREE.WebGLRenderer) {
    this.r = r;
    this.gl = r.getContext() as WebGL2RenderingContext;
    for (const k of [BC7, ASTC]) { if (this.ok) break; try { this.kind = k; this.ok = this.build(k) && this.check(); } catch { this.ok = false; } }
    r.resetState();
  }

  private build(kind: Kind) {
    const gl = this.gl;
    if (!gl.getExtension(kind.need)) return false;
    const text = FS.replace('LEVELS', kind === BC7 ? '15.' : 'holes ? 3. : 7.').replace('PACK', kind.tail);
    const p = (this.prog = gl.createProgram()!);
    for (const [k, t] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, text]] as const) { const s = gl.createShader(k)!; gl.shaderSource(s, t); gl.compileShader(s); gl.attachShader(p, s); gl.deleteShader(s); }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return false;
    for (const n of ['t', 'px', 'lod', 'gamma', 'clear']) this.at[n] = gl.getUniformLocation(p, n);
    this.vao = gl.createVertexArray();
    return true;
  }
  private side = 0;
  /** The table on which the squares are packed: as large as the largest picture needs, and gone when all is done. */
  private table(n: number) {
    const gl = this.gl;
    if (n <= this.side) return;
    this.clear();
    this.side = n;
    this.out = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.out);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32UI, n, n);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    this.fb = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.out, 0);
    this.pbo = gl.createBuffer();
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, this.pbo);
    gl.bufferData(gl.PIXEL_PACK_BUFFER, n * n * 16, gl.STREAM_COPY);
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
  }
  private clear() { const gl = this.gl; gl.deleteTexture(this.out); gl.deleteFramebuffer(this.fb); gl.deleteBuffer(this.pbo); this.out = this.fb = this.pbo = null; this.side = 0; }

  /** Packs a small picture, reads it back and compares. */
  private check() {
    const gl = this.gl, n = 16, d = new Uint8Array(n * n * 4), got = new Uint8Array(n * n * 4);
    // colours that change along one line only, which is what a square can hold exactly
    for (let i = 0; i < n * n; i++) { const q = ((i % n) + ((i / n) | 0)) * 8; d.set([q, 250 - q, 40 + q / 2, 255], i * 4); }
    while (gl.getError()) { /* what happened before is not its doing */ }
    const src = this.upload(n, n, 1, false, () => gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, n, n, gl.RGBA, gl.UNSIGNED_BYTE, d));
    const t = gl.createTexture(), fb = gl.createFramebuffer(), plain = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texStorage2D(gl.TEXTURE_2D, 1, this.kind!.plain, n, n);
    this.squeeze(src, n, n, 0, false, false, t!, gl.TEXTURE_2D, 0, 0);
    // drawn once more, by the simplest means there are
    const p = gl.createProgram()!;
    for (const [k, s_] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, '#version 300 es\nprecision highp float; uniform sampler2D t; out vec4 o; void main(){ o = texelFetch( t, ivec2( gl_FragCoord.xy ), 0 ); }']] as const) { const s = gl.createShader(k)!; gl.shaderSource(s, s_); gl.compileShader(s); gl.attachShader(p, s); gl.deleteShader(s); }
    gl.linkProgram(p);
    gl.bindTexture(gl.TEXTURE_2D, plain);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, n, n);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, plain, 0);
    gl.useProgram(p);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.viewport(0, 0, n, n);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.readPixels(0, 0, n, n, gl.RGBA, gl.UNSIGNED_BYTE, got);
    const bad = gl.getError();
    for (const x of [src, t, plain]) gl.deleteTexture(x);
    gl.deleteFramebuffer(fb);
    gl.deleteProgram(p);
    let off = 0;
    for (let i = 0; i < d.length; i++) off = Math.max(off, Math.abs(d[i] - got[i]));
    return !bad && off < 7;
  }

  /** The picture as it is, only until it has been packed. */
  private upload(w: number, h: number, mips: number, srgb: boolean, fill: () => void) {
    const gl = this.gl, t = gl.createTexture()!;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texStorage2D(gl.TEXTURE_2D, mips, srgb ? gl.SRGB8_ALPHA8 : gl.RGBA8, w, h);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    fill();
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips > 1 ? gl.LINEAR_MIPMAP_NEAREST : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (mips > 1) gl.generateMipmap(gl.TEXTURE_2D);
    return t;
  }

  /** Packs one size of `src` into one size (and layer) of `to`. */
  private squeeze(src: WebGLTexture, w: number, h: number, lod: number, srgb: boolean, clear: boolean, to: WebGLTexture, kind: number, level: number, layer: number) {
    const gl = this.gl, bw = Math.ceil(w / 4), bh = Math.ceil(h / 4), f = srgb ? this.kind!.srgb : this.kind!.plain, n = bw * bh * 16;
    this.table(Math.max(bw, bh));
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb);
    gl.useProgram(this.prog);
    gl.bindVertexArray(this.vao);
    for (const k of [gl.DEPTH_TEST, gl.BLEND, gl.CULL_FACE, gl.SCISSOR_TEST, gl.STENCIL_TEST, gl.SAMPLE_ALPHA_TO_COVERAGE]) gl.disable(k);
    gl.colorMask(true, true, true, true);
    gl.viewport(0, 0, bw, bh);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, src);
    gl.uniform1i(this.at.t, 0);
    gl.uniform2f(this.at.px, 1 / w, 1 / h);
    gl.uniform1f(this.at.lod, lod);
    gl.uniform1f(this.at.gamma, srgb ? 1 : 0);
    gl.uniform1f(this.at.clear, clear ? 1 : 0.01);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    // from the card to the card, without passing through the program
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, this.pbo);
    gl.pixelStorei(gl.PACK_ALIGNMENT, 4);
    gl.readPixels(0, 0, bw, bh, gl.RGBA_INTEGER, gl.UNSIGNED_INT, 0);
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
    gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, this.pbo);
    gl.bindTexture(kind, to);
    if (kind === gl.TEXTURE_2D) gl.compressedTexSubImage2D(kind, level, 0, 0, w, h, f, n, 0);
    else gl.compressedTexSubImage3D(kind, level, 0, 0, layer, w, h, 1, f, n, 0);
    gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, null);
    this.bytes += n;
  }

  /** Gives a texture its finished form: no larger than `max`, packed if the card can. The picture itself may then be forgotten. */
  texture(t: THREE.Texture, max: number, clear = false): THREE.Texture {
    const im = t.image as Image | null;
    if (!im?.width || (t as THREE.ExternalTexture).isExternalTexture) return t;
    const srgb = t.colorSpace === THREE.SRGBColorSpace, gl = this.gl;
    let W = im.width, H = im.height, skip = 0;
    while (Math.max(W >> skip, H >> skip) > max) skip++;
    const mips = t.generateMipmaps || skip ? levels(W, H) : 1, src = this.upload(W, H, mips, srgb, () => { gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, t.flipY); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, im); });
    // squares of four must fit
    const four = (n: number) => (this.ok ? Math.max(4, Math.round(n / 4) * 4) : n);
    W = four(im.width >> skip);
    H = four(im.height >> skip);
    const n = t.generateMipmaps ? levels(W, H) : 1, to = this.room(gl.TEXTURE_2D, n, srgb, W, H, 1, t);
    for (let i = 0; i < n; i++) { const w = Math.max(1, W >> i), h = Math.max(1, H >> i); if (this.ok) this.squeeze(src, w, h, i + skip, srgb, clear, to, gl.TEXTURE_2D, i, 0); else this.copy(src, i + skip, to, i, w, h); this.raw += w * h * 4; }
    gl.deleteTexture(src);
    this.finish();
    return this.wrap(to, t);
  }
  /** The same for a picture that the card has painted itself, with all its sizes and an outline. */
  drawn(rt: THREE.WebGLRenderTarget, max: number): THREE.Texture {
    const gl = this.gl, t = rt.texture, src = (this.r.properties.get(t) as { __webglTexture: WebGLTexture }).__webglTexture, srgb = t.colorSpace === THREE.SRGBColorSpace;
    let skip = 0;
    while (Math.max(rt.width >> skip, rt.height >> skip) > max) skip++;
    const W = rt.width >> skip, H = rt.height >> skip, n = levels(W, H), to = this.room(gl.TEXTURE_2D, n, srgb, W, H, 1, t);
    gl.bindTexture(gl.TEXTURE_2D, src);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_NEAREST);
    for (let i = 0; i < n; i++) { const w = Math.max(1, W >> i), h = Math.max(1, H >> i); if (this.ok) this.squeeze(src, w, h, i + skip, srgb, true, to, gl.TEXTURE_2D, i, 0); else this.copy(src, i + skip, to, i, w, h); this.raw += w * h * 4; }
    this.finish();
    return this.wrap(to, t);
  }

  /** The room for it, with the way in which it is read. */
  private room(kind: number, n: number, srgb: boolean, w: number, h: number, d: number, t: THREE.Texture) {
    const gl = this.gl, to = gl.createTexture()!, f = this.ok ? (srgb ? this.kind!.srgb : this.kind!.plain) : srgb ? gl.SRGB8_ALPHA8 : gl.RGBA8, wrap = (k: number) => (k === THREE.RepeatWrapping ? gl.REPEAT : k === THREE.MirroredRepeatWrapping ? gl.MIRRORED_REPEAT : gl.CLAMP_TO_EDGE);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(kind, to);
    if (kind === gl.TEXTURE_2D) gl.texStorage2D(kind, n, f, w, h); else gl.texStorage3D(kind, n, f, w, h, d);
    gl.texParameteri(kind, gl.TEXTURE_MIN_FILTER, n > 1 ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    gl.texParameteri(kind, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(kind, gl.TEXTURE_WRAP_S, wrap(t.wrapS));
    gl.texParameteri(kind, gl.TEXTURE_WRAP_T, wrap(t.wrapT));
    return to;
  }
  /** Where the card cannot pack, the smaller size is all there is to win. */
  private copy(src: WebGLTexture, from: number, to: WebGLTexture, level: number, w: number, h: number) {
    const gl = this.gl;
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.fb ??= gl.createFramebuffer());
    gl.framebufferTexture2D(gl.READ_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, src, from);
    gl.bindTexture(gl.TEXTURE_2D, to);
    gl.copyTexSubImage2D(gl.TEXTURE_2D, level, 0, 0, 0, 0, w, h);
    this.bytes += w * h * 4;
  }
  private wrap(to: WebGLTexture, t: THREE.Texture) {
    const e = new THREE.ExternalTexture(to);
    e.name = t.name; e.channel = t.channel; e.colorSpace = t.colorSpace; e.wrapS = t.wrapS; e.wrapT = t.wrapT; e.flipY = t.flipY;
    e.offset.copy(t.offset); e.repeat.copy(t.repeat); e.rotation = t.rotation; e.center.copy(t.center);
    e.addEventListener('dispose', () => this.gl.deleteTexture(to));
    return e;
  }

  /** Tiles of one size on top of each other, so that different surfaces can share one draw. */
  stack(tiles: Image[], srgb: boolean, size: number): THREE.Texture | null {
    if (!this.ok) return null;
    const gl = this.gl, t = new THREE.Texture(), n = levels(size, size);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    const to = this.room(gl.TEXTURE_2D_ARRAY, n, srgb, size, size, tiles.length, t);
    tiles.forEach((im, d) => {
      let skip = 0;
      while (im.width >> skip > size) skip++;
      const src = this.upload(im.width, im.height, levels(im.width, im.height), srgb, () => gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, im));
      for (let i = 0; i < n; i++) { const w = Math.max(1, size >> i); this.squeeze(src, w, w, i + skip, srgb, false, to, gl.TEXTURE_2D_ARRAY, i, d); this.raw += w * w * 4; }
      gl.deleteTexture(src);
    });
    this.finish();
    return this.wrap(to, t);
  }

  /** Packs all pictures of a model and lets go of the files they came from. */
  model(root: THREE.Object3D, max: number) {
    const done = new Map<THREE.Texture, THREE.Texture>(), mats = new Set<THREE.MeshStandardMaterial>();
    root.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined; if (m?.isMeshStandardMaterial) mats.add(m); });
    for (const m of mats) for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap'] as const) {
      const t = m[k];
      if (!t) continue;
      if (!done.has(t)) done.set(t, this.texture(t, max));
      m[k] = done.get(t)!;
    }
    for (const t of done.keys()) forget(t);
  }
  /** Tells the renderer that somebody else has been at the card. */
  finish() { this.r.resetState(); }
  /** Everything is packed: nothing of the work is left behind. */
  rest() { this.clear(); this.finish(); }
}
