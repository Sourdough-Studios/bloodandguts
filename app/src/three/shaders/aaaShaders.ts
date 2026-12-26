import * as THREE from 'three';

/**
 * Curated AAA Open-Source-Inspired GLSL Shaders for Blood and Guts.
 *
 * 1. Tsushima / Breath of the Wild Instanced Grass Wind Shader
 *    (inspired by SimonDev Quick_Grass [MIT] & James Smyth three-grass-demo [MIT])
 * 2. Guilty Gear / Genshin / Okami Rim-Lit & Shadow-Hatched Toon Enhancement
 *    (inspired by ZaneAtega Three-js-Anime-Shader [MIT] & three-liltoon [MIT])
 * 3. Maxime Heckel / Okami Woodblock Ink-Edge & Washi Paper Post-Processing Shader
 *    (inspired by Maxime Heckel "On Crafting Painterly Shaders" & Three.js ShaderPass)
 *
 * All shaders are WebGL1 & WebGL2 safe, avoid per-frame heap allocations, and
 * dispose cleanly via standard Three.js material disposal.
 */

export type GrassMood = 'day' | 'sunset' | 'twilight' | 'shadow_king';

export interface GrassBlastInput {
  x: number;
  z: number;
  radius: number;
  strength: number;
}

export interface TsushimaGrassUpdateParams {
  time: number;
  mood?: GrassMood;
  windDir?: readonly [number, number] | THREE.Vector2;
  windStrength?: number;
  sunDir?: readonly [number, number, number] | THREE.Vector3;
  blasts?: ReadonlyArray<GrassBlastInput | THREE.Vector4>;
  fogColor?: number | THREE.Color;
  fogDensity?: number;
}

interface GrassMoodPalette {
  baseHex: number;
  tipHex: number;
  plumeHex: number;
  sunHex: number;
  sunDir: readonly [number, number, number];
  windDir: readonly [number, number];
  windStrength: number;
  fogHex: number;
  fogDensity: number;
}

const GRASS_MOOD_PALETTES: Record<GrassMood, GrassMoodPalette> = {
  day: {
    baseHex: 0x2e4021,
    tipHex: 0x8d9551,
    plumeHex: 0xf2e6bc,
    sunHex: 0xfff3d4,
    sunDir: [26, 24, -34],
    windDir: [0.86, 0.51],
    windStrength: 0.42,
    fogHex: 0xdfd3b8,
    fogDensity: 0.0062,
  },
  sunset: {
    baseHex: 0x3b2a1c,
    tipHex: 0xb87439,
    plumeHex: 0xffcf87,
    sunHex: 0xffa852,
    sunDir: [34, 13, -38],
    windDir: [0.92, 0.39],
    windStrength: 0.56,
    fogHex: 0xd98a58,
    fogDensity: 0.0085,
  },
  twilight: {
    baseHex: 0x172433,
    tipHex: 0x3d5c6e,
    plumeHex: 0xc2d8f0,
    sunHex: 0xcce0ff,
    sunDir: [22, 30, -32],
    windDir: [0.78, 0.63],
    windStrength: 0.62,
    fogHex: 0x1f2e52,
    fogDensity: 0.0105,
  },
  shadow_king: {
    baseHex: 0x1d1118,
    tipHex: 0x542c38,
    plumeHex: 0xd9736a,
    sunHex: 0xff8a75,
    sunDir: [28, 17, -36],
    windDir: [0.84, -0.54],
    windStrength: 0.58,
    fogHex: 0x260c14,
    fogDensity: 0.0118,
  },
};

