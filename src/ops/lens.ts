import * as THREE from 'three';
import type { Look } from './detail';
import { BAND, HOLE, MID, MID_ONLY, RIM, sight } from './sight';
import { RICH, SHADOW } from './surface';

export const NEAR = 0.03, FAR = 9000;


const VS = 'varying vec2 uv0; void main(){ uv0 = uv; gl_Position = vec4( position.xy, 0., 1. ); }';
/** Finds a point of the full frame in the two views; n moves the border between them. */
const AT = `uniform vec4 A, B; uniform vec3 C;
  vec2 at( vec2 q, float n ) { vec2 e = abs( q - .5 ); return max( e.x, e.y ) < C.x + n ? q * A.xy + A.zw : clamp( q, C.yz, 1. - C.yz ) * B.xy + B.zw; }`;
const LINEAR = `float linear( float z ) { return 2. * ${NEAR} * ${FAR}. / ( ${FAR + NEAR} - ( z * 2. - 1. ) * ${FAR - NEAR} ); }`;

/** How a picture of a story is taken. */
export interface Cinema {
  /** Metres to what is sharp, and how far out of focus the horizon is, in lines of a picture with 1080 of them. */
  focus: number; blur: number;
  /** Colour of the filter before the lens. */
  tone: THREE.Vector3;
  /** Colour in which everything is bathed, and how much. */
  wash: THREE.Vector4;
  /** Brightness aimed at, and strength of the colours. Those of the place when missing. */
  key?: number; sat?: number;
  /** 0 black, 1 the whole picture. */
  open: number;
}
/** The body-worn camera: sun shafts, bloom, automatic exposure and a cheap wide lens. */
export class Lens {
  damage = 0;
  /** Goggles before the glass: what is dark becomes bright and green, and people shine. And how far it is night, 0..1. */
  green = 0;
  night = 0;
  /** Water on the glass, 0..1: just out of the sea, or spray over the bow. */
  wet = 0;
  dead = 0;
  /** Rattle of the sensor, blinding light and the telescope with its enlargement. */
  shock = 0;
  blind = 0;
  scope = 0;
  /** For the stories the small camera on the chest makes way for a real one: no bent edges and no housing, but a plane that is sharp, and colours of its own. */
  cinema: Cinema | null = null;
  /** Height of the water here, which shows what stands behind it upside down; and how many steps the look for that takes, 0 for none. */
  sea: number | null = null;
  mirror = 0;
  /** Grain and smear of a small camera. In the hand, close to the eyes, it only looks like a bad picture. */
  set clean(on: boolean) { this.out.uniforms.speck.value = on ? 0 : 1; }
  /** Pixels shaded per frame, in millions. */
  shaded = 0;
  private quad = new THREE.Mesh<THREE.BufferGeometry, THREE.Material>(new THREE.PlaneGeometry(2, 2));
  private grid = new THREE.PlaneGeometry(2, 2, 64, 36);
  private flat = this.quad.geometry;
  private cam = new THREE.Camera();
  private eyes: THREE.ArrayCamera;
  readonly main: THREE.WebGLRenderTarget;
  private vol: THREE.WebGLRenderTarget;
  private vol2: THREE.WebGLRenderTarget;
  private mips: THREE.WebGLRenderTarget[] = [];
  private ups: THREE.WebGLRenderTarget[] = [];
  private lum: THREE.WebGLRenderTarget[];
  private first_: THREE.ShaderMaterial;
  private down: THREE.ShaderMaterial;
  private up: THREE.ShaderMaterial;
  private meter: THREE.ShaderMaterial;
  private shaft: THREE.ShaderMaterial;
  private soft: THREE.ShaderMaterial;
  private out: THREE.ShaderMaterial;
  private prev = new THREE.Matrix4();
  private vp = new THREE.Matrix4();
  private fresh = true;
  private W = 1;
  private H = 1;
  private r: THREE.WebGLRenderer;
  private sun!: THREE.DirectionalLight;

  constructor(r: THREE.WebGLRenderer, scene: THREE.Scene) {
    this.r = r;
    const hf = { type: THREE.HalfFloatType, depthBuffer: false };
    // half the memory traffic of RGBA16F where the GPU can draw to it
    const lean = r.extensions.has('EXT_color_buffer_float') ? { format: THREE.RGBFormat, type: THREE.UnsignedInt101111Type } : { type: THREE.HalfFloatType };
    this.main = new THREE.WebGLRenderTarget(4, 4, { ...lean, samples: 4, depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) });
    this.main.storeMultisampledDepthBuffer = false;
    this.vol = new THREE.WebGLRenderTarget(1, 1, hf);
    this.vol2 = new THREE.WebGLRenderTarget(1, 1, hf);
    for (let i = 0; i < 5; i++) this.mips.push(new THREE.WebGLRenderTarget(1, 1, { ...lean, depthBuffer: false }));
    for (let i = 0; i < 4; i++) this.ups.push(new THREE.WebGLRenderTarget(1, 1, { ...lean, depthBuffer: false }));
    this.lum = [0, 1].map(() => new THREE.WebGLRenderTarget(1, 1, { ...hf, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }));

