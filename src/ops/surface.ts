import * as THREE from 'three';
import type { Press } from './press';

/**
 * Three's physically based shading with the repeated work removed: every texture is read once,
 * and a light that is off, behind the surface or in shadow costs one comparison.
 */
const CH = THREE.ShaderChunk;
const from = CH.lights_fragment_begin.indexOf('IncidentLight directLight;'), to = CH.lights_fragment_begin.indexOf('#if defined( RE_IndirectDiffuse )');
if (from < 0 || to < 0) throw new Error('three.js changed its lighting shader');
const RE = 'RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );';
const LIGHTS = CH.lights_fragment_begin.slice(0, from) + `
  IncidentLight directLight;
  #if NUM_POINT_LIGHTS > 0
    if ( pointLights[ 0 ].color.r > 0. ) { getPointLightInfo( pointLights[ 0 ], geometryPosition, directLight ); ${RE} }
  #endif
  #if NUM_SPOT_LIGHTS > 0
    if ( spotLights[ 0 ].color.r > 0. ) {
      getSpotLightInfo( spotLights[ 0 ], geometryPosition, directLight );
      if ( directLight.visible && dot( geometryNormal, directLight.direction ) > 0. ) {
        #if NUM_SPOT_LIGHT_SHADOWS > 0
          directLight.color *= shade( spotShadowMap[ 0 ], spotLightShadows[ 0 ].shadowRadius / spotLightShadows[ 0 ].shadowMapSize, spotLightShadows[ 0 ].shadowBias, vSpotLightCoord[ 0 ], 1. );
        #endif
        ${RE}
      }
    }
  #endif
  #if NUM_DIR_LIGHTS > 0
    getDirectionalLightInfo( directionalLights[ 0 ], directLight );
    if ( dot( geometryNormal, directLight.direction ) > 0. ) {
      float sh = 1.;
      #if NUM_DIR_LIGHT_SHADOWS > 0
        sh = shade( directionalShadowMap[ 0 ], directionalLightShadows[ 0 ].shadowRadius / directionalLightShadows[ 0 ].shadowMapSize, directionalLightShadows[ 0 ].shadowBias, vDirectionalShadowCoord[ 0 ], uBeyond );
      #endif
      // the building's shadows are drawn once; whatever moves has its own small map
      #if NUM_DIR_LIGHT_SHADOWS > 1
        if ( sh > 0. && directionalLightShadows[ 1 ].shadowIntensity > 0. ) sh *= shade( directionalShadowMap[ 1 ], directionalLightShadows[ 1 ].shadowRadius / directionalLightShadows[ 1 ].shadowMapSize, directionalLightShadows[ 1 ].shadowBias, vDirectionalShadowCoord[ 1 ], 1. );
      #endif
      if ( sh > 0. ) { directLight.color *= sh; ${RE} }
    }
  #endif
` + CH.lights_fragment_begin.slice(to);

/** How to read a shadow map without derivatives. Direct3D needs to hear it as a gradient of zero, which is slow elsewhere. */
export const SHADOW = { read: '#define shadowAt( m, p ) textureLod( m, p, 0. )' };
export const direct3d = () => { SHADOW.read = '#define shadowAt( m, p ) textureGrad( m, p, vec2( 0. ), vec2( 0. ) )'; };

/**
 * Five filtered reads on a disc that is turned per pixel, with one sine and cosine instead of ten.
 * They name their mip level, because Direct3D runs any other read even when its branch is not taken.
 */
const SHADE = () => `
${SHADOW.read}
  #ifdef USE_SHADOWMAP
    uniform float uBeyond;
    float shade( highp sampler2DShadow m, vec2 r, float bias, vec4 c, float beyond ) {
      vec3 q = c.xyz / c.w; q.z += bias;
      if ( any( lessThan( q.xy, vec2( 0. ) ) ) || any( greaterThan( q, vec3( 1. ) ) ) ) return beyond;
      if ( uRich < .5 ) return shadowAt( m, q );
      float f = 6.2831853 * fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( .06711056, .00583715 ) ) ) ); vec2 k = vec2( cos( f ), sin( f ) ); mat2 t = mat2( k.x * r.x, k.y * r.y, -k.y * r.x, k.x * r.y );
      return .2 * ( shadowAt( m, vec3( q.xy + t * vec2( .3162, 0. ), q.z ) ) + shadowAt( m, vec3( q.xy + t * vec2( -.4039, .3700 ), q.z ) ) + shadowAt( m, vec3( q.xy + t * vec2( .0618, -.7044 ), q.z ) )
        + shadowAt( m, vec3( q.xy + t * vec2( .5091, .6640 ), q.z ) ) + shadowAt( m, vec3( q.xy + t * vec2( -.9342, -.1652 ), q.z ) ) );
    }
  #endif`;

/** Reflections fade with the baked light around the point, so dark corners do not shine. */
const MAPS = CH.lights_fragment_maps
  .replace('iblIrradiance += getIBLIrradiance( geometryNormal );', '')
  .replace('radiance += iblRadiance;', 'radiance += iblRadiance * clamp( dot( irradiance, vec3( .3, .6, .1 ) ) / uAmbRef, 0.04, 1.6 );');

/** Sunlight where no shadow map reaches: all of it, or what a forest lets through. */
export const BEYOND = { value: 1 };
/**
 * 1 for the full light, 0 for the light of small computers: one look at the shadow map instead of five, bumps and reflections only
 * where they can be told. It is a number and not another program, so that it can change in the middle of the game.
 */
export const RICH = { value: 1 };
type Shader = THREE.WebGLProgramParametersWithUniforms;
function base(s: Shader, amb: number, pars: string) {
  s.uniforms.uAmbRef = { value: amb };
  s.uniforms.uBeyond = BEYOND;
  s.uniforms.uRich = RICH;
  s.fragmentShader = s.fragmentShader
    .replace('#include <common>', '#include <common>\nuniform float uAmbRef, uRich;\n' + pars)
    .replace('#include <shadowmap_pars_fragment>', CH.shadowmap_pars_fragment + SHADE())
    .replace('#include <lights_fragment_begin>', LIGHTS)
    .replace('#include <lights_fragment_maps>', MAPS)
    // widen highlights where the bumps change faster than the pixels, or thin joints sparkle
    .replace('#include <lights_physical_fragment>', CH.lights_physical_fragment.replaceAll('nonPerturbedNormal', 'normal'));
}