const TSUSHIMA_GRASS_VERTEX_SHADER = /* glsl */ `
uniform float uTime;
uniform vec2 uWindDir;
uniform float uWindStrength;
uniform vec4 uBlasts[4];

varying float vHeight;
varying float vWindCrest;
varying float vColorVariation;
varying float vFogDepth;
varying vec3 vWorldPos;
varying vec3 vWorldNormal;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

void main() {
  // Support both explicit uv.y (0..1) and procedural grass geometry without UVs (local y in 0..0.56)
  float hFactor = uv.y > 0.001 ? clamp(uv.y, 0.0, 1.0) : clamp(position.y / 0.56, 0.0, 1.0);
  float bendWeight = pow(hFactor, 1.8);

  #ifdef USE_INSTANCING
    mat4 instMat = instanceMatrix;
  #else
    mat4 instMat = mat4(1.0);
  #endif

  vec4 instanceOriginWorld = modelMatrix * instMat * vec4(0.0, 0.0, 0.0, 1.0);
  vec2 worldXZ = instanceOriginWorld.xz;
  float tuftSeed = hash21(floor(worldXZ * 10.0) * 0.1 + 0.37);

  vec2 windDir = normalize(uWindDir + vec2(0.0001, 0.0));
  vec2 windPerp = vec2(-windDir.y, windDir.x);

  // Dual-octave rolling Tsushima meadow wind waves
  float broadPhase = dot(worldXZ, windDir) * 0.14 - uTime * 2.15 + sin(worldXZ.x * 0.06 - worldXZ.y * 0.05) * 1.35;
  float gustWave = sin(broadPhase) * 0.65 + 0.35;
  float flutterPhase = dot(worldXZ, windPerp) * 0.38 - uTime * 4.4 + tuftSeed * 6.2831853;
  float flutter = sin(flutterPhase) * 0.24;

  float windMag = (gustWave * 0.85 + flutter) * uWindStrength;
  vec2 totalDispXZ = windDir * windMag + windPerp * (flutter * uWindStrength * 0.45);

  // GPU radial blast-wave deflection (dashes, parries, explosions, KOs)
  float blastEnergy = 0.0;
  for (int i = 0; i < 4; i++) {
    vec4 b = uBlasts[i];
    if (b.w > 0.001) {
      vec2 delta = worldXZ - b.xy;
      float dist = length(delta);
      float radius = max(b.z, 0.001);
      if (dist < radius && dist > 0.0001) {
        float falloff = 1.0 - dist / radius;
        float push = falloff * falloff * b.w * 0.85;
        totalDispXZ += (delta / dist) * push;
        blastEnergy += push;
      }
    }
  }

  vec4 worldPosition = modelMatrix * instMat * vec4(position, 1.0);
  worldPosition.xz += totalDispXZ * bendWeight;
  // Subtle natural arc dip so bent grass blades curve instead of stretching vertically
  float dispLen = length(totalDispXZ);
  worldPosition.y -= min(dispLen * 0.28, 0.22) * bendWeight;

  // Approximate bent world normal for backlit translucency & rim sheen
  vec3 baseWorldNormal = normalize(mat3(modelMatrix) * (mat3(instMat) * normal) + vec3(0.0, 0.0001, 0.0));
  vec3 bentNormal = normalize(baseWorldNormal + vec3(totalDispXZ.x * 0.35, 0.25, totalDispXZ.y * 0.35) * bendWeight);

  vec4 mvPosition = viewMatrix * worldPosition;
  gl_Position = projectionMatrix * mvPosition;

  vHeight = hFactor;
  vWindCrest = clamp(gustWave * 0.8 + blastEnergy * 0.45, 0.0, 1.0);
  vColorVariation = tuftSeed;
  vFogDepth = -mvPosition.z;
  vWorldPos = worldPosition.xyz;
  vWorldNormal = bentNormal;
}
`;

