import * as THREE from 'three';
import type { Preset } from './detail';

const VS = 'varying vec2 uv0; void main(){ uv0 = uv; gl_Position = vec4( position.xy, 0., 1. ); }';
export const NEAR = 0.03, FAR = 160;

/** The body-worn camera: sun shafts, bloom, automatic exposure and a cheap wide lens. */
export class Lens {
  damage = 0;
  dead = 0;
  private quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  private cam = new THREE.Camera();
  private main: THREE.WebGLRenderTarget;
  private vol: THREE.WebGLRenderTarget;
  private vol2: THREE.WebGLRenderTarget;
  private soft: THREE.ShaderMaterial;
  private mips: THREE.WebGLRenderTarget[] = [];
  private ups: THREE.WebGLRenderTarget[] = [];
  private lum: THREE.WebGLRenderTarget[];
  private down: THREE.ShaderMaterial;
  private up: THREE.ShaderMaterial;
  private meter: THREE.ShaderMaterial;
  private shaft: THREE.ShaderMaterial;
  private out: THREE.ShaderMaterial;
  private prev = new THREE.Matrix4();
  private vp = new THREE.Matrix4();
  private first = true;
  private air = true;
  private r: THREE.WebGLRenderer;
  private sun: THREE.DirectionalLight;