export interface LevelMaps { color: THREE.Texture; bump: THREE.Texture; grime: THREE.Texture; env: { value: THREE.Texture[] }; power: { value: number }; time: { value: number }; beat: { value: number } }
/** One material for the whole building: surface type, reflection room and tint travel with the vertices. */
export function levelMaterial(light: THREE.Texture, scale: number, maps: LevelMaps) {
  const m = new THREE.MeshStandardMaterial({ lightMap: light, lightMapIntensity: scale });
  m.onBeforeCompile = (s) => {
    base(s, 0.42, `
      uniform mediump sampler2DArray uCol, uNrm; uniform sampler2D uGrime; uniform samplerCube uEnv[ 6 ]; uniform float uPower, uTime, uBeat;
      varying vec2 vT, vG; varying float vH; varying vec3 vTan, vBit; varying vec4 vM, vC;
      vec3 room( vec3 d, float l ) { vec3 c; if ( vC.w < .5 ) c = textureLod( uEnv[ 0 ], d, l ).rgb; else if ( vC.w < 1.5 ) c = textureLod( uEnv[ 1 ], d, l ).rgb; else if ( vC.w < 2.5 ) c = textureLod( uEnv[ 2 ], d, l ).rgb; else if ( vC.w < 3.5 ) c = textureLod( uEnv[ 3 ], d, l ).rgb; else if ( vC.w < 4.5 ) c = textureLod( uEnv[ 4 ], d, l ).rgb; else c = textureLod( uEnv[ 5 ], d, l ).rgb; return c; }
      float cellHash( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * .1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }`);
    Object.assign(s.uniforms, { uCol: { value: maps.color }, uNrm: { value: maps.bump }, uGrime: { value: maps.grime }, uEnv: maps.env, uPower: maps.power, uTime: maps.time, uBeat: maps.beat });
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>
        attribute vec4 aMat, aCol; attribute vec3 aTan, aBit; attribute vec2 aGr;
        varying vec2 vT, vG; varying float vH; varying vec3 vTan, vBit; varying vec4 vM, vC;`)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvT = uv; vG = aGr; vH = position.y; vTan = normalMatrix * aTan; vBit = normalMatrix * aBit; vM = aMat * vec4( 1., .00392157, .00392157, 1. ); vC = aCol;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <map_fragment>', `
        vec4 nr = texture( uNrm, vec3( vT, vM.x ) );
        diffuseColor.rgb = texture( uCol, vec3( vT, vM.x ) ).rgb * ( abs( vM.w - 2. ) < .5 || vM.w > 5.5 ? vec3( .5 ) : vC.rgb );
        float gl = log2( max( length( dFdx( vG ) ), length( dFdy( vG ) ) ) * 512. + 1e-4 );
        if ( vM.w > 4.5 && vM.w < 5.5 ) { // a mountainside: stone where it is steep, dry grass, dark thickets in between
          vec3 a = textureLod( uGrime, vG * .23, gl - 2.1 ).rgb, b = textureLod( uGrime, vG.yx * .061 + .3, gl - 4. ).rgb, d = textureLod( uGrime, vec2( ( vG.x + vG.y ) * .10, vH * .024 ), gl - 3. ).rgb;
          float up = dot( normalize( vNormal ), ( viewMatrix * vec4( 0., 1., 0., 0. ) ).xyz ), rock = smoothstep( .72, .46, up + ( a.g - .5 ) * .55 ), wood = smoothstep( .50, .64, b.r * .6 + a.b * .4 ), grain_ = .4 + .6 * dot( diffuseColor.rgb / max( vC.rgb, vec3( 1e-3 ) ), vec3( .333 ) ) / .082;
          vec3 c = mix( vC.rgb, vec3( .040, .066, .022 ), wood * .85 ); c = mix( c, mix( vec3( .15, .088, .058 ), vec3( .27, .185, .130 ), d.r ) * ( .62 + .6 * a.b ), rock );
          diffuseColor.rgb = c * mix( clamp( grain_, .4, 1.6 ), 1., smoothstep( -1., 2.5, gl ) );
        }
        { vec3 gm = texture2D( uGrime, vG ).rgb; float gr = gm.r;
          if ( abs( vM.w - 1. ) < .5 ) { // plaster: painted dado, peeling, water stains and scuffed skirting
            float ed = 1.12 + ( gm.g - .5 ) * .012, dado = 1. - smoothstep( ed - .004, ed + .004, vH );
            diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * vec3( .40, .60, .56 ), dado * smoothstep( .30, .36, gr ) );
            diffuseColor.rgb *= 1. - .75 * ( 1. - smoothstep( .0, .012, abs( vH - 1.13 ) ) ) * step( .34, gr );
            diffuseColor.rgb *= ( 1. - .35 * smoothstep( .58, .85, gm.b ) ) * mix( .42, 1., smoothstep( -.05, .55, vH + ( gr - .5 ) * .7 ) );
          }
          diffuseColor.rgb *= .72 + .5 * gr;
          if ( vM.w > 2.5 && vM.w < 4.5 ) {
            if ( vM.w < 3.5 ) { // open water: swell and ripples that cross; what is too fine to be told apart from here turns into sheen instead of specks
              vec2 p = vG * 10.24, w = vec2( 0. ); float px = max( length( dFdx( p ) ), length( dFdy( p ) ) ), lost = 0.;
              for ( int i = 0; i < 5; i++ ) { float o = float( i ), a = .7 + o * 2.4, k = .8 * pow( 1.72, o ), f = 1. - smoothstep( .35, 1.7, k * px ); vec2 d = vec2( cos( a ), sin( a ) ); w += d * cos( dot( p, d ) * k + uTime * ( .7 + .55 * o ) + gm.g * ( 3. + o ) + gm.b * 2. ) * f; lost += 1. - f; }
              nr.xy = .5 + w * ( .012 + .012 * gm.b ); nr.b = 1. + lost * .32; diffuseColor.rgb *= .8 + .5 * gm.b;
            } else if ( nr.b < .30 ) { // rings where drops hit standing water
              vec2 p = vG * 10.24 * 2.6, c = floor( p ), w = vec2( 0. ); float r = cellHash( c ), t = fract( uTime * .9 + r * 7. ); vec2 e = fract( p ) - .5 - ( vec2( fract( r * 31. ), fract( r * 57. ) ) - .5 ) * .5; float l = length( e );
              nr.xy += e / max( l, 1e-3 ) * sin( ( l - t * .5 ) * 60. ) * exp( -abs( l - t * .5 ) * 26. ) * ( 1. - t ) * .20;
            }
          } }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vM.z * nr.b;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vM.y;')
      .replace('#include <normal_fragment_maps>', '{ vec2 b = nr.xy * 2. - 1.; normal = normalize( vTan * b.x + vBit * b.y + normal * sqrt( max( 0., 1. - dot( b, b ) ) ) ); }')
      .replace('#include <emissivemap_fragment>', `if ( abs( vM.w - 2. ) < .5 ) totalEmissiveRadiance = vC.rgb * uPower;
        else if ( vM.w > 6.5 ) totalEmissiveRadiance = vC.rgb; // a candle does not mind when the mains fail
        else if ( vM.w > 5.5 ) { // tiles that light up with the music
          vec2 p = vG * 10.24 / .6, i = floor( p ), e = abs( fract( p ) - .5 ); float b = floor( uBeat ), f = fract( uBeat ), h = cellHash( i + b * 1.7 ), ring = fract( length( i + vec2( 8.3, -5. ) ) * .16 - uBeat * .25 ); float k = mix( smoothstep( .35, .9, h ), smoothstep( .75, 1., ring ), step( .5, fract( uBeat / 32. ) ) );
          vec3 c = h < .5 ? vec3( 2.6, .25, 1.7 ) : h < .75 ? vec3( .2, 1.5, 2.4 ) : vec3( 2.6, 1., .15 ); totalEmissiveRadiance = ( c * k * ( 1.15 - .75 * f ) + vec3( .05, .02, .08 ) ) * uPower * step( max( e.x, e.y ), .455 ) * .75; }`)
      .replace('#include <envmap_physical_pars_fragment>', CH.envmap_physical_pars_fragment.replaceAll('textureLod( envMap, envMapRotation * reflectVec, roughnessToMip( roughness ) )', '( uRich < .5 && roughness > .55 ? vec4( 0. ) : vec4( room( envMapRotation * reflectVec, roughnessToMip( roughness ) ), 1. ) )'));
  };
  m.customProgramCacheKey = () => 'level';
  return m;
}

