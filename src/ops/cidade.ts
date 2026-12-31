import * as THREE from 'three';

/**
 * The town behind the town. Every building beyond the walk is one box; what makes it a building is worked out in the picture itself: floors, panes that
 * give back the sky, balconies with a room behind them, lamps that go on at night. Nothing of it is downloaded, and forty towers are one thing to draw.
 */
export type Tower = [x: number, y: number, z: number, w: number, d: number, h: number, turn: number, kind: number, r: number, g: number, b: number];
/** What stands around places whose own drawing ends at the fence. Kinds: 0 glass, 1 balconies, 2 a grid against the sun, 3 plain windows, 4 plain with a painted side. */
const AROUND: Record<string, Tower[]> = {
  porto: ([[-96, -78, 9, 7, 24, 1], [-70, -96, 8, 8, 36, 2], [-44, -88, 10, 7, 21, 4], [-18, -102, 8, 8, 44, 0], [8, -90, 9, 7, 27, 1], [36, -98, 9, 8, 33, 2], [62, -86, 10, 7, 20, 3], [90, -92, 8, 8, 38, 0], [112, -72, 9, 7, 23, 4]] as number[][])
    .map(([x, z, w, d, h, k], i) => [x, -0.5, z, w, d, h, 0, k, ...([[0.70, 0.66, 0.58], [0.62, 0.40, 0.28], [0.72, 0.70, 0.66], [0.40, 0.56, 0.52]][i % 4])] as Tower),
};
export interface CityLight { sky: number[]; sun: THREE.Vector3; sunE: number[]; night: boolean; lit: number }

const SKYLIKE = `
  // what a pane gives back: the sky over the roofs, and a row of houses below it
  vec3 heaven( vec3 r ) { float y = max( r.y, 0. ); vec3 k = mix( uSky * vec3( 1.35, 1.22, 1.08 ), uSky * vec3( .58, .80, 1.10 ), smoothstep( 0., .6, y ) ); float t = max( dot( r, uSun ), 0. ); k += uSunE * ( pow( t, 180. ) * .9 + pow( t, 12. ) * .035 );
    float a = atan( r.x, r.z ) * 5., i = floor( a ), top = .05 + .16 * fract( sin( i * 91.7 ) * 4375.5 ); return mix( uSky * vec3( .46, .43, .40 ) + uSunE * .012, k, smoothstep( top - .02, top + .02, r.y ) ); }`;

export class Cidade {
  readonly group = new THREE.Group();
  private u = { uSky: { value: new THREE.Vector3() }, uSun: { value: new THREE.Vector3() }, uSunE: { value: new THREE.Vector3() }, uNight: { value: 0 }, uLit: { value: 0 }, uGlow: { value: 1 }, uPower: { value: 1 }, uTime: { value: 0 } };
  static of(map: string, own?: number[][]) { return own?.length ? own as Tower[] : AROUND[map] ?? []; }