const TSUSHIMA_GRASS_FRAGMENT_SHADER = /* glsl */ `
uniform vec3 uBaseColor;
uniform vec3 uTipColor;
uniform vec3 uPlumeColor;
uniform vec3 uSunDir;
uniform vec3 uSunColor;
uniform vec3 uFogColor;
uniform float uFogDensity;

varying float vHeight;
varying float vWindCrest;
varying float vColorVariation;
varying float vFogDepth;
varying vec3 vWorldPos;
varying vec3 vWorldNormal;

void main() {
  // Root -> Reed -> Sunlit Susuki Plume woodblock gradient
  vec3 grassCol = mix(uBaseColor, uTipColor, smoothstep(0.0, 0.62, vHeight));
  grassCol = mix(grassCol, uPlumeColor, smoothstep(0.58, 1.0, vHeight));

  // Subtle organic per-tuft woodblock pigment shift
  float toneShift = 0.88 + vColorVariation * 0.24;
  grassCol *= toneShift;

  vec3 N = normalize(vWorldNormal);
  if (!gl_FrontFacing) {
    N = -N;
  }
  vec3 L = normalize(uSunDir + vec3(0.0001, 0.0001, 0.0));
  vec3 V = normalize(cameraPosition - vWorldPos + vec3(0.0, 0.0001, 0.0));

  // Soft wrap-diffuse illumination + grounded root ambient occlusion
  float ndl = clamp(dot(N, L) * 0.5 + 0.5, 0.0, 1.0);
  float rootAO = mix(0.54, 1.0, smoothstep(0.0, 0.42, vHeight));
  vec3 litColor = grassCol * (0.48 + 0.62 * ndl) * rootAO;

  // Sun-backlit subsurface translucency through thin pampas reeds
  float backLight = pow(clamp(dot(V, -L), 0.0, 1.0), 3.0);
  float translucency = backLight * smoothstep(0.22, 1.0, vHeight) * 0.52;
  litColor += uSunColor * grassCol * translucency;

  // Rolling Tsushima wind-crest sheen shimmering across bent plumes
  float crestSheen = smoothstep(0.32, 0.96, vWindCrest) * smoothstep(0.35, 1.0, vHeight) * 0.34;
  litColor += uSunColor * crestSheen;

  // Smooth exponential-squared distance fog matching Three.js FogExp2
  float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * vFogDepth * vFogDepth);
  litColor = mix(litColor, uFogColor, clamp(fogFactor, 0.0, 1.0));

  gl_FragColor = vec4(litColor, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

export function createTsushimaGrassMaterial(mood: GrassMood = 'day'): THREE.ShaderMaterial {
  const palette = GRASS_MOOD_PALETTES[mood] ?? GRASS_MOOD_PALETTES.day;
  const mat = new THREE.ShaderMaterial({
    name: 'tsushima_grass_shader',
    vertexShader: TSUSHIMA_GRASS_VERTEX_SHADER,
    fragmentShader: TSUSHIMA_GRASS_FRAGMENT_SHADER,
    side: THREE.DoubleSide,
    toneMapped: true,
    uniforms: {
      uTime: { value: 0 },
      uWindDir: { value: new THREE.Vector2(palette.windDir[0], palette.windDir[1]).normalize() },
      uWindStrength: { value: palette.windStrength },
      uBlasts: {
        value: [
          new THREE.Vector4(0, 0, 1, 0),
          new THREE.Vector4(0, 0, 1, 0),
          new THREE.Vector4(0, 0, 1, 0),
          new THREE.Vector4(0, 0, 1, 0),
        ],
      },
      uBaseColor: { value: new THREE.Color(palette.baseHex) },
      uTipColor: { value: new THREE.Color(palette.tipHex) },
      uPlumeColor: { value: new THREE.Color(palette.plumeHex) },
      uSunDir: {
        value: new THREE.Vector3(
          palette.sunDir[0],
          palette.sunDir[1],
          palette.sunDir[2]
        ).normalize(),
      },
      uSunColor: { value: new THREE.Color(palette.sunHex) },
      uFogColor: { value: new THREE.Color(palette.fogHex) },
      uFogDensity: { value: palette.fogDensity },
    },
  });
  mat.userData.grassMood = mood;
  return mat;
}

export function updateTsushimaGrassUniforms(
  mat: THREE.ShaderMaterial,
  params: TsushimaGrassUpdateParams
): void {
  const u = mat.uniforms;
  if (!u || !u.uTime) return;

  u.uTime.value = params.time;

  if (params.mood && mat.userData.grassMood !== params.mood) {
    const palette = GRASS_MOOD_PALETTES[params.mood];
    if (palette) {
      (u.uBaseColor.value as THREE.Color).setHex(palette.baseHex);
      (u.uTipColor.value as THREE.Color).setHex(palette.tipHex);
      (u.uPlumeColor.value as THREE.Color).setHex(palette.plumeHex);
      (u.uSunColor.value as THREE.Color).setHex(palette.sunHex);
      (u.uSunDir.value as THREE.Vector3)
        .set(palette.sunDir[0], palette.sunDir[1], palette.sunDir[2])
        .normalize();
      (u.uWindDir.value as THREE.Vector2)
        .set(palette.windDir[0], palette.windDir[1])
        .normalize();
      u.uWindStrength.value = palette.windStrength;
      (u.uFogColor.value as THREE.Color).setHex(palette.fogHex);
      u.uFogDensity.value = palette.fogDensity;
      mat.userData.grassMood = params.mood;
    }
  }

  if (params.windDir) {
    const windVec = u.uWindDir.value as THREE.Vector2;
    if (params.windDir instanceof THREE.Vector2) {
      windVec.copy(params.windDir);
    } else {
      windVec.set(params.windDir[0], params.windDir[1]);
    }
    if (windVec.lengthSq() > 0.00001) {
      windVec.normalize();
    }
  }

  if (params.windStrength !== undefined) {
    u.uWindStrength.value = params.windStrength;
  }

  if (params.sunDir) {
    const sunVec = u.uSunDir.value as THREE.Vector3;
    if (params.sunDir instanceof THREE.Vector3) {
      sunVec.copy(params.sunDir);
    } else {
      sunVec.set(params.sunDir[0], params.sunDir[1], params.sunDir[2]);
    }
    if (sunVec.lengthSq() > 0.00001) {
      sunVec.normalize();
    }
  }

  if (params.fogColor !== undefined) {
    const fogCol = u.uFogColor.value as THREE.Color;
    if (params.fogColor instanceof THREE.Color) {
      fogCol.copy(params.fogColor);
    } else {
      fogCol.setHex(params.fogColor);
    }
  }

  if (params.fogDensity !== undefined) {
    u.uFogDensity.value = params.fogDensity;
  }

  if (params.blasts !== undefined) {
    const blastUniforms = u.uBlasts.value as THREE.Vector4[];
    for (let i = 0; i < 4; i++) {
      const target = blastUniforms[i];
      const src = params.blasts[i];
      if (!src) {
        target.set(0, 0, 1, 0);
      } else if (src instanceof THREE.Vector4) {
        target.copy(src);
      } else {
        target.set(src.x, src.z, Math.max(0.001, src.radius), Math.max(0, src.strength));
      }
    }
  }
}

/* -------------------------------------------------------------------------- */
/* 2. Guilty Gear / Genshin / Okami Rim-Lit & Shadow-Hatched Toon Enhancement */
/* -------------------------------------------------------------------------- */

export interface OkamiRimHatchOptions {
  rimColor?: number;
  rimStrength?: number;
  hatchStrength?: number;
}

export interface OkamiUniforms {
  uOkamiRimColor: { value: THREE.Color };
  uOkamiRimStrength: { value: number };
  uOkamiHatchStrength: { value: number };
}

const OKAMI_UNIFORM_DECLARATIONS = /* glsl */ `
uniform vec3 uOkamiRimColor;
uniform float uOkamiRimStrength;
uniform float uOkamiHatchStrength;
`;

const OKAMI_LIGHTS_END_CHUNK = /* glsl */ `
#include <lights_fragment_end>
{
  vec3 okamiN = normalize( normal );
  vec3 okamiV = normalize( vViewPosition );
  float okamiFresnel = smoothstep( 0.56, 0.90, 1.0 - abs( dot( okamiN, okamiV ) ) );
  totalEmissiveRadiance += uOkamiRimColor * ( okamiFresnel * uOkamiRimStrength );

  vec3 okamiLit = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
  float okamiLuma = dot( okamiLit, vec3( 0.2126, 0.7152, 0.0722 ) );
  float okamiShadowMask = smoothstep( 0.34, 0.08, okamiLuma );
  if ( okamiShadowMask > 0.001 && uOkamiHatchStrength > 0.001 ) {
    float diagA = smoothstep( 0.55, 0.92, sin( ( gl_FragCoord.x + gl_FragCoord.y ) * 0.78 ) );
    float deepMask = smoothstep( 0.19, 0.04, okamiLuma );
    float diagB = smoothstep( 0.62, 0.94, sin( ( gl_FragCoord.x - gl_FragCoord.y ) * 0.78 ) ) * deepMask;
    float hatchInk = clamp( diagA * 0.72 + diagB * 0.55, 0.0, 1.0 ) * okamiShadowMask;
    float hatchShade = 1.0 - hatchInk * uOkamiHatchStrength * 0.42;
    reflectedLight.directDiffuse *= hatchShade;
    reflectedLight.indirectDiffuse *= hatchShade;
  }
}
`;

export function applyOkamiRimHatchShader(
  mat: THREE.MeshToonMaterial,
  opts: OkamiRimHatchOptions = {}
): void {
  const rimColor = opts.rimColor ?? 0xfff0d4;
  const rimStrength = opts.rimStrength ?? 0.58;
  const hatchStrength = opts.hatchStrength ?? 0.65;

  let okamiUniforms = mat.userData.okamiUniforms as OkamiUniforms | undefined;
  if (!okamiUniforms) {
    okamiUniforms = {
      uOkamiRimColor: { value: new THREE.Color(rimColor) },
      uOkamiRimStrength: { value: rimStrength },
      uOkamiHatchStrength: { value: hatchStrength },
    };
    mat.userData.okamiUniforms = okamiUniforms;
  } else {
    okamiUniforms.uOkamiRimColor.value.setHex(rimColor);
    okamiUniforms.uOkamiRimStrength.value = rimStrength;
    okamiUniforms.uOkamiHatchStrength.value = hatchStrength;
  }

  if (mat.userData.okamiRimHatchApplied) {
    return;
  }
  mat.userData.okamiRimHatchApplied = true;

  const prevOnBeforeCompile = mat.onBeforeCompile;
  mat.onBeforeCompile = (shader, renderer) => {
    if (prevOnBeforeCompile) {
      prevOnBeforeCompile(shader, renderer);
    }
    const uniforms = mat.userData.okamiUniforms as OkamiUniforms;
    shader.uniforms.uOkamiRimColor = uniforms.uOkamiRimColor;
    shader.uniforms.uOkamiRimStrength = uniforms.uOkamiRimStrength;
    shader.uniforms.uOkamiHatchStrength = uniforms.uOkamiHatchStrength;

    if (!shader.fragmentShader.includes('uOkamiRimColor')) {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <common>',
        `#include <common>\n${OKAMI_UNIFORM_DECLARATIONS}`
      );
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <lights_fragment_end>',
        OKAMI_LIGHTS_END_CHUNK
      );
    }
  };

  mat.customProgramCacheKey = () => 'okami-rim-hatch-v1';
  mat.needsUpdate = true;
}