/** The ground of a big place: dead leaves everywhere, with red earth or low green on top where the map says so. */
export function landMaterial(light: THREE.Texture, scale: number, maps: LevelMaps, splat: THREE.Texture, layers: number[], tints: number[][], dry = false, cliffs = false, lush = false, /** Finer shadows, for the soil close by. */ fine?: { tex: THREE.IUniform; mat: THREE.IUniform; on: THREE.IUniform }) {
  const m = new THREE.MeshStandardMaterial({ lightMap: light, lightMapIntensity: scale }), tint = [0, 1, 2].map((i) => new THREE.Vector3(...(tints[i] ?? [1, 1, 1])));
  m.onBeforeCompile = (s) => {
    base(s, 0.42, `
      uniform mediump sampler2DArray uCol, uNrm; uniform sampler2D uGrime, uSplat; uniform samplerCube uEnv[ 6 ]; uniform vec3 uLay, uTints[ 3 ];
      varying vec2 vXZ; varying float vZone; varying mat3 vFrame; varying vec2 vUp; varying vec3 vAt, vOut;
      vec3 room( vec3 d, float l ) { vec3 c; if ( vZone < .5 ) c = textureLod( uEnv[ 0 ], d, l ).rgb; else if ( vZone < 1.5 ) c = textureLod( uEnv[ 1 ], d, l ).rgb; else if ( vZone < 2.5 ) c = textureLod( uEnv[ 2 ], d, l ).rgb; else if ( vZone < 3.5 ) c = textureLod( uEnv[ 3 ], d, l ).rgb; else if ( vZone < 4.5 ) c = textureLod( uEnv[ 4 ], d, l ).rgb; else c = textureLod( uEnv[ 5 ], d, l ).rgb; return c; }`);
    Object.assign(s.uniforms, { uCol: { value: maps.color }, uNrm: { value: maps.bump }, uGrime: { value: maps.grime }, uSplat: { value: splat }, uEnv: maps.env, uLay: { value: new THREE.Vector3(...layers) }, uTints: { value: tint } });
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aZone; varying vec2 vXZ; varying float vZone; varying mat3 vFrame; varying vec2 vUp; varying vec3 vAt, vOut;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvXZ = position.xz; vZone = aZone; vUp = vec2( normal.y, position.y ); vAt = position; vOut = normal; vFrame = normalMatrix * mat3( vec3( 1., 0., 0. ), vec3( 0., 0., -1. ), vec3( 0., 1., 0. ) );');
    s.fragmentShader = s.fragmentShader
      .replace('#include <map_fragment>', `
        vec3 sp = texture2D( uSplat, vLightMapUv ).rgb, gm = texture2D( uGrime, vXZ / 10.24 ).rgb; float mud = step( sp.g, sp.r ), up = max( sp.r, sp.g );
        vec2 q0 = mat2( .82, .57, -.57, .82 ) * vXZ / 2.2, q1 = vXZ / 2.6, gx = dFdx( q1 ), gy = dFdy( q1 ); vec3 n0 = vec3( .5, .5, .9 ); if ( uRich > .5 ) n0 = texture( uNrm, vec3( q0, uLay.x ) ).rgb; vec3 c0 = texture( uCol, vec3( q0, uLay.x ) ).rgb * uTints[ 0 ], n1 = n0, c1 = c0;${lush ? `
        { // meadow: clumps of lighter and darker green, and some earth between them. Only colour, nothing more to draw
          float a = texture2D( uGrime, vXZ.yx / 3.3 + .37 ).r, b = gm.r, f = a * .6 + b * .4; c0 *= mix( vec3( .60, .72, .62 ), vec3( 1.62, 1.36, .98 ), smoothstep( .36, .64, f ) ); c0 = mix( c0, vec3( .20, .125, .062 ) * ( .5 + 6. * dot( c0, vec3( .333 ) ) ), smoothstep( .58, .70, a * .5 + ( 1. - b ) * .5 ) * .45 ); }` : ''}
        if ( up > .04 ) { float l = mix( uLay.z, uLay.y, mud ); if ( uRich > .5 ) n1 = textureGrad( uNrm, vec3( q1, l ), gx, gy ).rgb; c1 = textureGrad( uCol, vec3( q1, l ), gx, gy ).rgb * mix( uTints[ 2 ], uTints[ 1 ], mud ); }
        // bright leaves lie on top of the soil, so they go last
        float lum = dot( c0, vec3( .5 ) ), k = smoothstep( .30, .70, up + ( gm.r - .5 ) * .30 + ( texture2D( uGrime, vXZ.yx / 1.7 ).g - .5 ) * .42 * uRich - ( lum - .10 ) * 1.6 * mud ); float wet = sp.b * smoothstep( .25, .75, sp.b + ( gm.g - .5 ) * .5 );
        vec3 nr = mix( n0, n1, k ); diffuseColor.rgb = mix( c0, c1, k ) * ( .70 + .55 * gm.r ) * ( 1. - .42 * wet ); float pool = smoothstep( .62, .86, sp.b + ( gm.b - .5 ) * .25 ) * k * mud; nr = mix( nr, vec3( .5, .5, .035 ), pool * .92 ); nr.b *= 1. - .45 * wet; diffuseColor.rgb *= 1. - .35 * pool;${dry ? ' nr.b = max( nr.b, .66 );' : ''}${cliffs ? `
        { // layers of rock come through where the ground is steep; every ledge is light above and dark below. Seen from the side, so nothing is drawn out
          float st = smoothstep( .74, .50, vUp.x + ( gm.b - .5 ) * .30 ), ft = log2( max( length( dFdx( vAt ) ), length( dFdy( vAt ) ) ) + 1e-5 );
          if ( st > .01 ) {
          vec2 side = pow( abs( vOut.xz ) + 1e-3, vec2( 5. ) ); side /= side.x + side.y; float along = vAt.x * side.y + vAt.z * side.x, fc = ft + log2( float( textureSize( uCol, 0 ).x ) / 2.7 );
          vec2 w = vec2( vAt.x * .019 + vAt.z * .023, vAt.y * .105 + gm.g * .04 ), v = vec2( ( vAt.x + vAt.z ) * .052, vAt.y * .165 + gm.r * .06 ); vec3 g1 = textureLod( uGrime, w, ft + 6.2 ).rgb, g2 = textureLod( uGrime, v, ft + 6.9 ).rgb; float e1 = textureLod( uGrime, w + vec2( .0, .012 ), ft + 6.2 ).r, e2 = textureLod( uGrime, v + vec2( .0, .014 ), ft + 6.9 ).g;
          vec3 ra = textureLod( uCol, vec3( vAt.zy / 2.7, uLay.y ), fc ).rgb, rb = textureLod( uCol, vec3( vAt.xy / 2.7 + .37, uLay.y ), fc ).rgb, rk = ra * side.x + rb * side.y; float grit = dot( rk, vec3( .333 ) ) / .115;
          float ledge = clamp( 1. + ( g1.r - e1 ) * 2.4 + ( g2.g - e2 ) * 1.1, .45, 1.5 ), crack = smoothstep( .64, .76, g2.b ) * smoothstep( .45, .6, textureLod( uGrime, vec2( along * .33, vAt.y * .09 ), ft + 7.6 ).r );
          vec3 stone = mix( vec3( .150, .080, .050 ), vec3( .285, .190, .130 ), smoothstep( .36, .66, g1.r * .6 + g1.b * .4 ) ) * ( .66 + .55 * g2.r ) * ledge * ( 1. - .55 * crack ) * clamp( .35 + .65 * grit, .35, 1.75 );
          diffuseColor.rgb = mix( diffuseColor.rgb, stone, st ); nr = mix( nr, vec3( .5, .5, .92 ), st ); }
        }` : ''}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = nr.b;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = 0.;')
      .replace('#include <normal_fragment_maps>', '{ vec2 b = nr.xy * 2. - 1.; b.x *= 1.; mat3 f = vFrame; vec3 g = normal; f[ 0 ] = normalize( f[ 0 ] - g * dot( g, f[ 0 ] ) ); f[ 1 ] = normalize( f[ 1 ] - g * dot( g, f[ 1 ] ) ); normal = normalize( f[ 0 ] * b.x + f[ 1 ] * b.y + g * sqrt( max( 0., 1. - dot( b, b ) ) ) ); }')
      .replace('#include <envmap_physical_pars_fragment>', CH.envmap_physical_pars_fragment.replaceAll('textureLod( envMap, envMapRotation * reflectVec, roughnessToMip( roughness ) )', '( roughness > .62 ? vec4( 0. ) : vec4( room( envMapRotation * reflectVec, roughnessToMip( roughness ) ) * smoothstep( .62, .38, roughness ), 1. ) )'));
  };
  if (fine) {
    const own = m.onBeforeCompile;
    m.onBeforeCompile = (s, r) => {
      own.call(m, s, r);
      Object.assign(s.uniforms, { uFine: fine.tex, uFineM: fine.mat, uFineOn: fine.on });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform mat4 uFineM; varying vec3 vFine;').replace('vXZ = position.xz;', 'vXZ = position.xz; vFine = ( uFineM * vec4( position, 1. ) ).xyz;');
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform highp sampler2DShadow uFine; uniform float uFineOn; varying vec3 vFine;')
        .replace('if ( sh > 0. ) { directLight.color *= sh;', `if ( sh > 0. && uFineOn > 0. && all( greaterThan( vFine, vec3( 0. ) ) ) && all( lessThan( vFine, vec3( 1. ) ) ) ) { float f_ = 6.2831853 * fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( .06711056, .00583715 ) ) ) ); mat2 t_ = mat2( cos( f_ ), sin( f_ ), -sin( f_ ), cos( f_ ) ); float b_ = 0.;
          for ( int i = 0; i < 5; i++ ) { float o = float( i ); b_ += .2 * shadowAt( uFine, vec3( vFine.xy + t_ * vec2( cos( o * 2.4 ), sin( o * 2.4 ) ) * sqrt( ( o + .5 ) / 5. ) * .0006, vFine.z - .0002 ) ); } sh *= b_; }
        if ( sh > 0. ) { directLight.color *= sh;`);
    };
  }
  m.customProgramCacheKey = () => 'land' + dry + cliffs + lush + !!fine;
  return m;
}

/**
 * A face that lives: lids, eyes and jaw are moved where the sculpt says they are (`traits` in tools/forge/folk.py), before the bones move everything.
 * uFace: lids shut, mouth open, eyes to the side and up. uLid: half width of an eye, its height above and below the middle, its slant. uLip: half width of the mouth, its smile.
 * All four weights of an eye go to the head, and that is how its corners are known from those of the skin.
 */
export const FACE = `
  vGap = vec2( 0. );
  if ( position.y > 1.55 && uFace != vec4( 0. ) ) {
    float sd = position.x < 0. ? -1. : 1.; vec3 m = vec3( position.x * sd, position.yz ), e = m - vec3( .0312, 1.7000, .0674 );
    if ( skinIndex.x == skinIndex.y ) {
      // the flesh in the inner corner stays where it is
      vec2 a = vec2( uFace.z * sd, uFace.w ) * smoothstep( .0180, .0225, m.x ), c = cos( a ), n = sin( a ); e.xz = vec2( e.x * c.x + e.z * n.x, e.z * c.x - e.x * n.x ); e.yz = vec2( e.y * c.y + e.z * n.y, e.z * c.y - e.y * n.y );
      transformed = vec3( ( e.x + .0312 ) * sd, e.yz + vec2( 1.7000, .0674 ) );
    } else if ( uFace.x > 0. && e.z > -.004 && dot( e, e ) < .00050 ) {
      float t = ( m.x - .0296 ) / uLid.x, mid = 1.7 + uLid.w * t, u = mid + uLid.y * pow( max( 0., 1. - pow( min( abs( t + .12 ), 1. ), 2.3 ) ), .75 ), l = mid - uLid.z * pow( max( 0., 1. - pow( min( abs( t - .10 ), 1. ), 2.2 ) ), .85 );
      float h = ( u - l ) * uFace.x, r = dot( e.yz, e.yz ); e.y += m.y * 2. > u + l ? -.93 * h * ( 1. - smoothstep( .0004, .0090, m.y - u ) ) : .13 * h * ( 1. - smoothstep( .0004, .0060, l - m.y ) );
      transformed = vec3( position.x, e.y + 1.7000, .0674 + sqrt( max( r - e.y * e.y, e.z * e.z * .3 ) ) );
    } else if ( m.y < 1.660 && uFace.y > 0. ) {
      float t = m.x / uLip.x, ym = 1.6364 + .0006 * cos( 3.1416 * min( t, 1. ) ) + uLip.y * t * t, inn = 1. - smoothstep( .66, 1.04, t ), low = step( .045, m.z ) * ( 1. - smoothstep( ym - .0008, ym + .0004, m.y ) );
      float d = mix( 1. - smoothstep( ym - .018, ym + .012, m.y ), low, inn ) * smoothstep( 1.556, 1.600, m.y ) * smoothstep( -.02, .045, m.z ) * uFace.y;
      transformed.yz -= vec2( .0085, .0032 ) * d; vGap = vec2( low, inn );
    }
  }`;
/** Brown skin keeps its warmth under a pale sky. */
const WARM = 'diffuseColor.rgb = mix( vec3( dot( diffuseColor.rgb, vec3( .30, .59, .11 ) ) ), diffuseColor.rgb, 1. + .24 * smoothstep( 1.5, 2.6, diffuseColor.r / ( diffuseColor.b + 1e-3 ) ) );';
/** Between the lips it is dark, and the upper teeth show when the mouth is wide open. */
export const MOUTH = `
  if ( uFace.y > .02 && vGap.y > .01 ) {
    float g = smoothstep( .10, .40, vGap.x * ( 1. - vGap.x ) * 4. ) * min( 1., uFace.y * 2.6 ) * smoothstep( .0, .5, vGap.y );
    diffuseColor.rgb = mix( diffuseColor.rgb, mix( vec3( .022, .007, .006 ), vec3( .27, .24, .20 ), smoothstep( .06, .12, vGap.x ) * ( 1. - smoothstep( .20, .32, vGap.x ) ) * smoothstep( .25, .55, uFace.y ) * smoothstep( .45, .95, vGap.y ) ), g ); orm.g = mix( orm.g, 1., g );
  }`;

/** People and weapons: lit by the baked probe grid instead of a lightmap. */
export function actorMaterial(m: THREE.MeshStandardMaterial, o: { probe: { value: THREE.Vector3[] }; tint?: { value: THREE.Color[] }; weave?: THREE.Texture; /** Off for people whose own colours are already right. */ lift?: boolean; /** Varnish over the paint. */ coat?: boolean; /** Dressed in white, up to this height. */ white?: boolean; hem?: number; /** People with lids and lips that move, see FACE. */ face?: { now: { value: THREE.Vector4 }; lid: number[]; lip: number[] } }) {
  const orm = (t: string) => t.replace(/texture2D\( (roughness|metalness|ao)Map, v\w+Uv \)/g, 'orm');
  m.onBeforeCompile = (s) => {
    base(s, 0.30, `uniform vec3 uProbe[ 6 ];${o.tint ? ' uniform vec3 uTint[ 2 ];' : ''}${o.weave ? ' uniform sampler2D uWeave;' : ''}`);
    s.uniforms.uProbe = o.probe;
    if (o.tint) s.uniforms.uTint = o.tint;
    if (o.weave) s.uniforms.uWeave = { value: o.weave };
    if (o.white) { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vTall;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvTall = position.y;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vTall;'); }
    if (o.face) {
      Object.assign(s.uniforms, { uFace: o.face.now, uLid: { value: new THREE.Vector4(...o.face.lid) }, uLip: { value: new THREE.Vector2(...o.face.lip) } });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec4 uFace, uLid; uniform vec2 uLip; varying vec2 vGap;').replace('#include <begin_vertex>', '#include <begin_vertex>' + FACE);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec4 uFace; varying vec2 vGap;');
    }
    s.fragmentShader = s.fragmentShader
      // the sensor lifts dark kit out of the murk
      .replace('#include <map_fragment>', `vec4 orm = texture2D( roughnessMap, vRoughnessMapUv );\n#include <map_fragment>\n${o.tint ? 'diffuseColor.rgb *= orm.b > .75 ? uTint[ 0 ] : orm.b > .25 ? uTint[ 1 ] : vec3( 1. );' : ''}
        ${o.lift === false ? 'diffuseColor.rgb = pow( diffuseColor.rgb, vec3( .95 ) ) * 1.12;' : 'diffuseColor.rgb = pow( diffuseColor.rgb, vec3( .84 ) ) * 1.45;'}${o.white ? 'diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .80, .78, .73 ) * ( .72 + .5 * sqrt( dot( diffuseColor.rgb, vec3( .30, .59, .11 ) ) ) ), smoothstep( .6, .85, orm.g ) * ( 1. - smoothstep( ' + (o.hem ?? 1.44).toFixed(2) + ', ' + ((o.hem ?? 1.44) + .06).toFixed(2) + ', vTall ) ) );' : ''}${o.face ? WARM + MOUTH : ''}`)
      .replace('#include <roughnessmap_fragment>', orm(CH.roughnessmap_fragment))
      // cloth uses the metal channel to say which parts take the uniform's colour
      .replace('#include <metalnessmap_fragment>', o.tint ? 'float metalnessFactor = metalness;' : orm(CH.metalnessmap_fragment))
      // skin and cloth give back little of the sky, or a dark face turns to ash. The eyes keep a glint, but not so much that they look blind
      .replace('#include <aomap_fragment>', orm(CH.aomap_fragment) + (o.face ? '\nreflectedLight.indirectSpecular *= .38;' : o.tint && o.weave ? '\nreflectedLight.indirectSpecular *= .20; reflectedLight.directSpecular *= .26;' : ''))
      .replace(RE_PROBE, `${RE_PROBE}
          { vec3 wn = inverseTransformDirection( normal, viewMatrix ), w2 = wn * wn;
            irradiance += 1.7 * ( w2.x * ( wn.x > 0. ? uProbe[ 0 ] : uProbe[ 1 ] ) + w2.y * ( wn.y > 0. ? uProbe[ 2 ] : uProbe[ 3 ] ) + w2.z * ( wn.z > 0. ? uProbe[ 4 ] : uProbe[ 5 ] ) ); }`);
    // cloth threads that the sculpt's texture is too coarse to hold
    if (o.weave) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', CH.normal_fragment_maps.replace('mapN.xy *= normalScale;',
      'mapN.xy *= normalScale; mapN.xy += ( texture2D( uWeave, vNormalMapUv * 6. ).xy * 2. - 1. ) * .55 * smoothstep( ' + (o.tint ? '.74, .88' : '.6, .85') + ', orm.g );'));
    if (o.coat) s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', VARNISH);
  };
  m.customProgramCacheKey = () => ['actor', !!o.tint, !!o.weave, o.lift !== false, !!o.face, !!o.white, o.hem, !!o.coat].join();
  return m;
}
/** What has been sprayed and varnished, by the name of its model. */
export const varnished = (n: string) => /^(taxi|candongueiro|autocarro|jipe|lancha|camiao|bote)/.test(n);
/**
 * Clear varnish over paint: one more look at the sky, sharper than the paint under it and stronger at a slant, and the sun as a small hard spot.
 * Only where the paint is, which its roughness tells: tyres, rubber and glass have none.
 */
const VARNISH = `
  { float coat = smoothstep( .30, .37, orm.g ) * ( 1. - smoothstep( .60, .72, orm.g ) );
    if ( coat > .01 ) {
      vec3 gn = nonPerturbedNormal; float f = ( .045 + .955 * pow( 1. - saturate( dot( gn, geometryViewDir ) ), 5. ) ) * coat;
      vec3 sky = vec3( 0. );
      #ifdef USE_ENVMAP
        sky = getIBLRadiance( geometryViewDir, gn, .07 ) * clamp( dot( irradiance, vec3( .3, .6, .1 ) ) / uAmbRef, .04, 1.6 );
      #endif
      #if NUM_DIR_LIGHTS > 0
        // what light the paint gives back says whether the sun gets here at all
        vec3 half_ = normalize( directionalLights[ 0 ].direction + geometryViewDir ); float lit = saturate( dot( reflectedLight.directDiffuse, vec3( .33 ) ) / ( dot( diffuseColor.rgb * directionalLights[ 0 ].color, vec3( .33 ) ) * .06 + 1e-4 ) );
        sky += directionalLights[ 0 ].color * lit * pow( saturate( dot( gn, half_ ) ), 1400. ) * 26.;
      #endif
      outgoingLight = outgoingLight * ( 1. - f ) + sky * f;
    } }
  #include <opaque_fragment>`;
/** Things that stand still: the light around each one travels with it, so all of a kind share one draw. */
export function propMaterial(m: THREE.MeshStandardMaterial, coat = false) {
  const orm = (t: string) => t.replace(/texture2D\( (roughness|metalness|ao)Map, v\w+Uv \)/g, 'orm');
  m.onBeforeCompile = (s) => {
    base(s, 0.30, 'varying vec3 vUp_, vMid_, vLow_;');
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aUp, aMid, aLow; varying vec3 vUp_, vMid_, vLow_;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvUp_ = aUp; vMid_ = aMid; vLow_ = aLow;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <map_fragment>', 'vec4 orm = texture2D( roughnessMap, vRoughnessMapUv );\n#include <map_fragment>')
      .replace('#include <roughnessmap_fragment>', orm(CH.roughnessmap_fragment)).replace('#include <metalnessmap_fragment>', orm(CH.metalnessmap_fragment)).replace('#include <aomap_fragment>', orm(CH.aomap_fragment))
      .replace(RE_PROBE, `${RE_PROBE}
          { vec3 wn = inverseTransformDirection( normal, viewMatrix ); irradiance += 1.25 * ( wn.y > 0. ? mix( vMid_, vUp_, wn.y * wn.y ) : mix( vMid_, vLow_, wn.y * wn.y ) ); }`);
    if (coat) s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', VARNISH);
  };
  m.customProgramCacheKey = () => 'prop' + coat;
  return m;
}
/** Passers-by: their bones come out of a picture, one line for every moment, and their clothes are dyed one by one. */
export function crowdMaterial(m: THREE.MeshStandardMaterial, pic: THREE.DataTexture, white: boolean, hem = 0.92) {
  propMaterial(m);
  const own = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    own.call(m, s, r);
    s.uniforms.uPic = { value: pic }; s.uniforms.uHem = { value: hem };
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      uniform highp sampler2D uPic; attribute vec4 skinIndex, skinWeight; attribute vec3 aRow, aCloth; varying vec3 vCloth; varying float vTall; mat4 bent_;
      mat4 bone_( float j, float y ) { int x = int( j ) * 3; return transpose( mat4( texelFetch( uPic, ivec2( x, int( y ) ), 0 ), texelFetch( uPic, ivec2( x + 1, int( y ) ), 0 ), texelFetch( uPic, ivec2( x + 2, int( y ) ), 0 ), vec4( 0., 0., 0., 1. ) ) ); }
      mat4 body_( float y ) { return bone_( skinIndex.x, y ) * skinWeight.x + bone_( skinIndex.y, y ) * skinWeight.y + bone_( skinIndex.z, y ) * skinWeight.z + bone_( skinIndex.w, y ) * skinWeight.w; }`)
      .replace('#include <beginnormal_vertex>', 'float cut_ = step( 1.5, aRow.z ), mid_ = aRow.z - 2. * cut_; bent_ = body_( aRow.x ) * ( 1. - mid_ ) + body_( aRow.y ) * mid_;\n#include <beginnormal_vertex>\nobjectNormal = mat3( bent_ ) * objectNormal;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvCloth = aCloth; vTall = position.y; transformed = ( bent_ * vec4( position, 1. ) ).xyz; if ( cut_ > .5 && position.y < .98 ) transformed = vec3( 0., .98, 0. );');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uHem; varying vec3 vCloth; varying float vTall;').replace('#include <map_fragment>', `#include <map_fragment>
      { float l = dot( diffuseColor.rgb, vec3( .30, .59, .11 ) ), c = smoothstep( .62, .74, orm.g ) * ( 1. - smoothstep( 1.556, 1.562, vTall ) ) * smoothstep( .008, .022, l );
        diffuseColor.rgb = pow( diffuseColor.rgb, vec3( .95 ) ) * 1.12;
        diffuseColor.rgb = mix( diffuseColor.rgb, ${white ? 'vec3( .80, .78, .73 ) * ( .72 + .5 * sqrt( l ) )' : 'vCloth * ( .30 + 1.1 * sqrt( l ) )'}, c * ${white ? '.96' : '.80 * smoothstep( uHem - .004, uHem + .004, vTall )'} ); }`);
  };
  m.customProgramCacheKey = () => 'crowd' + white;
  return m;
}
/** Small things of one colour each, in the light of the place they are carried to. */
export function smallMaterial<T extends THREE.MeshStandardMaterial>(m: T, probe: { value: THREE.Vector3[] }) {
  m.onBeforeCompile = (s) => {
    base(s, 0.3, 'uniform vec3 uProbe[ 6 ];');
    s.uniforms.uProbe = probe;
    s.fragmentShader = s.fragmentShader.replace(RE_PROBE, `${RE_PROBE}
          { vec3 wn = inverseTransformDirection( normal, viewMatrix ), w2 = wn * wn;
            irradiance += 1.25 * ( w2.x * ( wn.x > 0. ? uProbe[ 0 ] : uProbe[ 1 ] ) + w2.y * ( wn.y > 0. ? uProbe[ 2 ] : uProbe[ 3 ] ) + w2.z * ( wn.z > 0. ? uProbe[ 4 ] : uProbe[ 5 ] ) ); }`);
  };
  m.customProgramCacheKey = () => 'small';
  return m;
}
const RE_PROBE = 'vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );';

/**
 * Metal, wood and grips without a single picture: colour, roughness and metal travel with the points, and wear, scratches and
 * the cut of a grip are worked out on the spot. Without `probe` it stands under ordinary lamps, as on the table of the inventory.
 */
export function forgeMaterial(probe?: { value: THREE.Vector3[] }) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true });
  m.onBeforeCompile = (s) => {
    if (probe) { base(s, 0.3, 'uniform vec3 uProbe[ 6 ];'); s.uniforms.uProbe = probe; }
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aStuff; varying vec4 vStuff; varying vec3 vAt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvStuff = aStuff; vAt = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec4 vStuff; varying vec3 vAt;
      float h3( vec3 p ) { p = fract( p * .3183099 + .1 ); p *= 17.; return fract( p.x * p.y * p.z * ( p.x + p.y + p.z ) ); }
      float n3( vec3 p ) { vec3 i = floor( p ), f = fract( p ); f = f * f * ( 3. - 2. * f ); return mix( mix( mix( h3( i ), h3( i + vec3( 1., 0., 0. ) ), f.x ), mix( h3( i + vec3( 0., 1., 0. ) ), h3( i + vec3( 1., 1., 0. ) ), f.x ), f.y ), mix( mix( h3( i + vec3( 0., 0., 1. ) ), h3( i + vec3( 1., 0., 1. ) ), f.x ), mix( h3( i + vec3( 0., 1., 1. ) ), h3( i + vec3( 1. ) ), f.x ), f.y ), f.z ); }`)
      .replace('#include <map_fragment>', `
        float kind = floor( vStuff.z + .5 ), smear = n3( vAt * 90. ), fine = n3( vAt * vec3( 900., 900., 260. ) ), bare = vStuff.w * smoothstep( .30, .62, n3( vAt * 210. ) * .6 + smear * .4 ), high = 0.;
        diffuseColor.rgb *= .94 + .11 * smear + .05 * ( fine - .5 );
        if ( vStuff.y > .5 ) diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .52, .51, .49 ), bare * .75 ); else diffuseColor.rgb += .035 * bare;
        // the hand never slips on this; fade keeps the cuts away from what is too far to show them
        if ( kind > .5 ) {
          float fade = 1. - smoothstep( .15, .5, length( fwidth( vAt ) ) * 420. );
          if ( kind < 1.5 ) high = ( n3( vAt * 1050. ) - .5 ) * .00042 * smoothstep( -.010, -.022, vAt.y );
          else {
            float ring = sin( ( vAt.x * 5. + vAt.y * 1.1 + vAt.z * .9 + .010 * n3( vAt * vec3( 60., 22., 60. ) ) ) * 900. ) * .5 + .5; diffuseColor.rgb *= .66 + .55 * ring * ( .6 + .4 * fine );
            vec2 q = vec2( vAt.y + vAt.z * .9, vAt.y - vAt.z * .9 ) * 430.; vec2 e = abs( fract( q ) - .5 ), w2_ = .5 - .5 * cos( 6.2831853 * q ); float cut = kind < 3.5 ? 1. : smoothstep( -.030, -.036, vAt.y ) * smoothstep( -.084, -.078, vAt.y );
            high = w2_.x * w2_.y * .00030 * cut; diffuseColor.rgb *= 1. - .45 * cut * smoothstep( .30, .5, max( e.x, e.y ) ) * fade;
          }
          high *= fade;
        }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp( vStuff.x + ( smear - .5 ) * .07 + ( fine - .5 ) * .09 * vStuff.y - bare * .10, .08, 1. );')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = max( vStuff.y, bare * step( .5, vStuff.y ) );')
      .replace('#include <normal_fragment_maps>', `if ( kind > .5 ) { vec3 p = - vViewPosition, sx = dFdx( p ), sy = dFdy( p ), r1 = cross( sy, normal ), r2 = cross( normal, sx ); float det = dot( sx, r1 ); vec2 dh = vec2( dFdx( high ), dFdy( high ) ); normal = normalize( abs( det ) * normal - sign( det ) * ( dh.x * r1 + dh.y * r2 ) ); }`);
    if (probe) s.fragmentShader = s.fragmentShader.replace(RE_PROBE, `${RE_PROBE}
          { vec3 wn = inverseTransformDirection( normal, viewMatrix ), w2 = wn * wn;
            irradiance += 1.7 * ( w2.x * ( wn.x > 0. ? uProbe[ 0 ] : uProbe[ 1 ] ) + w2.y * ( wn.y > 0. ? uProbe[ 2 ] : uProbe[ 3 ] ) + w2.z * ( wn.z > 0. ? uProbe[ 4 ] : uProbe[ 5 ] ) ); }`);
  };
  m.customProgramCacheKey = () => 'forge' + !!probe;
  return m;
}

/** The same light sums for small things without a surface of their own. */
export function plainMaterial<T extends THREE.MeshStandardMaterial>(m: T) {
  m.onBeforeCompile = (s) => base(s, 0.3, '');
  m.customProgramCacheKey = () => 'plain';
  return m;
}

type State = { bindTexture(a: number, b: WebGLTexture): void; pixelStorei(a: number, b: number | boolean): void };
const handle = (r: THREE.WebGLRenderer, t: THREE.Texture) => (r.properties.get(t) as { __webglTexture: WebGLTexture }).__webglTexture;
/** Changes how finely slanted surfaces are read, without loading the texture again. */
export function setAniso(r: THREE.WebGLRenderer, t: THREE.Texture, n: number) {
  const gl = r.getContext() as WebGL2RenderingContext, x = gl.getExtension('EXT_texture_filter_anisotropic');
  const own = (t as THREE.ExternalTexture).isExternalTexture ? (t as THREE.ExternalTexture).sourceTexture as WebGLTexture : handle(r, t);
  if (!x || !own) return;
  const k = (t as THREE.DataArrayTexture).isDataArrayTexture || t.userData.stack ? gl.TEXTURE_2D_ARRAY : gl.TEXTURE_2D;
  (r.state as unknown as State).bindTexture(k, own);
  gl.texParameterf(k, x.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(n, r.capabilities.getMaxAnisotropy()));
}

/** A shadow map that is nothing but depth. The colours that the renderer adds are never looked at, and would take twice the room again. */
export function depthOnly(r: THREE.WebGLRenderer, s: THREE.LightShadow<THREE.OrthographicCamera | THREE.PerspectiveCamera>, w: number, h: number) {
  const rt = new THREE.WebGLRenderTarget(w, h), d = (rt.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedShortType)), gl = r.getContext() as WebGL2RenderingContext;
  s.mapSize.set(w, h);
  d.format = THREE.DepthFormat;
  d.compareFunction = THREE.LessEqualCompare;
  d.minFilter = d.magFilter = THREE.LinearFilter;
  s.map = rt;
  // the renderer would do this if it had made the map itself
  s.camera.updateProjectionMatrix();
  r.initRenderTarget(rt);
  const c = r.properties.get(rt.texture) as { __webglTexture: WebGLTexture | null };
  gl.bindFramebuffer(gl.FRAMEBUFFER, (r.properties.get(rt) as { __webglFramebuffer: WebGLFramebuffer }).__webglFramebuffer);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, null, 0);
  if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE) { gl.deleteTexture(c.__webglTexture); c.__webglTexture = null; }
  else gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, c.__webglTexture, 0);
  r.resetState();
}

/** A stack of same-size tiles, so different surfaces can share one draw. */
export function stack(r: THREE.WebGLRenderer, press: Press, tiles: TexImageSource[], srgb: boolean, size = 1024): THREE.Texture {
  const small = press.stack(tiles as (TexImageSource & { width: number; height: number })[], srgb, size);
  if (small) { small.userData.stack = true; return small; }
  const n = 1024, t = new THREE.DataArrayTexture(null, n, n, tiles.length);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.unpackAlignment = 4;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.source.dataReady = false; // only reserves the memory, the tiles go straight in below
  t.needsUpdate = true;
  r.initTexture(t);
  const gl = r.getContext() as WebGL2RenderingContext, st = r.state as unknown as State;
  st.bindTexture(gl.TEXTURE_2D_ARRAY, handle(r, t));
  st.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  st.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  st.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  tiles.forEach((im, i) => gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, n, n, 1, gl.RGBA, gl.UNSIGNED_BYTE, im));
  gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
  return t;
}
export function plain(css: string) {
  const c = document.createElement('canvas');
  c.width = c.height = 1024;
  const g = c.getContext('2d')!;
  g.fillStyle = css;
  g.fillRect(0, 0, 1024, 1024);
  return c;
}

/** Metres covered by one repeat of the grime tile. */
export const GRIME = 10.24;
/** Dirt, paint edges and water runs, worked out once instead of for every pixel of every frame. */
export function grime(r: THREE.WebGLRenderer) {
  const rt = new THREE.WebGLRenderTarget(1024, 1024, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: 4 });
  const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false,
    vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4( position.xy, 0., 1. ); }',
    fragmentShader: `varying vec2 u;
      float h( ivec2 p, int s ) { uint x = uint( p.x * 374761393 + p.y * 668265263 + s * 1274126177 ); x = ( x ^ ( x >> 13 ) ) * 1274126177u; return float( ( x ^ ( x >> 16 ) ) & 65535u ) / 65535.; }
      float l( ivec2 per, int s ) { vec2 p = u * vec2( per ); ivec2 i = ivec2( floor( p ) ); vec2 f = fract( p ); f = f * f * ( 3. - 2. * f );
        ivec2 a = i % per, b = ( i + 1 ) % per; return mix( mix( h( a, s ), h( ivec2( b.x, a.y ), s ), f.x ), mix( h( ivec2( a.x, b.y ), s ), h( b, s ), f.x ), f.y ); }
      float n( ivec2 per, int s ) { return mix( l( per, s ), l( per, s + 1 ), .3 ); }
      void main(){ gl_FragColor = vec4( n( ivec2( 17 ), 1 ) * .6 + n( ivec2( 54 ), 3 ) * .3 + n( ivec2( 174 ), 5 ) * .1, n( ivec2( 92 ), 7 ), n( ivec2( 72, 4 ), 9 ), 1. ); }`,
  }));
  q.frustumCulled = false;
  const before = r.getRenderTarget();
  r.setRenderTarget(rt);
  r.render(q, new THREE.Camera());
  r.setRenderTarget(before);
  q.material.dispose();
  q.geometry.dispose();
  return rt.texture;
}