  constructor(list: Tower[], l: CityLight) {
    const u = this.u, rows: number[][] = [];
    u.uSky.value.fromArray(l.sky); u.uSun.value.copy(l.sun); u.uSunE.value.fromArray(l.sunE); u.uNight.value = l.night ? 1 : 0; u.uLit.value = l.lit; u.uGlow.value = l.night ? 1 : 0.35;
    const beacons: number[] = [], tiles: number[][] = [];
    list.forEach(([x, y, z, w, d, h, a, k, r, g, b], i) => {
      const c = Math.cos(a), s = Math.sin(a), on = (px: number, pz: number) => [x + px * c + pz * s, z - px * s + pz * c], seed = (Math.sin(i * 12.9898 + x) * 43758.5453) % 1, q = Math.abs(seed);
      rows.push([x, y, z, a, w, h, d, k, r, g, b, q]);
      if (k === 0.25) return; // people walk about on this roof: nothing is put on it
      const put = (px: number, pz: number, hw: number, hh: number, hd: number, up: number, kind: number, col = [0.42, 0.41, 0.39]) => { const [X, Z] = on(px, pz); rows.push([X, y + h + up, Z, a, hw, hh, hd, kind, ...col, q]); };
      if (h < 9 && ((q * 1000) % 1) < 0.5 && k === 3) { tiles.push([x, y + h, z, a, w + 0.5, Math.min(w, d) * 0.5, d + 0.5, (q * 77) % 1]); return; }
      if (h < 9) { put(-w * 0.4, 0, 0.55, 1.3, 0.55, 0, 9, [0.03, 0.05, 0.11]); return; }
      if (k === 0 && h > 30) { put(0, 0, w * 0.78, h * 0.10, d * 0.78, 0, 0, [r, g, b]); put(0, 0, w * 0.3, 2.4, d * 0.4, h * 0.10, 9); put(w * 0.1, 0, 0.12, 11, 0.12, h * 0.10 + 2.4, 9, [0.5, 0.5, 0.5]); const [X, Z] = on(w * 0.1, 0); beacons.push(X, y + h * 1.10 + 13.6, Z); }
      else {
        put(w * 0.35, -d * 0.2, 1.7, 2.7, 1.5, 0, 9); for (let n = 0; n < 3; n++) put(-w * 0.55 + n * 1.5, d * 0.15 * (n % 2 ? 1 : -1), 0.6, 1.4, 0.6, 0, 9, n % 2 ? [0.02, 0.02, 0.02] : [0.03, 0.06, 0.13]);
        if (h > 24) { put(w * 0.35, -d * 0.2, 0.07, 6.5, 0.07, 2.7, 9, [0.5, 0.5, 0.5]); const [X, Z] = on(w * 0.35, -d * 0.2); beacons.push(X, y + h + 9.3, Z); }
      }
    });
    const box = new THREE.BoxGeometry(2, 1, 2).translate(0, 0.5, 0), geo = new THREE.InstancedBufferGeometry();
    geo.setIndex(box.index); geo.setAttribute('position', box.attributes.position); geo.setAttribute('normal', box.attributes.normal);
    const data = new THREE.InstancedInterleavedBuffer(new Float32Array(rows.flat()), 12);
    geo.setAttribute('iA', new THREE.InterleavedBufferAttribute(data, 4, 0)); geo.setAttribute('iB', new THREE.InterleavedBufferAttribute(data, 4, 4)); geo.setAttribute('iC', new THREE.InterleavedBufferAttribute(data, 4, 8));
    geo.instanceCount = rows.length;
    const mat = new THREE.ShaderMaterial({
      uniforms: u,
      vertexShader: `attribute vec4 iA, iB, iC; varying vec3 vP, vN, vE; varying vec4 vB, vC; varying vec2 vR;
        void main() { vec3 p = position * iB.xyz; vec2 r = vec2( cos( iA.w ), sin( iA.w ) ); vP = p; vN = normal; vB = iB; vC = iC; vR = r; vec3 w = vec3( p.x * r.x + p.z * r.y, p.y, -p.x * r.y + p.z * r.x ) + iA.xyz;
          vec3 e = cameraPosition - iA.xyz; vE = vec3( e.x * r.x - e.z * r.y, e.y, e.x * r.y + e.z * r.x ); gl_Position = projectionMatrix * viewMatrix * vec4( w, 1. ); }`,
      fragmentShader: `uniform vec3 uSky, uSun, uSunE; uniform float uNight, uLit, uGlow, uPower, uTime; varying vec3 vP, vN, vE; varying vec4 vB, vC; varying vec2 vR;
        float h1( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * .1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
        ${SKYLIKE}
        vec3 turned( vec3 v ) { return vec3( v.x * vR.x + v.z * vR.y, v.y, -v.x * vR.y + v.z * vR.x ); }
        // light on a wall that looks along n, w = in the sun or not
        vec3 shine( vec3 n, float w, float open ) { return uSky * mix( .42, 1., n.y * .5 + .5 ) * open * .9 + uSunE * ( .3183 * max( dot( n, uSun ), 0. ) * w + .012 * open ); }
        float band( float v, float a, float b, float px ) { return smoothstep( a - px, a + px, v ) * ( 1. - smoothstep( b - px, b + px, v ) ); }
        // the lamp of a room behind a pane: warm, now and then the blue of a television
        vec3 room( vec2 id, vec2 q ) { float r = h1( id + vC.w * 57. ); if ( r > uLit ) return vec3( 0. ); float t = h1( id * 1.7 + 3. ); vec3 c = t > .86 ? vec3( .5, .9, 1.6 ) * ( .7 + .3 * sin( uTime * 3. + t * 90. ) ) : mix( vec3( 1.9, 1.15, .48 ), vec3( 1.7, 1.5, 1.15 ), step( .55, t ) ); return c * ( .35 + .9 * smoothstep( 0., .9, q.y ) ) * uPower * uGlow; }
        vec3 pane( vec3 n, vec3 v, vec2 id, vec2 q, float open ) { // seen from outside: the sky on it, a curtain behind it
          vec3 m = normalize( n + ( vec3( h1( id ), h1( id + 9. ), h1( id + 21. ) ) - .5 ) * .035 ), r = reflect( -v, m ); float f = .10 + .90 * pow( 1. - max( dot( m, v ), 0. ), 4. ); vec3 c = heaven( turned( r ) ) * f * open;
          float cu = h1( id + 5.5 ); if ( cu > .45 ) c += vec3( .62, .60, .55 ) * shine( n, 0., .22 ) * step( q.x < .5 ? q.x : 1. - q.x, ( cu - .40 ) * .5 ); return c + room( id, q ) + vec3( .010, .013, .015 ) * uSky; }
        void main() {
          vec3 n = normalize( vN ), v = normalize( vE - vP ), wn = turned( n ), base = vC.rgb, col; float k = vB.w;
          if ( n.y > .5 || k > 8.5 ) { col = ( k > 8.5 ? base : vec3( .30, .29, .27 ) ) * shine( wn, 1., 1. ); if ( n.y < -.5 ) discard; gl_FragColor = vec4( col, 1. ); return; }
          vec3 T = vec3( n.z, 0., -n.x ), ls = vec3( uSun.x * vR.x - uSun.z * vR.y, uSun.y, uSun.x * vR.y + uSun.z * vR.x ); // the sun as the house sees it
          float W = abs( n.x ) > .5 ? vB.z : vB.x, H = vB.y, u = dot( vP, T ) + W, y = vP.y, px = max( length( vec2( dFdx( u ), dFdy( u ) ) ), length( vec2( dFdx( y ), dFdy( y ) ) ) ) * .7;
          float lot = floor( vC.w * 7. ) + ( abs( n.x ) > .5 ? 31. : 0. ), dirt = .86 + .22 * h1( floor( vec2( u * .7, y * .11 ) ) + lot );
          float F = k > .1 && k < .5 ? 3.4 : k < .5 ? 3.5 : 3.1, G = k > .1 && k < .5 ? .02 : 4.2, cw = k < .5 ? 1.5 : k < 1.5 ? 4.6 : k < 2.5 ? 1.9 : 3.0; cw = 2. * W / max( 1., floor( 2. * W / cw + .5 ) );
          float fl = floor( ( y - G ) / F ), top = floor( ( H - G - .9 ) / F ); vec2 q = vec2( mod( u, cw ), y - G - fl * F ), id = vec2( floor( u / cw ) + lot * 13., fl + 1. );
          vec3 wall = base * dirt; float blur = smoothstep( .5, 1.5, px );
          vec3 r = vec3( dot( -v, T ), -v.y, max( dot( v, n ), .02 ) ), sl = vec3( dot( ls, T ), ls.y, dot( ls, n ) ); // into the house, and out to the sun
          if ( k > 3.5 && abs( n.x ) > .5 && y > G ) { // a side without windows, painted from the street to the roof in the triangles of the samakaka
            float s = W * .5; vec2 g = vec2( u, y - G ) / s, c = floor( g ), f = fract( g ) - .5; float a = abs( f.x ) + abs( f.y ), t = abs( f.x ) - abs( f.y ), w_ = px / s; vec3 red = vec3( .42, .030, .022 ), gold = vec3( .74, .42, .030 ), ink = vec3( .018 ), bone = vec3( .70, .66, .56 );
            col = mix( red, ink, step( 0., t ) ); col = mix( col, bone, 1. - smoothstep( .40 - w_, .40 + w_, a ) ); col = mix( col, mod( c.x + c.y, 2. ) < .5 ? gold : red, 1. - smoothstep( .33 - w_, .33 + w_, a ) ); float tooth = abs( fract( g.x * 6. ) - .5 ) * 2.; col = mix( col, ink, step( a, .33 ) * step( abs( f.y ), .06 + .07 * tooth ) ); col = mix( col, bone, 1. - smoothstep( .10 - w_, .10 + w_, a ) ); col = mix( col, red, 1. - smoothstep( .055 - w_, .055 + w_, a ) );
            col = mix( col, bone, band( abs( f.y ), .47, .51, w_ ) ); col = col * dirt * shine( wn, 1., 1. );
          } else if ( y < G ) { // shops and the way in
            float s = 2. * W / max( 1., floor( 2. * W / 4. + .5 ) ), x = mod( u, s ); vec2 i2 = vec2( floor( u / s ) + lot, -3. ); float o = band( x, .3, s - .3, px ) * band( y, .35, 3., px ), fr = 1. - band( mod( x, ( s - .6 ) * .5 ), .05, ( s - .6 ) * .5 - .05, px );
            vec3 gl = pane( n, v, i2, vec2( x / s, y / 3. ), .8 ) + vec3( 1.5, 1.25, .85 ) * uPower * uNight * step( .35, h1( i2 ) ) * ( .4 + .4 * h1( floor( vec2( x, y ) * 3. ) + i2 ) ); float sg = band( y, 3.2, 3.85, px ) * band( x, .2, s - .2, px ); float th = h1( i2 + 4. );
            vec3 sc = th < .25 ? vec3( .42, .04, .03 ) : th < .5 ? vec3( .62, .38, .03 ) : th < .75 ? vec3( .03, .16, .30 ) : vec3( .04, .22, .10 ); col = mix( wall * .8 * shine( wn, 1., 1. ), mix( gl, vec3( .02 ) * shine( wn, 1., 1. ), fr ), o ); col = mix( col, sc * ( shine( wn, 1., 1. ) + uNight * uPower * 2.2 * step( .3, th ) ), sg );
          } else if ( fl >= top ) { // the wall round the roof
            col = wall * shine( wn, 1., 1. ) * ( 1. - .35 * band( y, G + top * F, G + top * F + .14, px ) ); if ( k < .5 ) col += uNight * uPower * mix( vec3( .1, 1.1, 1.9 ), vec3( 1.9, .8, .15 ), step( .5, vC.w ) ) * band( y, H - .35, H - .1, px );
          } else if ( k < .5 ) { // a skin of glass: panes, thin metal between them, a darker band at every floor
            vec2 p = vec2( q.x / cw, q.y / F ); float me = 1. - band( q.x, .045, cw - .045, px ) * band( q.y, .05, F - .05, px ), sp = 1. - step( .85, q.y ); vec3 tint = mix( vec3( .55, .80, .86 ), vec3( .62, .72, .86 ), step( .5, vC.w ) );
            vec3 m = normalize( n + ( vec3( h1( id ), h1( id + 9. ), h1( id + 21. ) ) - .5 ) * .030 ); float f = .26 + .74 * pow( 1. - max( dot( m, v ), 0. ), 4. ); vec3 g = heaven( turned( reflect( -v, m ) ) ) * tint * f; g += sp > .5 ? base * .10 * shine( wn, 1., 1. ) : room( id, p ) + ( h1( id + 2. ) > .6 ? vec3( .10 ) * shine( wn, 0., .3 ) * step( .55, p.y ) : vec3( 0. ) );
            col = mix( g, vec3( .34, .35, .36 ) * shine( wn, 1., 1. ), me * mix( 1., .35, blur ) );
          } else { // a hole in the wall with something behind it: a balcony, a deep frame of concrete, a window
            float lo = k < 1.5 ? .14 : k < 2.5 ? .16 : .95, hi = k < 1.5 ? 2.72 : k < 2.5 ? F - .10 : 2.40, D = k < 1.5 ? 1.45 : k < 2.5 ? .75 : .22, x0 = k < 1.5 ? .22 : k < 2.5 ? .13 : .85, x1 = cw - x0;
            if ( k < 1.5 && mod( floor( u / cw ), 3. ) == 1. ) { lo = .95; hi = 2.4; D = .2; x0 = 1.3; x1 = cw - 1.3; }
            float o = band( q.x, x0, x1, px ) * band( q.y, lo, hi, px ); vec3 face = wall; if ( k > 1.5 && k < 2.5 ) face = mix( wall, vec3( .62, .60, .55 ) * dirt, .5 ); if ( q.y < .14 && k < 1.5 ) face *= .8;
            face *= shine( wn, 1., 1. );
            if ( o > .004 ) {
              // where the look ends inside
              float tx = ( ( r.x > 0. ? x1 : x0 ) - q.x ) / ( abs( r.x ) < 1e-4 ? 1e-4 : r.x ), ty = ( ( r.y > 0. ? hi : lo ) - q.y ) / ( abs( r.y ) < 1e-4 ? 1e-4 : r.y ), tz = D / r.z, t = min( tx, min( ty, tz ) ); vec3 e = vec3( q.x + r.x * t, q.y + r.y * t, r.z * t );
              // does the sun get there: the way out has to pass through the opening
              float s = e.z / max( sl.z, .001 ); vec2 out_ = e.xy + sl.xy * s; float su = step( .001, sl.z ) * step( x0, out_.x ) * step( out_.x, x1 ) * step( out_.y, hi ) * step( lo, out_.y ), open = 1. - .55 * e.z / ( e.z + 1.1 ) - .12 * smoothstep( hi - .8, hi, e.y ); vec3 in_;
              if ( t == tz ) { // the wall at the back: a door of glass, and what hangs beside it
                float a0 = x0 + ( x1 - x0 ) * ( k < 1.5 && D > 1. ? .10 : .0 ), a1 = x0 + ( x1 - x0 ) * ( k < 1.5 && D > 1. ? .74 : 1. ), b0 = k > 1.5 && k < 2.5 ? lo + .85 : lo, b1 = D > .5 ? min( hi, lo + 2.25 ) : hi; float gx = ( e.x - a0 ) / ( a1 - a0 ), g = step( 0., gx ) * step( gx, 1. ) * step( b0, e.y ) * step( e.y, b1 ), fr = 1. - band( abs( fract( gx * 2. ) - .5 ), -1., .5 - .045 / ( a1 - a0 ) * 2., px / ( a1 - a0 ) ); fr = max( fr, 1. - band( e.y, b0 + .05, b1 - .05, px ) );
                in_ = wall * .92 * shine( wn, su, open ); vec3 gl = pane( n, v, id, vec2( gx, ( e.y - b0 ) / ( b1 - b0 ) ), open ); gl += vec3( .05 ) * uSunE * .3183 * su; in_ = mix( in_, mix( gl, ( vC.w > .5 ? vec3( .60 ) : vec3( .05 ) ) * shine( wn, su, open ), fr ), g );
                if ( k < 1.5 && D > 1. && h1( id + 7. ) > .45 && abs( e.x - x1 + .55 ) < .38 && abs( e.y - 2.05 ) < .26 ) in_ = vec3( .66 ) * shine( wn, su, open ) * ( length( vec2( e.x - x1 + .45, e.y - 2.05 ) ) < .18 ? .35 : 1. );
              } else if ( t == ty ) in_ = ( r.y > 0. ? wall * .85 * uSky * open * .55 + wall * uSunE * .02 : vec3( .30, .28, .25 ) * shine( vec3( 0., 1., 0. ), su, open * .7 ) ) ; else in_ = wall * shine( turned( T * -sign( r.x ) ), su, open * .85 );
              if ( k < 1.5 && D > 1. ) { // what keeps one from falling: glass, or iron bars, or a low wall; sometimes washing over it
                float way = h1( vec2( vC.w * 91., 3. ) ); vec3 bar = vec3( .05 ) * shine( wn, 1., 1. );
                if ( q.y < 1.12 ) { if ( way < .45 ) in_ = in_ * .62 + heaven( turned( reflect( -v, n ) ) ) * ( .10 + .6 * pow( 1. - max( dot( n, v ), 0. ), 4. ) ); else if ( way < .8 ) in_ = mix( in_, bar, max( 1. - band( mod( q.x, .14 ), .022, .118, px ), 0. ) * mix( 1., .3, smoothstep( .03, .12, px ) ) ); else in_ = wall * .9 * shine( wn, 1., 1. ); in_ = mix( in_, ( way < .45 ? vec3( .5 ) : vec3( .06 ) ) * shine( wn, 1., 1. ), band( q.y, 1.05, 1.12, px ) ); }
                float li = h1( id + 11. ), c = floor( ( q.x - x0 ) / .55 ), hh = h1( vec2( c, li * 97. ) ); if ( li > .72 && hh > .25 && q.x > x0 + .2 && q.x < x1 - .2 && q.y < 2.05 && q.y > 2.05 - .45 - .4 * hh && mod( q.x - x0, .55 ) < .44 ) in_ = ( hh < .45 ? vec3( .66, .64, .60 ) : hh < .6 ? vec3( .42, .05, .04 ) : hh < .75 ? vec3( .04, .13, .30 ) : hh < .88 ? vec3( .60, .36, .03 ) : vec3( .05, .22, .12 ) ) * shine( wn, 1., .9 );
              }
              face = mix( face, in_, o );
            } else if ( k > 2.5 && h1( id + 7. ) > .72 && abs( q.x - cw * .5 ) < .38 && abs( q.y - .52 ) < .25 ) face = vec3( .62 ) * shine( wn, 1., 1. );
            col = face; if ( q.y < .05 ) col *= .8;
          }
          gl_FragColor = vec4( col * mix( .72, 1., smoothstep( 0., 5., y ) ), 1. ); }`,
    });
    const m = new THREE.Mesh(geo, mat);
    m.frustumCulled = false; m.renderOrder = 5;
    this.group.add(m);
    if (tiles.length) { // small houses under red tiles or zinc: four slopes, broad eaves
      const g = new THREE.InstancedBufferGeometry(), c = [[-1, 0, 1], [1, 0, 1], [1, 0, -1], [-1, 0, -1]], v: number[] = []; for (let i = 0; i < 4; i++) { v.push(...c[i], ...c[(i + 1) % 4], 0, 1, 0); }
      g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); const d = new THREE.InstancedInterleavedBuffer(new Float32Array(tiles.flat()), 8); g.setAttribute('iA', new THREE.InterleavedBufferAttribute(d, 4, 0)); g.setAttribute('iB', new THREE.InterleavedBufferAttribute(d, 4, 4)); g.instanceCount = tiles.length;
      const r = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uSky: u.uSky, uSun: u.uSun, uSunE: u.uSunE },
        vertexShader: `attribute vec4 iA, iB; varying vec3 vN, vP; varying float vQ;
          void main() { vec3 p = position, h = vec3( iB.x, iB.y, iB.z ); float hip = max( 0., h.x - h.z ), hiz = max( 0., h.z - h.x ); vec3 q = p * h; int k = gl_VertexID % 3, f = gl_VertexID / 3;
            if ( k == 2 ) { q.x = f == 1 ? hip : f == 3 ? -hip : 0.; q.z = f == 0 ? hiz : f == 2 ? -hiz : 0.; }
            vec3 n = f == 0 ? vec3( 0., h.z - hiz, h.y ) : f == 1 ? vec3( h.y, h.x - hip, 0. ) : f == 2 ? vec3( 0., h.z - hiz, -h.y ) : vec3( -h.y, h.x - hip, 0. ); float c = cos( iA.w ), s = sin( iA.w );
            vN = normalize( vec3( n.x * c + n.z * s, n.y, -n.x * s + n.z * c ) ); vQ = iB.w; vP = vec3( f == 0 || f == 2 ? q.x : q.z, q.y, 0. ); gl_Position = projectionMatrix * viewMatrix * vec4( q.x * c + q.z * s + iA.x, q.y + iA.y, -q.x * s + q.z * c + iA.z, 1. ); }`,
        fragmentShader: `uniform vec3 uSky, uSun, uSunE; varying vec3 vN, vP; varying float vQ;
          void main() { bool z = vQ > .72; vec3 a = z ? vec3( .40, .39, .37 ) : mix( vec3( .36, .110, .050 ), vec3( .46, .19, .10 ), vQ ); float px = fwidth( vP.x ), w = abs( fract( vP.x * ( z ? 4. : 3.6 ) ) - .5 ) * 2.; a *= mix( .74 + .34 * w, .91, smoothstep( .06, .2, px ) ); if ( ! z ) a *= mix( .88 + .16 * step( .15, fract( vP.y * 4.5 ) ), 1., smoothstep( .05, .15, px ) );
            gl_FragColor = vec4( a * ( uSky * mix( .5, 1., vN.y ) * .9 + uSunE * .3183 * max( dot( vN, uSun ), 0. ) ), 1. ); }` }));
      r.frustumCulled = false; r.renderOrder = 5; this.group.add(r);
    }
    if (beacons.length) {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(beacons, 3));
      const p = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: u.uTime, uNight: u.uNight, uH: { value: 1 } }, vertexShader: 'uniform float uNight; varying float vK; uniform float uTime; void main() { vec4 q = modelViewMatrix * vec4( position, 1. ); gl_Position = projectionMatrix * q; gl_PointSize = clamp( ( 260. + 420. * uNight ) / -q.z, 2.5, 14. ); vK = smoothstep( .55, .9, sin( uTime * 2.6 + position.x ) * .5 + .5 ); }', fragmentShader: 'varying float vK; void main() { vec2 e = gl_PointCoord - .5; gl_FragColor = vec4( vec3( 5., .35, .2 ) * vK * exp( -dot( e, e ) * 22. ), 1. ); }' }));
      p.frustumCulled = false; p.renderOrder = 12; this.group.add(p);
    }
  }
  tick(t: number, power: number) { this.u.uTime.value = t; this.u.uPower.value = power; }
  dispose() { this.group.traverse((o) => { const m = o as THREE.Mesh; if (m.geometry) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } }); }
}