export function updateOkamiRimColor(
  mat: THREE.MeshToonMaterial,
  hexColor: number,
  strength?: number
): void {
  const okamiUniforms = mat.userData.okamiUniforms as OkamiUniforms | undefined;
  if (!okamiUniforms) return;
  okamiUniforms.uOkamiRimColor.value.setHex(hexColor);
  if (strength !== undefined) {
    okamiUniforms.uOkamiRimStrength.value = strength;
  }
}

/* -------------------------------------------------------------------------- */
/* 3. Maxime Heckel / Okami Woodblock Ink-Edge & Washi Paper Post-Processing  */
/* -------------------------------------------------------------------------- */

const WOODBLOCK_INK_POST_VERTEX_SHADER = /* glsl */ `
varying vec2 vUv;

void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const WOODBLOCK_INK_POST_FRAGMENT_SHADER = /* glsl */ `
uniform sampler2D tDiffuse;
uniform vec2 uResolution;
uniform float uTime;
uniform float uEdgeStrength;
uniform float uPaperStrength;
uniform float uVignetteStrength;
uniform float uImpactFlash;
uniform vec3 uWarmTint;

varying vec2 vUv;

float luma(vec3 c) {
  float l = dot(max(c, vec3(0.0)), vec3(0.299, 0.587, 0.114));
  return l / (1.0 + l);
}

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