    const eye = () => { const c = new THREE.PerspectiveCamera(); c.viewport = new THREE.Vector4(); return c; };
    this.eyes = new THREE.ArrayCamera([eye(), eye()]);
    this.eyes.matrixWorldAutoUpdate = false;
    this.eyes.layers.enable(1);
    this.eyes.layers.enable(MID_ONLY);
    this.eyes.cameras[1].layers.enable(1);
    this.eyes.cameras[0].layers.enable(MID_ONLY);
    [sight.a, sight.b] = this.eyes.cameras;

    const A = { value: new THREE.Vector4() }, B = { value: new THREE.Vector4() }, C = { value: new THREE.Vector3() };
    const sm = (fs: string, u: Record<string, unknown>, vs = VS) => {
      const m = new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: 'varying vec2 uv0;' + fs, depthTest: false, depthWrite: false, uniforms: Object.fromEntries(Object.entries(u).map(([k, value]) => [k, { value }])) });
      Object.assign(m.uniforms, { A, B, C });
      return m;
    };
    const d = this.main.depthTexture;
    this.first_ = sm(`${AT} uniform sampler2D t; uniform vec2 px; void main(){ vec3 c = vec3( 0. );
      for ( int i = 0; i < 4; i++ ) { vec2 o = vec2( i % 2, i / 2 ) * 2. - 1.; c += min( texture2D( t, at( uv0 + o * px, 0. ) ).rgb, 60. ); } gl_FragColor = vec4( c * .25, 1. ); }`, { t: this.main.texture, px: new THREE.Vector2() });
    this.down = sm(`uniform sampler2D t; uniform vec2 px; void main(){ vec3 c = vec3( 0. );
      for ( int i = 0; i < 4; i++ ) { vec2 o = vec2( i % 2, i / 2 ) * 2. - 1.; c += texture2D( t, uv0 + o * px ).rgb; } gl_FragColor = vec4( c * .25, 1. ); }`, { t: null, px: new THREE.Vector2() });
    this.up = sm(`uniform sampler2D t, b; uniform vec2 px; void main(){ vec3 c = texture2D( t, uv0 ).rgb * 4.;
      for ( int i = 0; i < 4; i++ ) { vec2 o = vec2( i % 2, i / 2 ) * 2. - 1.; c += texture2D( t, uv0 + o * px ).rgb; }
      gl_FragColor = vec4( mix( texture2D( b, uv0 ).rgb, c / 8., .62 ), 1. ); }`, { t: null, b: null, px: new THREE.Vector2() });
    // centre-weighted meter, quick to stop down and slow to open up
    this.meter = sm(`uniform sampler2D t, p; uniform float dt, first; void main(){ float s = 0., w = 0.;
      for ( int y = 0; y < 9; y++ ) for ( int x = 0; x < 9; x++ ) { vec2 u = ( vec2( x, y ) + .5 ) / 9.; float k = exp( -dot( u - .5, u - .5 ) * 5. );
        s += log( max( dot( min( texture2D( t, u ).rgb, 14. ), vec3( .25, .65, .1 ) ), .002 ) ) * k; w += k; }
      float l = exp( s / w ), o = texture2D( p, vec2( .5 ) ).r; float sp = l > o ? 3.2 : 1.1;
      gl_FragColor = vec4( first > .5 ? l : mix( o, l, 1. - exp( -dt * sp ) ) ); }`, { t: null, p: null, dt: 0, first: 1 });
    // sunlight is parallel, so the walk through its shadow map is a straight line too
    this.shaft = sm(`\n${SHADOW.read}\n${AT} uniform sampler2D d; uniform highp sampler2DShadow s; uniform mat4 inv, sm; uniform vec3 eye, col, dir; uniform vec2 air; uniform float time, far; uniform int N;
      float n( vec2 p ) { ivec2 i = ivec2( p ) & 3; int a = i.x ^ i.y; return ( float( ( ( a & 1 ) << 3 ) | ( ( i.y & 1 ) << 2 ) | ( a & 2 ) | ( ( i.y & 2 ) >> 1 ) ) + .5 ) / 16.; }
      void main(){ vec4 q = inv * vec4( vec3( uv0, texture2D( d, at( uv0, 0. ) ).r ) * 2. - 1., 1. ); vec3 w = q.xyz / q.w - eye; float L = min( length( w ), far ); vec3 r = normalize( w );
        float st = L / float( N ), a = 0., j = n( gl_FragCoord.xy ); vec3 p0 = ( sm * vec4( eye, 1. ) ).xyz - vec3( 0., 0., .0004 ), dp = mat3( sm ) * r;
        for ( int i = 0; i < N; i++ ) { float k = st * ( float( i ) + j ); float l = shadowAt( s, p0 + dp * k );
          if ( l > 0. ) { vec3 p = eye + r * k; a += l * ( .75 + .25 * sin( p.x * 2.3 + time * .2 + sin( p.y * 3.1 - time * .13 ) * 1.7 ) * sin( p.z * 1.9 - time * .1 ) ); } }
        float g = .62, mu = dot( r, dir ); float ph = ( 1. - g * g ) / pow( 1. + g * g - 2. * g * mu, 1.5 ) * .08 + .035;
        gl_FragColor = vec4( col * a * st * ph * .034 * air.y + vec3( .5, .62, .75 ) * ( 1. - exp( -L * .008 ) ) * .16 * air.x, L ); }`,
      { d, s: null, inv: new THREE.Matrix4(), sm: null, eye: new THREE.Vector3(), col: new THREE.Vector3(), dir: new THREE.Vector3(), air: new THREE.Vector2(1, 1), far: 16, time: 0, N: 8 });
    // the 4x4 dither pattern averages out exactly over a 4x4 box, skipping other surfaces
    this.soft = sm(`uniform sampler2D t; void main(){ ivec2 p = ivec2( gl_FragCoord.xy ), m = textureSize( t, 0 ) - 1; float z = texelFetch( t, p, 0 ).a; vec4 s = vec4( 0. );
      for ( int y = -2; y < 2; y++ ) for ( int x = -2; x < 2; x++ ) { vec4 c = texelFetch( t, clamp( p + ivec2( x, y ), ivec2( 0 ), m ), 0 ); float w = abs( c.a - z ) < .12 * z + .05 ? 1. : .02; s += vec4( c.rgb, 1. ) * w; }
      gl_FragColor = vec4( s.rgb / s.a, z ); }`, { t: null });

    // everything that varies smoothly over the frame is worked out on a coarse grid
    this.out = sm(`${AT} ${LINEAR} uniform sampler2D t, v, b, d, grain; uniform vec2 res; uniform ivec2 go; uniform float green, night, time, hurt, wet, dead, blind, scope, asp2, far, sat, film, speck; uniform vec4 fog, wash; uniform vec3 tone, focus; uniform float rich, sea; uniform int mir; uniform highp mat4 cur, fwd; uniform highp vec3 eye; varying vec2 c0, mv0; varying float ex; varying vec3 mist;
      // shafts from the small image, taken from the texel on the same surface where depths differ
      vec3 haze( vec2 u, float z ) { vec4 q = textureLod( v, u, 0. ); if ( abs( q.a - z ) < .06 * z ) return q.rgb;
        ivec2 n = textureSize( v, 0 ); vec2 p = u * vec2( n ) - .5; ivec2 b = ivec2( floor( p ) ); vec2 f = fract( p ); vec4 s = vec4( 0. );
        for ( int i = 0; i < 4; i++ ) { ivec2 o = ivec2( i & 1, i >> 1 ); vec4 k = texelFetch( v, clamp( b + o, ivec2( 0 ), n - 1 ), 0 ); vec2 w = mix( 1. - f, f, vec2( o ) ); s += vec4( k.rgb, 1. ) * ( w.x * w.y + .001 ) / ( .02 + abs( k.a - z ) / z ); }
        return s.rgb / s.a; }
      float h( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * .1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
      // circle of confusion of a thin lens, in pixels
      float coc( float z ) { return min( abs( 1. - focus.x / z ), 1.5 ) * focus.y; }
      // Water: a ray goes from it to where the sky would be seen, step by step through what is already in the picture. Nothing is drawn twice, and
      // only what is water pays for it. What is found takes the place of the sky that the water shows by itself.
      vec3 pool( vec3 s, vec2 c, float z, float lz, float j, float n ) {
        highp vec4 q = cur * vec4( vec3( c, z ) * 2. - 1., 1. ); highp vec3 p = q.xyz / q.w;
        if ( abs( p.y - sea ) > .035 + lz * .0035 || p.y > eye.y ) return s;
        p = eye + ( p - eye ) * ( ( sea - eye.y ) / ( p.y - eye.y ) ); vec3 v = normalize( p - eye ); vec2 w = vec2( 0. );
        // how much of the water one pixel covers from here: ripples smaller than that would only be stripes
        float foot = lz * lz / max( eye.y - sea, .3 ) * 1.6 / res.y;
        for ( int i = 0; i < 4; i++ ) { float o = float( i ), a = .7 + o * 2.4, k = .8 * pow( 1.72, o ); vec2 d = vec2( cos( a ), sin( a ) ); w += d * cos( dot( p.xz, d ) * k + time * ( .7 + .55 * o ) ) / ( 1. + lz * k * .035 ) * ( 1. - smoothstep( .25, 1.2, k * foot ) ); }
        vec3 m = normalize( vec3( w.x * .022, 1., w.y * .022 ) ), r = reflect( v, m ); r.y = max( r.y, .015 ); r = normalize( r );
        float f = .03 + .97 * pow( 1. - clamp( dot( -v, m ), 0., 1. ), 5. ), far_ = 0., st = .35 + lz * .035, was = 0.; vec2 u = c; bool hit = false;
        for ( int i = 0; i < mir; i++ ) {
          was = far_; far_ += st * ( i == 0 ? .75 + .25 * j : 1. ); st *= mir > 8 ? 1.42 : 1.95;
          highp vec4 h = fwd * vec4( p + r * far_, 1. ); if ( h.w < .1 ) break; u = h.xy / h.w * .5 + .5; if ( abs( u.x - .5 ) > .5 || abs( u.y - .5 ) > .5 ) break;
          float zs = linear( textureLod( d, at( u, n ), 0. ).r );
          // far away a line of pixels is metres of water, and that must not be taken for a thing that stands in it
          if ( h.w > zs + .02 && eye.y + ( p.y + r.y * far_ - eye.y ) * zs / h.w > sea + .05 + zs * .003 ) { hit = h.w - zs < ( far_ - was ) * 2.4 + 1.; if ( hit ) break; }
        }
        if ( ! hit ) return s;
        for ( int i = 0; i < 4; i++ ) { float k = ( was + far_ ) * .5; highp vec4 h = fwd * vec4( p + r * k, 1. ); u = h.xy / h.w * .5 + .5; float zs = linear( textureLod( d, at( u, n ), 0. ).r ); if ( h.w > zs + .02 && eye.y + ( p.y + r.y * k - eye.y ) * zs / h.w > sea + .05 + zs * .003 ) far_ = k; else was = k; }
        vec2 g = smoothstep( vec2( .5 ), vec2( .38 ), abs( u - .5 ) );
        vec3 o = vec3( 0. ); float k = 0., top = mix( .3 / max( ex, .05 ), 12., smoothstep( .2, .6, f ) ); vec2 up = vec2( 0., 2.5 / res.y );
        // sky between leaves is left out, and what is looked at from above is kept dim: torn into bits it reads as white specks
        for ( int i = -1; i < 2; i++ ) { vec2 a = u + up * ( float( i ) + j - .5 ); float za = textureLod( d, at( a, n ), 0. ).r; if ( za > .99999 || linear( za ) < lz * .7 ) continue; vec3 x = textureLod( t, at( a, n ), 0. ).rgb; o += x * min( 1., top / max( max( x.r, x.g ), max( x.b, .001 ) ) ); k += 1.; }
        return k > 0. ? mix( s, o / k * .92, f * g.x * g.y ) : s;
      }
      void main(){
        vec2 c = c0, e = uv0 - .5; float r2 = dot( e, e );
        if ( wet > 0. ) { // drops on the glass: each bends what lies behind it, the big ones run down
          for ( int i = 0; i < 2; i++ ) { float o = float( i ), k = 9. + o * 9.; vec2 p = vec2( uv0.x * asp2, uv0.y + ( 1. - o ) * time * .035 ) * k, g = floor( p ); float a = h( g + o * 31. ); if ( a > 1. - wet * .42 ) { vec2 q = fract( p ) - .5 - ( vec2( h( g + 7. ), h( g + 13. ) ) - .5 ) * .5; q.y *= .72 + .3 * o; float r = .10 + .20 * fract( a * 17. ), l = length( q ) / r; if ( l < 1. ) c -= q / k * 2.6 * ( 1. - l * l * .6 ) * vec2( 1. / asp2, 1. ); } } }
        if ( dead > 0. ) c.x += dead * step( .82, h( vec2( floor( uv0.y * 34. ), floor( time * 13. ) ) ) ) * ( h( vec2( floor( time * 21. ), floor( uv0.y * 34. ) ) ) - .5 ) * .16;
        ivec2 gp = ivec2( gl_FragCoord.xy / 1.5 ); vec4 n0 = texelFetch( grain, ( gp + go ) & 255, 0 ), n1 = texelFetch( grain, ( ( gp >> 1 ) + go.yx ) & 255, 0 );
        float n = ( n0.z - .5 ) * ${BAND}, z = textureLod( d, at( c, n ), 0. ).r;
        // fringes belong to the border of a cheap lens and sharpness to its middle, so no pixel pays for both
        vec2 mv = mv0 * ( z < .93 ? .12 : 1. ), ca = e * max( r2 - .08, 0. ) * .0147, mp = mv * res; float m2 = dot( mp, mp ); vec3 s;
        float own = film > .5 && rich > .5 ? coc( linear( z ) ) : 0.;
        if ( own > .7 ) {
          // what is out of focus becomes discs; what is sharp in front of it does not bleed into them
          float a = n0.w * 6.2832, w = 1., lz = linear( z ); s = textureLod( t, at( c, n ), 0. ).rgb;
          for ( int i = 0; i < 18; i++ ) { float r = sqrt( ( float( i ) + .5 ) / 18. ) * own, g = a + float( i ) * 2.39996; vec2 q = c + vec2( cos( g ), sin( g ) ) * r / res; float zi = linear( textureLod( d, at( q, n ), 0. ).r ), k = zi > lz * .97 ? 1. : smoothstep( r - 1., r + 1., coc( zi ) ); s += min( textureLod( t, at( q, n ), 0. ).rgb, 24. ) * k; w += k; }
          s /= w;
        }
        else if ( rich < .5 || film > .5 && m2 <= 2.2 ) s = textureLod( t, at( c, n ), 0. ).rgb;
        else if ( m2 > 2.2 && speck > .5 ) {
          // blur along the camera's own movement
          s = vec3( 0. );
          for ( int i = 0; i < 4; i++ ) { vec2 q = c + mv * ( ( float( i ) + n0.w ) * .25 - .5 ); vec3 x = textureLod( t, at( q + ca, n ), 0. ).rgb, y = textureLod( t, at( q - ca, n ), 0. ).rgb; s += vec3( x.r, .5 * ( x.g + y.g ), y.b ); }
          s *= .25;
        } else {
          s = textureLod( t, at( c, n ), 0. ).rgb;
          if ( r2 > .08 ) { s.r = textureLod( t, at( c + ca, n ), 0. ).r; s.b = textureLod( t, at( c - ca, n ), 0. ).b; }
          else {
            // the oversharpened look of a small sensor
            vec2 px = 1.3 / res; vec3 q = textureLod( t, at( c + vec2( px.x, 0. ), n ), 0. ).rgb + textureLod( t, at( c - vec2( px.x, 0. ), n ), 0. ).rgb + textureLod( t, at( c + vec2( 0., px.y ), n ), 0. ).rgb + textureLod( t, at( c - vec2( 0., px.y ), n ), 0. ).rgb;
            s = max( s + clamp( s - q * .25, -.35 * s, .35 * s ) * .8 * max( 1. - m2 / 2.2, 0. ) * ( 1. - r2 / .08 * r2 / .08 ), 0. );
          }
        }
        float lz = linear( z ); if ( mir > 0 && z < .999999 ) s = pool( s, c, z, lz, n0.y, n ); if ( fog.w > 0. && z < .999999 ) s = mix( mist, s, exp( -max( lz - 3., 0. ) * fog.w ) );
        if ( rich > .5 ) s += haze( c, min( lz, far ) ) * ( 1. - .85 * night ); s = mix( s, textureLod( b, c, 0. ).rgb, .053 + .05 * film ) * ex;
        // the goggles gather what little light there is
        // the wide glass of the telescope gathers what light there is
        if ( night > 0. ) s *= mix( 1. + 2.4 * scope * night, 3.6, green * night );
        if ( film > .5 ) s *= tone * ( 1. - smoothstep( .10, .62, r2 ) * .55 ); else s *= 1. - smoothstep( .16, .62, r2 ) * .75; s *= 1.35; s = 1.02 * s * ( 1. + s * .055 ) / ( 1. + s * .72 );
        s = pow( s, vec3( 1. / 2.2 ) ); float y = dot( s, vec3( .3, .59, .11 ) );
        { // what a camera sees and a paint box does not: strong colours give way first, leaves are nearer to olive than to green
          float gr = max( 0., s.g - max( s.r, s.b ) ); s += vec3( .10, -.34, .06 ) * gr; vec3 c_ = s - y; float m_ = max( max( abs( c_.r ), abs( c_.g ) ), abs( c_.b ) ); s = y + c_ * sat / ( 1. + 1.5 * m_ ); }
        if ( film > .5 ) s = mix( s, ( .12 + .88 * y ) * wash.rgb, wash.w ); else s = mix( s, s * vec3( .97, 1., 1.02 ), 1. - y ); s = smoothstep( -.035, 1.04, s );
        // noise grows with gain
        s += ( ( n0.x + n0.y - 1. ) + ( n1.rgb - .5 ) * .7 ) * mix( .004, ( .018 + .030 * smoothstep( .3, 3., ex ) * ( 1. - .7 * film ) ) * ( 1.15 - y ), speck );
        if ( green > 0. ) {
          float g = dot( clamp( s, 0., 1. ), vec3( .3, .59, .11 ) ), v = pow( g, .82 ) * 1.08 + .02; v += ( n1.g - .5 ) * ( .06 + .10 * night ) * ( .2 + .8 * speck ); v *= .94 + .06 * sin( gl_FragCoord.y * 1.6 );
          vec3 h_ = textureLod( t, at( c, n ), 0. ).rgb; float top = max( h_.r, h_.b ), hot = smoothstep( .8, 1.6, top ) * ( 1. - smoothstep( .012, .05, h_.g / max( top, .01 ) ) ), red = step( .25, h_.r / max( top, .01 ) ), blue = step( .25, h_.b / max( top, .01 ) );
          vec3 warm = red * blue > .5 ? vec3( 1., .82, .16 ) : red > .5 ? vec3( 1., .30, .10 ) : vec3( .35, .80, 1. ); float f = clamp( ( top - 1.2 ) / 2.6, 0., 1. );
          vec3 pic = mix( vec3( .10, 1., .30 ) * v, vec3( .75, 1., .80 ), smoothstep( .72, 1.1, v ) );
          if ( red > .5 && blue < .5 && hot < .99 ) hot *= hot;
          pic = mix( pic, mix( warm * .45, mix( warm, vec3( 1. ), .35 ), f * f ), hot );
          s = mix( s, pic, green ); }
        if ( hurt > 0. ) s = mix( s, vec3( y * .55, y * .10, y * .07 ), min( hurt * ( .25 + smoothstep( .10, .5, r2 ) * 1.1 ), .9 ) );
        if ( dead > 0. ) { s *= 1. - dead * .45; s = mix( s, vec3( dot( s, vec3( .33 ) ) ), dead * .7 ); }
        if ( blind > 0. ) { float w = smoothstep( 0., .55, blind ); s = mix( s, vec3( 1., .99, .96 ), w ); s = mix( s, 1. - s, ( 1. - w ) * smoothstep( 0., .3, blind ) * .22 ); }
        if ( scope > 0. ) { vec2 k = e * vec2( asp2, 1. ); float r = length( k ), t = 1. / res.y;
          s *= 1. - smoothstep( .430, .462, r ); s *= 1. - .35 * smoothstep( .34, .45, r );
          // a fine cross that stops short of the middle, steps for the distance, and a lit dot in a broken ring
          vec2 a = abs( k ); float w1 = t * .75, l = max( smoothstep( w1 * 1.8, w1 * .6, a.x ) * step( .030, a.y ), smoothstep( w1 * 1.8, w1 * .6, a.y ) * step( .030, a.x ) ) * .85;
          l = max( l, max( step( a.y, .0030 ) * step( .25, a.x ), step( a.x, .0030 ) * step( .25, k.y > 0. ? 0. : a.y ) * step( .25, a.y ) ) );
          for ( int i = 1; i < 6; i++ ) { float o = float( i ) * .038 + .012, h_ = i == 5 ? .016 : .009 - float( i ) * .0008; l = max( l, step( abs( k.y + o ), t * .8 ) * step( a.x, h_ ) ); l = max( l, step( abs( a.x - o ), t * .8 ) * step( a.y, i == 5 ? .011 : .006 ) ); }
          s *= 1. - .92 * clamp( l, 0., 1. ) * step( r, .43 ); s += vec3( .42, .05, .02 ) * night * clamp( l, 0., 1. ) * step( r, .43 );
          float an = atan( k.y, k.x ), ring = smoothstep( t * 1.5, t * .5, abs( r - .021 ) ) * step( .32, abs( fract( an / 1.5708 + .5 ) - .5 ) * 2. );
          s = mix( s, vec3( 1., .16, .06 ), clamp( smoothstep( t * 2.3, t * 1.1, r ) + ring * .9, 0., 1. ) );
          // coated glass: a cool edge that catches the light
          s += vec3( .02, .05, .09 ) * smoothstep( .36, .43, r ) * step( r, .44 ); }
        // rounded housing
        vec2 q = abs( e ) * 2., q2 = q * q; q *= q2 * q2 * q2; s *= film > .5 ? focus.z : 1. - smoothstep( 1., 1.36, q.x + q.y );
        gl_FragColor = vec4( s, 1. ); }`,
      { t: this.main.texture, v: this.vol2.texture, b: this.ups[0].texture, d, l: null, grain: grain(), go: new THREE.Vector2(), cur: new THREE.Matrix4(), old: this.prev, res: new THREE.Vector2(), shut: 0.45, green: 0, night: 0, time: 0, hurt: 0, wet: 0, dead: 0, asp: 1, asp2: 1, key: 0.66, gain: 4, blind: 0, scope: 0, shock: 0, beat: 0, far: 15.9, rich: 1, sat: 0.8, film: 0, speck: 1, tone: new THREE.Vector3(1, 1, 1), wash: new THREE.Vector4(), focus: new THREE.Vector3(), fog: new THREE.Vector4(), sea: 0, mir: 0, fwd: new THREE.Matrix4(), eye: new THREE.Vector3(), dir: new THREE.Vector3(0, 1, 0) },
      `uniform sampler2D l; uniform mat4 cur, old; uniform float asp, shut, key, gain, shock, beat, film; uniform vec4 fog; uniform vec3 dir; varying vec2 uv0, c0, mv0; varying float ex; varying vec3 mist;
      // equidistant wide lens squeezed out of a rectilinear render
      vec2 lens( vec2 u ) { vec2 p = ( u - .5 ) * vec2( asp, 1. ) * 2.; float r = length( p ) / length( vec2( asp, 1. ) ), w = film > .5 ? .04 : .98; return p * ( tan( r * w ) / tan( w ) / max( r, 1e-4 ) ) / vec2( asp, 1. ) * .5 + .5; }
      void main(){ uv0 = uv; c0 = lens( uv );
        // a small sensor reads its lines one after another, so a hard knock bends the picture
        c0 += shock * vec2( sin( uv.y * 11. + beat * 97. ) + .5 * sin( uv.y * 23. - beat * 61. ), .6 * sin( uv.y * 15. + beat * 83. ) ) * .0022; vec4 w = cur * vec4( vec3( c0, .9999 ) * 2. - 1., 1. ), o = old * vec4( w.xyz / w.w, 1. );
        vec3 way = normalize( w.xyz / w.w - ( cur * vec4( 0., 0., -1., 1. ) ).xyz / ( cur * vec4( 0., 0., -1., 1. ) ).w ); float toward = max( dot( way, dir ), 0. ); mist = fog.rgb * ( .78 + 1.5 * pow( toward, 6. ) * vec3( 1., .86, .62 ) );
        mv0 = clamp( ( c0 - ( o.xy / o.w * .5 + .5 ) ) * shut, -.035, .035 );
        ex = clamp( key / pow( texelFetch( l, ivec2( 0 ), 0 ).r, .78 ), .09, gain ); gl_Position = vec4( position.xy, 0., 1. ); }`);
    this.quad.frustumCulled = false;

    // closes the middle of the wide view, which the other one shows
    const hole = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      colorWrite: false, depthFunc: THREE.AlwaysDepth, uniforms: { k: { value: HOLE } },
      vertexShader: 'uniform float k; void main(){ gl_Position = vec4( position.xy * k, -.9999, 1. ); }', fragmentShader: 'void main(){ gl_FragColor = vec4( 0. ); }',
    }));
    hole.layers.set(1);
    hole.frustumCulled = false;
    hole.renderOrder = -100;
    scene.add(hole);
  }

  /** Makes the buffers for a canvas of w x h pixels and a scene of mp million, if all were as dense as the middle. */
  resize(w: number, h: number, mp: number, q: Look) {
    const k = Math.sqrt((mp * 1e6) / (w * h));
    this.W = w * k;
    this.H = h * k;
    const [iw, ih, ow, oh] = this.fit(1);
    if (this.main.samples !== q.samples) { this.main.dispose(); this.main.samples = q.samples; }
    this.main.setSize(iw + 2 + ow, Math.max(ih, oh));
    const vw = Math.max(2, Math.round(w / q.haze)), vh = Math.max(2, Math.round(h / q.haze));
    this.vol.setSize(vw, vh);
    this.vol2.setSize(vw, vh);
    this.shaft.uniforms.N.value = q.steps;
    [...this.mips, ...this.ups].forEach((m, i) => { const s = i % 5 + 2; m.setSize(Math.max(2, w >> s), Math.max(2, h >> s)); });
    this.out.uniforms.asp.value = this.out.uniforms.asp2.value = w / h;
    this.density(1);
  }

  /** Lines of the picture. */
  get height() { return this.H; }
  private fit(k: number) { return [this.W * MID * k, this.H * MID * k, this.W * RIM * k, this.H * RIM * k].map(Math.round); }
  /** Shades only part s of the pixels. No buffer changes, so it costs nothing while playing. */
  density(s: number) {
    const k = Math.sqrt(s), W = this.W * k, H = this.H * k, [iw, ih, ow, oh] = this.fit(k), aw = this.main.width, ah = this.main.height;
    const [a, b] = this.eyes.cameras, u = this.out.uniforms;
    a.viewport!.set(0, 0, iw, ih);
    b.viewport!.set(iw + 2, 0, ow, oh);
    u.A.value.set(iw / (MID * aw), ih / (MID * ah), 0, 0);
    u.A.value.z = (MID / 2 - 0.5) * u.A.value.x;
    u.A.value.w = (MID / 2 - 0.5) * u.A.value.y;
    u.B.value.set(ow / aw, oh / ah, (iw + 2) / aw, 0);
    u.C.value.set(MID / 2 - BAND / 2 - 2 / W, 0.5 / ow, 0.5 / oh);
    u.res.value.set(W, H);
    this.first_.uniforms.px.value.set(1 / W, 1 / H);
    this.shaded = (iw * ih + ow * oh * (1 - (MID - BAND * 2) ** 2)) / 1e6;
  }

  /** Builds every shader of the scene in parallel. */
  async compile(scene: THREE.Scene, cam: THREE.Camera) {
    this.r.setRenderTarget(this.main);
    await this.r.compileAsync(scene, cam);
  }

  /** Films another place: its light, and exposure key, most gain, thickness of the air, strength of the shafts and of the colours. */
  film(sun: THREE.DirectionalLight, [key, gain, air, beams, sat = 0.8]: number[], fog: number[] = [0, 0, 0, 0], reach = 16) {
    this.sun = sun;
    this.plain = [key, ...fog];
    this.out.uniforms.fog.value.set(...fog);
    this.out.uniforms.far.value = reach - 0.1;
    this.out.uniforms.dir.value.copy(sun.position).sub(sun.target.position).normalize();
    this.shaft.uniforms.far.value = reach;
    this.key = key;
    this.sat = sat;
    this.out.uniforms.gain.value = gain;
    this.shaft.uniforms.air.value.set(air, beams);
    this.cut();
  }

  private key = 0.66;
  private sat = 0.8;
  private plain = [0.6, 0, 0, 0, 0];
  /** 1 deep down in the shade of a mountain before sunrise, 0 up in the light: less exposure, and mist that does not glow. */
  shade(k: number) { const u = this.out.uniforms, [key, r, g, b, d] = this.plain; this.key = key * (1 - 0.40 * k); u.fog.value.set(r * (1 - 0.62 * k), g * (1 - 0.56 * k), b * (1 - 0.46 * k), d * (1 - 0.42 * k)); }

  /** Forget the last frame, so a jump to another place is not smeared. */
  cut() { this.fresh = true; }

  private pass(m: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null) {
    this.quad.geometry = m === this.out ? this.grid : this.flat;
    this.quad.material = m;
    this.r.setRenderTarget(to);
    this.r.render(this.quad, this.cam);
  }

  render(scene: THREE.Scene, cam: THREE.PerspectiveCamera, time: number, dt: number) {
    const r = this.r;
    sight.set(cam);
    for (const c of [this.eyes, ...this.eyes.cameras]) {
      c.matrixWorld.copy(cam.matrixWorld);
      c.matrixWorldInverse.copy(cam.matrixWorldInverse);
      c.projectionMatrix.copy(cam.projectionMatrix);
    }
    const p = this.eyes.cameras[0].projectionMatrix.elements;
    p[0] /= MID;
    p[5] /= MID;
    r.setRenderTarget(this.main);
    r.render(scene, this.eyes);

    this.vp.copy(sight.vp);
    const inv = this.out.uniforms.cur.value.copy(this.vp).invert();
    const s = this.shaft.uniforms;
    s.s.value = this.sun.shadow.map!.depthTexture;
    s.sm.value = this.sun.shadow.matrix;
    s.inv.value.copy(inv);
    s.eye.value.setFromMatrixPosition(cam.matrixWorld);
    s.col.value.set(this.sun.color.r, this.sun.color.g, this.sun.color.b).multiplyScalar(this.sun.intensity);
    s.dir.value.copy(this.sun.position).sub(this.sun.target.position).normalize();
    s.time.value = time;
    this.out.uniforms.rich.value = RICH.value;
    if (RICH.value) {
      this.pass(this.shaft, this.vol);
      this.soft.uniforms.t.value = this.vol.texture;
      this.pass(this.soft, this.vol2);
    }

    this.pass(this.first_, this.mips[0]);
    for (let i = 1; i < this.mips.length; i++) {
      this.down.uniforms.t.value = this.mips[i - 1].texture;
      this.down.uniforms.px.value.set(0.5 / this.mips[i].width, 0.5 / this.mips[i].height);
      this.pass(this.down, this.mips[i]);
    }
    for (let i = this.ups.length - 1; i >= 0; i--) {
      const low = i === this.ups.length - 1 ? this.mips[i + 1] : this.ups[i + 1];
      this.up.uniforms.t.value = low.texture;
      this.up.uniforms.b.value = this.mips[i].texture;
      this.up.uniforms.px.value.set(1 / low.width, 1 / low.height);
      this.pass(this.up, this.ups[i]);
    }
    const [a, b] = this.lum;
    this.meter.uniforms.t.value = this.mips[3].texture;
    this.meter.uniforms.p.value = a.texture;
    this.meter.uniforms.dt.value = dt;
    this.meter.uniforms.first.value = this.fresh ? 1 : 0;
    this.pass(this.meter, b);
    this.lum.reverse();
    const o = this.out.uniforms;
    if (this.fresh) this.prev.copy(this.vp);
    this.fresh = false;
    o.l.value = b.texture;
    // same exposure time whatever the frame rate, so slow frames do not smear
    o.shut.value = 0.45 * Math.min(1, 1 / 60 / Math.max(dt, 0.004));
    const tick = Math.floor(time * 30);
    o.go.value.set((tick * 97) % 251, (tick * 61) % 241);
    o.time.value = time % 100;
    o.wet.value = this.wet < 0.01 ? 0 : this.wet;
    o.hurt.value = this.damage < 0.004 ? 0 : this.damage;
    o.dead.value = this.dead;
    o.green.value = this.cinema || this.green < 0.01 ? 0 : this.green;
    o.night.value = this.night;
    o.shock.value = this.shock < 0.02 ? 0 : this.shock;
    o.beat.value = time % 50;
    o.blind.value = this.blind < 0.01 ? 0 : this.blind;
    o.scope.value = this.scope;
    const f = this.cinema;
    o.film.value = f ? 1 : 0;
    if (f) { o.focus.value.set(f.focus, f.blur * this.H / 1080, f.open); o.tone.value.copy(f.tone); o.wash.value.copy(f.wash); }
    o.mir.value = this.sea === null || this.scope > 0.5 ? 0 : this.mirror;
    o.sea.value = this.sea ?? 0;
    o.fwd.value.copy(this.vp);
    o.eye.value.setFromMatrixPosition(cam.matrixWorld);
    o.key.value = f?.key ?? this.key;
    o.sat.value = f?.sat ?? this.sat;
    this.pass(this.out, null);
    this.prev.copy(this.vp);
  }
}

/** Random texels, cheaper to read than to compute. */
function grain() {
  const d = new Uint8Array(256 * 256 * 4);
  let r = 987654321;
  for (let i = 0; i < d.length; i++) { r ^= r << 13; r ^= r >>> 17; r ^= r << 5; d[i] = r >>> 24; }
  const t = new THREE.DataTexture(d, 256, 256);
  t.needsUpdate = true;
  return t;
}