  constructor(r: THREE.WebGLRenderer, sun: THREE.DirectionalLight) {
    this.r = r;
    this.sun = sun;
    const hf = { type: THREE.HalfFloatType, depthBuffer: false };
    // half the memory traffic of RGBA16F where the GPU can draw to it
    const small = r.extensions.has('EXT_color_buffer_float');
    const lean = small ? { format: THREE.RGBFormat, type: THREE.UnsignedInt101111Type } : { type: THREE.HalfFloatType };
    this.main = new THREE.WebGLRenderTarget(1, 1, { ...lean, samples: 4, depthTexture: new THREE.DepthTexture(1, 1, THREE.UnsignedIntType) });
    this.vol = new THREE.WebGLRenderTarget(1, 1, hf);
    this.vol2 = new THREE.WebGLRenderTarget(1, 1, hf);
    for (let i = 0; i < 6; i++) this.mips.push(new THREE.WebGLRenderTarget(1, 1, { ...lean, depthBuffer: false }));
    for (let i = 0; i < 5; i++) this.ups.push(new THREE.WebGLRenderTarget(1, 1, { ...lean, depthBuffer: false }));
    this.lum = [0, 1].map(() => new THREE.WebGLRenderTarget(1, 1, { ...hf, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }));
    const sm = (fs: string, u: Record<string, unknown>) =>
      new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: 'varying vec2 uv0;' + fs, depthTest: false, depthWrite: false, uniforms: Object.fromEntries(Object.entries(u).map(([k, value]) => [k, { value }])) });
    this.down = sm(`uniform sampler2D t; uniform vec2 px; void main(){ vec3 c = vec3( 0. );
      for ( int i = 0; i < 4; i++ ) { vec2 o = vec2( i % 2, i / 2 ) * 2. - 1.; c += min( texture2D( t, uv0 + o * px ).rgb, 60. ); } gl_FragColor = vec4( c * .25, 1. ); }`, { t: null, px: new THREE.Vector2() });
    this.up = sm(`uniform sampler2D t, b; uniform vec2 px; void main(){ vec3 c = texture2D( t, uv0 ).rgb * 4.;
      for ( int i = 0; i < 4; i++ ) { vec2 o = vec2( i % 2, i / 2 ) * 2. - 1.; c += texture2D( t, uv0 + o * px ).rgb * 1. + texture2D( t, uv0 + o.xy * vec2( 1, 0 ) * px * float( i % 3 > 0 ? 1 : -1 ) ).rgb * 0.; }
      gl_FragColor = vec4( mix( texture2D( b, uv0 ).rgb, c / 8., .62 ), 1. ); }`, { t: null, b: null, px: new THREE.Vector2() });
    // centre-weighted meter, quick to stop down and slow to open up
    this.meter = sm(`uniform sampler2D t, p; uniform float dt, first; void main(){ float s = 0., w = 0.;
      for ( int y = 0; y < 9; y++ ) for ( int x = 0; x < 9; x++ ) { vec2 u = ( vec2( x, y ) + .5 ) / 9.; float k = exp( -dot( u - .5, u - .5 ) * 5. );
        s += log( max( dot( min( texture2D( t, u ).rgb, 14. ), vec3( .25, .65, .1 ) ), .002 ) ) * k; w += k; }
      float l = exp( s / w ), o = texture2D( p, vec2( .5 ) ).r; float sp = l > o ? 3.2 : 1.1;
      gl_FragColor = vec4( first > .5 ? l : mix( o, l, 1. - exp( -dt * sp ) ) ); }`, { t: null, p: null, dt: 0, first: 1 });
    this.shaft = sm(`uniform sampler2D d; uniform highp sampler2DShadow s; uniform mat4 inv, sm; uniform vec3 eye, col, dir; uniform float time;
      float n( vec2 p ) { ivec2 i = ivec2( p ) & 3; int a = i.x ^ i.y; return ( float( ( ( a & 1 ) << 3 ) | ( ( i.y & 1 ) << 2 ) | ( a & 2 ) | ( ( i.y & 2 ) >> 1 ) ) + .5 ) / 16.; }
      void main(){ vec4 q = inv * vec4( vec3( uv0, texture2D( d, uv0 ).r ) * 2. - 1., 1. ); vec3 w = q.xyz / q.w - eye; float L = min( length( w ), 16. ); vec3 r = normalize( w );
        float st = L / float( STEPS ), a = 0.; float j = n( gl_FragCoord.xy );
        for ( int i = 0; i < STEPS; i++ ) { vec3 p = eye + r * st * ( float( i ) + j ); vec4 c = sm * vec4( p, 1. );
          float dust = .75 + .25 * sin( p.x * 2.3 + time * .2 + sin( p.y * 3.1 - time * .13 ) * 1.7 ) * sin( p.z * 1.9 - time * .1 );
          a += texture( s, vec3( c.xy, c.z - .0004 ) ) * dust; }
        float g = .62, mu = dot( r, dir ); float ph = ( 1. - g * g ) / pow( 1. + g * g - 2. * g * mu, 1.5 ) * .08 + .035;
        gl_FragColor = vec4( col * a * st * ph * .034 + vec3( .5, .62, .75 ) * ( 1. - exp( -L * .008 ) ) * .16, L ); }`,
      { d: this.main.depthTexture, s: null, inv: new THREE.Matrix4(), sm: null, eye: new THREE.Vector3(), col: new THREE.Vector3(), dir: new THREE.Vector3(), time: 0 });
    // the 4x4 dither pattern averages out exactly over a 4x4 box, skipping other surfaces
    this.soft = sm(`uniform sampler2D t; void main(){ ivec2 p = ivec2( gl_FragCoord.xy ), m = textureSize( t, 0 ) - 1; float z = texelFetch( t, p, 0 ).a; vec4 s = vec4( 0. );
      for ( int y = -2; y < 2; y++ ) for ( int x = -2; x < 2; x++ ) { vec4 c = texelFetch( t, clamp( p + ivec2( x, y ), ivec2( 0 ), m ), 0 ); float w = abs( c.a - z ) < .12 * z + .05 ? 1. : .02; s += vec4( c.rgb, 1. ) * w; }
      gl_FragColor = vec4( s.rgb / s.a, z ); }`, { t: null });
    this.out = sm(`uniform sampler2D t, v, b, l, d; uniform mat4 cur, old; uniform vec2 res; uniform float shut, air, time, hurt, dead, asp;
      float h( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * .1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
      // equidistant wide lens squeezed out of a rectilinear render
      vec2 lens( vec2 u, float k ) { vec2 p = ( u - .5 ) * vec2( asp, 1. ) * 2.; float m = length( vec2( asp, 1. ) ), r = length( p ) / m; float th = .98 * k;
        return p * ( tan( r * th ) / tan( th ) / max( r, 1e-4 ) ) / vec2( asp, 1. ) * .5 + .5; }
      // take shafts from the half-size texel that sits on the same surface
      vec3 haze( vec2 u ) { float z = 2. * ${NEAR} * ${FAR}. / ( ${FAR + NEAR} - ( texture2D( d, u ).r * 2. - 1. ) * ${FAR - NEAR} ); ivec2 n = textureSize( v, 0 ); vec2 p = u * vec2( n ) - .5; ivec2 b = ivec2( floor( p ) ); vec2 f = fract( p ); vec4 s = vec4( 0. );
        for ( int i = 0; i < 4; i++ ) { ivec2 o = ivec2( i & 1, i >> 1 ); vec4 k = texelFetch( v, clamp( b + o, ivec2( 0 ), n - 1 ), 0 ); vec2 q = mix( 1. - f, f, vec2( o ) ); s += vec4( k.rgb, 1. ) * ( q.x * q.y + .001 ) / ( .02 + abs( k.a - min( z, 15.9 ) ) / min( z, 15.9 ) ); }
        return s.rgb / s.a; }
      vec3 tone( vec3 x ) { x = max( x, 0. ); vec3 y = x * ( 1. + x * .055 ) / ( 1. + x * .72 ); return y * 1.02; }
      void main(){
        float glitch = dead * step( .82, h( vec2( floor( uv0.y * 34. ), floor( time * 13. ) ) ) );
        vec2 u = uv0; u.x += glitch * ( h( vec2( floor( time * 21. ), floor( uv0.y * 34. ) ) ) - .5 ) * .16;
        vec2 c = lens( u, 1. ); vec2 e = u - .5; float r2 = dot( e, e );
        // blur along the camera's own movement
        vec4 w = cur * vec4( vec3( c, .9999 ) * 2. - 1., 1. ); vec4 o = old * vec4( w.xyz / w.w, 1. ); vec2 mv = clamp( ( c - ( o.xy / o.w * .5 + .5 ) ) * shut, -.035, .035 );
        if ( texture2D( d, c ).r < .93 ) mv *= .12;
        vec2 ca = e * ( .0011 + r2 * .010 ); float j = h( gl_FragCoord.xy + time ) - .5; vec3 s = vec3( 0. );
        vec2 mp = mv * res; int N = dot( mp, mp ) < 1.5 ? 1 : 5;
        for ( int i = 0; i < N; i++ ) { vec2 q = N == 1 ? c : c + mv * ( ( float( i ) + j ) / 5. - .4 ); s += vec3( texture2D( t, q + ca ).r, texture2D( t, q ).g, texture2D( t, q - ca ).b ); }
        s /= float( N );
        // the oversharpened look of a small sensor
        vec2 px = 1.3 / res; vec3 n = texture2D( t, c + vec2( px.x, 0. ) ).rgb + texture2D( t, c - vec2( px.x, 0. ) ).rgb + texture2D( t, c + vec2( 0., px.y ) ).rgb + texture2D( t, c - vec2( 0., px.y ) ).rgb;
        float still = exp( -dot( mv, mv ) * 90000. ); s = max( s + clamp( s - n * .25, -.35 * s, .35 * s ) * .75 * still, 0. );
        if ( air > .5 ) s += haze( c ); vec3 bl = texture2D( b, c ).rgb; s = mix( s, bl, .085 );
        float L = texture2D( l, vec2( .5 ) ).r; float ex = clamp( .66 / pow( L, .78 ), .14, 4. ); s *= ex;
        s *= 1. - smoothstep( .16, .62, r2 ) * .75; s = tone( s * 1.35 );
        s = pow( s, vec3( 1. / 2.2 ) ); float y = dot( s, vec3( .3, .59, .11 ) );
        s = mix( vec3( y ), s, .80 ); s = mix( s, s * vec3( .95, 1.02, 1.01 ), 1. - y ); s = smoothstep( -.035, 1.04, s );
        // noise grows with gain, plus faint compression blocks
        float g = .018 + .030 * smoothstep( .3, 3., ex ); vec2 gp = floor( gl_FragCoord.xy / 1.5 ); float f = floor( time * 30. );
        float ns = h( gp + f * 17.3 ) + h( gp + f * 5.1 + 91. ) - 1.; vec3 cn = vec3( h( floor( gp * .5 ) + f ), h( floor( gp * .5 ) + f + 40. ), h( floor( gp * .5 ) + f + 80. ) ) - .5;
        s += ( ns * g + cn * g * .7 ) * ( 1.15 - y ); s += ( h( floor( gl_FragCoord.xy / 8. ) + floor( time * 4. ) ) - .5 ) * .010 * ( 1. - y );
        float ed = smoothstep( .10, .5, r2 ); s = mix( s, vec3( y * .55, y * .10, y * .07 ) , clamp( hurt * ( .25 + ed * 1.1 ), 0., .9 ) );
        s *= 1. - dead * .45; s = mix( s, vec3( dot( s, vec3( .33 ) ) ), dead * .7 );
        // rounded housing
        vec2 q = abs( e ) * 2.; float lim = pow( pow( q.x, 7. ) + pow( q.y, 7. ), 1. / 7. ); s *= 1. - smoothstep( 1.0, 1.045, lim );
        gl_FragColor = vec4( s, 1. ); }`,
      { t: null, v: null, b: null, l: null, d: this.main.depthTexture, cur: new THREE.Matrix4(), old: this.prev, res: new THREE.Vector2(), shut: 0.45, air: 1, time: 0, hurt: 0, dead: 0, asp: 1 });
    this.shaft.defines = { STEPS: 14 };
    this.quad.frustumCulled = false;
  }

  resize(sw: number, sh: number, q: Preset) {
    const w = Math.round(sw * q.over), h = Math.round(sh * q.over);
    if (this.main.samples !== q.samples) { this.main.dispose(); this.main.samples = q.samples; }
    this.air = q.shafts > 0;
    this.shaft.defines.STEPS = Math.max(1, q.shafts);
    this.shaft.needsUpdate = true;
    this.main.setSize(w, h);
    this.vol.setSize(w >> 1, h >> 1);
    this.vol2.setSize(w >> 1, h >> 1);
    this.mips.forEach((m, i) => m.setSize(Math.max(2, w >> (i + 1)), Math.max(2, h >> (i + 1))));
    this.ups.forEach((m, i) => m.setSize(Math.max(2, w >> (i + 1)), Math.max(2, h >> (i + 1))));
    this.out.uniforms.res.value.set(w, h);
    this.out.uniforms.asp.value = w / h;
  }

  private pass(m: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null) {
    this.quad.material = m;
    this.r.setRenderTarget(to);
    this.r.render(this.quad, this.cam);
  }

  render(scene: THREE.Scene, cam: THREE.PerspectiveCamera, time: number, dt: number) {
    const r = this.r;
    r.setRenderTarget(this.main);
    r.render(scene, cam);
    this.vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    const inv = this.out.uniforms.cur.value.copy(this.vp).invert();
    const s = this.shaft.uniforms;
    if (this.air && this.sun.shadow.map) {
      s.s.value = this.sun.shadow.map.depthTexture;
      s.sm.value = this.sun.shadow.matrix;
      s.inv.value.copy(inv);
      s.eye.value.setFromMatrixPosition(cam.matrixWorld);
      s.col.value.set(this.sun.color.r, this.sun.color.g, this.sun.color.b).multiplyScalar(this.sun.intensity);
      s.dir.value.copy(this.sun.position).sub(this.sun.target.position).normalize();
      s.time.value = time;
      this.pass(this.shaft, this.vol);
      this.soft.uniforms.t.value = this.vol.texture;
      this.pass(this.soft, this.vol2);
    }
    let src = this.main;
    for (const m of this.mips) {
      this.down.uniforms.t.value = src.texture;
      this.down.uniforms.px.value.set(0.5 / m.width, 0.5 / m.height);
      this.pass(this.down, m);
      src = m;
    }
    for (let i = this.ups.length - 1; i >= 0; i--) {
      const low = i === this.ups.length - 1 ? this.mips[i + 1] : this.ups[i + 1];
      this.up.uniforms.t.value = low.texture;
      this.up.uniforms.b.value = this.mips[i].texture;
      this.up.uniforms.px.value.set(1 / low.width, 1 / low.height);
      this.pass(this.up, this.ups[i]);
    }
    const [a, b] = this.lum;
    Object.assign(this.meter.uniforms.t, { value: this.mips[4].texture });
    this.meter.uniforms.p.value = a.texture;
    this.meter.uniforms.dt.value = dt;
    this.meter.uniforms.first.value = this.first ? 1 : 0;
    this.pass(this.meter, b);
    this.lum.reverse();
    const o = this.out.uniforms;
    if (this.first) this.prev.copy(this.vp);
    this.first = false;
    o.t.value = this.main.texture;
    o.v.value = this.vol2.texture;
    o.b.value = this.ups[0].texture;
    o.l.value = b.texture;
    o.air.value = this.air ? 1 : 0;
    // same exposure time whatever the frame rate, so slow frames do not smear
    o.shut.value = 0.45 * Math.min(1, 1 / 60 / Math.max(dt, 0.004));
    o.time.value = time % 100;
    o.hurt.value = this.damage;
    o.dead.value = this.dead;
    this.pass(this.out, null);
    this.prev.copy(this.vp);
  }
}