void main() {
  vec2 safeRes = max(uResolution, vec2(1.0));
  vec2 texel = 1.0 / safeRes;

  vec4 centerSample = texture2D(tDiffuse, vUv);
  vec3 baseCol = centerSample.rgb;

  // Fast 3x3 Luminance Sobel Ink-Contour Accent
  float tl = luma(texture2D(tDiffuse, vUv + vec2(-texel.x,  texel.y)).rgb);
  float tc = luma(texture2D(tDiffuse, vUv + vec2(     0.0,  texel.y)).rgb);
  float tr = luma(texture2D(tDiffuse, vUv + vec2( texel.x,  texel.y)).rgb);
  float ml = luma(texture2D(tDiffuse, vUv + vec2(-texel.x,      0.0)).rgb);
  float mr = luma(texture2D(tDiffuse, vUv + vec2( texel.x,      0.0)).rgb);
  float bl = luma(texture2D(tDiffuse, vUv + vec2(-texel.x, -texel.y)).rgb);
  float bc = luma(texture2D(tDiffuse, vUv + vec2(     0.0, -texel.y)).rgb);
  float br = luma(texture2D(tDiffuse, vUv + vec2( texel.x, -texel.y)).rgb);

  float gx = -tl - 2.0 * ml - bl + tr + 2.0 * mr + br;
  float gy = -tl - 2.0 * tc - tr + bl + 2.0 * bc + br;
  float edgeMag = length(vec2(gx, gy));
  float inkEdge = smoothstep(0.14, 0.46, edgeMag);

  vec3 sumiInk = vec3(0.08, 0.07, 0.075);
  float edgeMix = clamp(inkEdge * uEdgeStrength, 0.0, 0.85);
  vec3 col = mix(baseCol, sumiInk, edgeMix);

  // Subtle warm woodblock print color harmony
  col = mix(col, col * uWarmTint, 0.22);

  // Procedural Washi rice-paper fiber grain (stationary screen-space paper texture)
  vec2 px = vUv * safeRes;
  float fineGrain = hash12(floor(px * 0.75)) - 0.5;
  float hFiber = hash12(vec2(floor(px.y * 0.5), floor(px.x * 0.06))) - 0.5;
  float vFiber = hash12(vec2(floor(px.x * 0.5), floor(px.y * 0.06))) - 0.5;
  float washi = (fineGrain * 0.55 + hFiber * 0.3 + vFiber * 0.15) * uPaperStrength;
  col += vec3(washi * 1.05, washi * 0.98, washi * 0.84);

  // Cinematic atmospheric vignette framing the arena
  vec2 centered = (vUv - 0.5) * vec2(1.15, 1.0);
  float vigDist = dot(centered, centered);
  float vignette = 1.0 - smoothstep(0.18, 0.78, vigDist) * uVignetteStrength;
  col *= vignette;

  // Brief high-contrast Kurosawa gold-ink flash on Perfect Parry / Guard Break / KO
  if (uImpactFlash > 0.001) {
    float flash = clamp(uImpactFlash, 0.0, 1.0);
    float cLuma = luma(col);
    float highContrast = smoothstep(0.28, 0.72, cLuma);
    vec3 kurosawaGold = mix(vec3(0.06, 0.05, 0.05), vec3(1.0, 0.89, 0.58), highContrast);
    kurosawaGold = mix(kurosawaGold, vec3(1.0, 0.96, 0.82), inkEdge * 0.85);
    col = mix(col, kurosawaGold, flash * 0.55);
    col += vec3(0.18, 0.14, 0.06) * flash * (0.4 + 0.6 * sin(uTime * 30.0) * 0.1 + 0.5);
  }

  gl_FragColor = vec4(max(col, vec3(0.0)), centerSample.a);
}
`;

export interface WoodblockInkPostShaderDefinition {
  name: string;
  uniforms: {
    tDiffuse: { value: THREE.Texture | null };
    uResolution: { value: THREE.Vector2 };
    uTime: { value: number };
    uEdgeStrength: { value: number };
    uPaperStrength: { value: number };
    uVignetteStrength: { value: number };
    uImpactFlash: { value: number };
    uWarmTint: { value: THREE.Color };
  };
  vertexShader: string;
  fragmentShader: string;
}

export const WoodblockInkPostShader: WoodblockInkPostShaderDefinition = {
  name: 'WoodblockInkPostShader',
  uniforms: {
    tDiffuse: { value: null },
    uResolution: { value: new THREE.Vector2(1280, 720) },
    uTime: { value: 0 },
    uEdgeStrength: { value: 0.44 },
    uPaperStrength: { value: 0.06 },
    uVignetteStrength: { value: 0.28 },
    uImpactFlash: { value: 0 },
    uWarmTint: { value: new THREE.Color(0xfff4e0) },
  },
  vertexShader: WOODBLOCK_INK_POST_VERTEX_SHADER,
  fragmentShader: WOODBLOCK_INK_POST_FRAGMENT_SHADER,
};
