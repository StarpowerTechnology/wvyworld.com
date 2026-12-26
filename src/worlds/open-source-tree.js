// The cherry blossom planet: tree, dirt, petals, painted night sky, free camera and the wandering eye.
import { AdditiveBlending, BackSide, Box3, BufferGeometry, Camera, CatmullRomCurve3, Color, DepthTexture, DirectionalLight, DoubleSide, DynamicDrawUsage, Euler, Float32BufferAttribute, Fog, Group, HalfFloatType, HemisphereLight, IcosahedronGeometry, InstancedBufferAttribute, InstancedBufferGeometry, InstancedMesh, LinearFilter, Matrix4, Mesh, MeshBasicMaterial, MeshDepthMaterial, MeshPhysicalMaterial, MeshStandardMaterial, NearestFilter, PerspectiveCamera, PlaneGeometry, Quaternion, RGBADepthPacking, RepeatWrapping, SRGBColorSpace, Scene, ShaderChunk, ShaderMaterial, Sphere, SphereGeometry, TextureLoader, Vector2, Vector3, WebGLRenderTarget } from '../../vendor/three.module.min.js';
import { CURVE } from './about-island.js';

// src/common.js
var V3 = (x = 0, y = 0, z = 0) => new Vector3(x, y, z);
var clamp2 = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
var lerp2 = (a, b, t) => a + (b - a) * t;
var smooth = (a, b, x) => {
  const t = clamp2((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
function rng(seed) {
  return () => {
    seed = seed + 1831565813 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
var H = (n) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};
function noise1(x) {
  const i = Math.floor(x), f = x - i, u = f * f * f * (f * (f * 6 - 15) + 10);
  return lerp2(H(i), H(i + 1), u) * 2 - 1;
}
var U = { uTime: { value: 0 }, uGust: { value: 1 }, uCurve: { value: 0 }, uAir: { value: 1 } };

// src/light.js
var dir = (az, el) => {
  az *= Math.PI / 180;
  el *= Math.PI / 180;
  return V3(-Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el));
};
var SUN = dir(53, 32);
var LOGO_DIR = dir(50, 21.5);
var SUN_COL = new Color(1, 0.91, 0.83);
var SUN_I = 7.5;
var SH = { half: 9.5, near: 1, far: 110 };
function installSoftShadows(quality) {
  const chunk = ShaderChunk.shadowmap_pars_fragment, k = (SH.far - SH.near) * 0.011 / (SH.half * 2), nB = quality ? 8 : 5, nF = quality ? 12 : 7;
  const fn = (
    /* glsl */
    `
vec2 vogel(int i, int n, float phi) { float r = sqrt((float(i) + 0.5) / float(n)), a = float(i) * 2.39996323 + phi; return r * vec2(cos(a), sin(a)); }
float pcss(sampler2D map, vec2 size, vec4 c) {
  float phi = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2831853, texel = 1.0 / size.x, search = ${(k * 0.12).toFixed(6)}, blockers = 0.0, sum = 0.0;
  for (int i = 0; i < ${nB}; i++) { float d = unpackRGBAToDepth(texture2D(map, c.xy + vogel(i, ${nB}, phi) * search)); if (d < c.z) { sum += d; blockers += 1.0; } }
  if (blockers < 0.5) return 1.0;
  float radius = clamp((c.z - sum / blockers) * ${k.toFixed(6)}, texel * 1.2, search * 1.6), s = 0.0;
  for (int i = 0; i < ${nF}; i++) s += texture2DCompare(map, c.xy + vogel(i, ${nF}, phi + 1.7) * radius, c.z);
  return s / ${nF}.0;
}
float getShadow( sampler2D shadowMap`
  );
  ShaderChunk.shadowmap_pars_fragment = chunk.replace("float getShadow( sampler2D shadowMap", fn).replace("if ( frustumTest ) {", "if ( frustumTest ) { return pcss(shadowMap, shadowMapSize, shadowCoord); }\n		if ( false ) {");
}
function buildLight(scene, quality) {
  const sun = new DirectionalLight(SUN_COL, SUN_I), T = V3(0, 3.6, 0);
  sun.position.copy(SUN).multiplyScalar(45).add(T);
  sun.target.position.copy(T);
  sun.castShadow = true;
  sun.name = "sun";
  const s = quality ? 3072 : 2048;
  sun.shadow.mapSize.set(s, s);
  Object.assign(sun.shadow.camera, { left: -SH.half, right: SH.half, top: SH.half, bottom: -SH.half, near: SH.near, far: SH.far });
  sun.shadow.bias = -3e-4;
  sun.shadow.normalBias = 0.018;
  scene.add(sun, sun.target);
}
var NOISE = (
  /* glsl */
  `
float h3(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float n3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
float fbm(vec3 p) { float a = .5, s = 0.; for (int i = 0; i < 5; i++) { s += a * n3(p); p = p * 2.03 + 7.1; a *= .5; } return s; }
float cell(vec2 p) { vec2 i = floor(p), f = fract(p); float d = 1.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y); vec2 o = vec2(h3(vec3(i + g, 1.)), h3(vec3(i + g, 5.))); d = min(d, length(g + o - f)); } return d; }
`
);
var WIND = (
  /* glsl */
  `
uniform float uTime;
vec3 windAt(vec3 p) {
float w = pow(max(p.y - 1.0, 0.0) / 6.0, 1.4) * 0.10 + max(length(p.xz) - 1.2, 0.0) * 0.014 * step(1.0, p.y);
float g = 0.65 + 0.35 * sin(uTime * 0.31 + p.x * 0.12), a = uTime * 0.95 + p.x * 0.35 + p.z * 0.22, b = uTime * 2.3 + p.x * 1.1 - p.z * 0.8;
return vec3(sin(a) + 0.35 * sin(b) + 0.5, 0.35 * sin(a * 1.3 + 1.0) + 0.2 * sin(b * 1.2), 0.6 * cos(a * 0.8) + 0.3 * cos(b)) * w * g;
}`
);
// every vertex goes through curve(), so the same dirt is a flat field up close and a ball from space
function bendToPlanet(vs, depth) {
  return vs.replace("#include <project_vertex>", `vec4 mvPosition = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
    mvPosition = instanceMatrix * mvPosition;
  #endif
  vec3 wf = mvPosition.xyz; wf.y *= mix(1.0, 0.3, smoothstep(10.0, 24.0, length(wf.xz)) * min(1.0, uCurve * 20.0)); vec3 wc = curve(wf);
  ${depth ? "" : "vNormal = normalize((viewMatrix * vec4(curveN((vec4(vNormal, 0.0) * viewMatrix).xyz, wf), 0.0)).xyz);"}
  mvPosition = viewMatrix * vec4(wc, 1.0); gl_Position = projectionMatrix * mvPosition;`)
    .replace("#include <worldpos_vertex>", "vec4 worldPosition = vec4(wc, 1.0);");
}
function dress(mat2, { pars = "", normalV = "", vert = "", color = "", height = "", bump = 1, trans = 0, bounce = "vB", depth = false, sky = false } = {}) {
  const key = "cherry" + (dress.n = (dress.n || 0) + 1);
  mat2.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = U.uTime; sh.uniforms.uCurve = U.uCurve;
    const A = CURVE + "attribute vec3 aBounce;\nvarying vec3 vB, vP, vN0; varying float vV;\n" + WIND + "\n" + pars + "\n";
    sh.vertexShader = A + sh.vertexShader.replace("#include <beginnormal_vertex>", "#include <beginnormal_vertex>\n" + normalV + "\nvN0 = objectNormal;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvB = aBounce; vV = 0.0; vP = transformed;\n" + vert);
    if (!sky) sh.vertexShader = bendToPlanet(sh.vertexShader, depth);
    if (depth) {
      sh.vertexShader = sh.vertexShader.replace("#include <skinbase_vertex>", "#include <beginnormal_vertex>\n" + normalV);
      return;
    }
    let f = "varying vec3 vB, vP, vN0; varying float vV; uniform float uTime, uCurve;\n" + NOISE + (height ? `float relief(vec3 p) { ${height} }
` : "") + sh.fragmentShader;
    f = f.replace("#include <color_fragment>", "#include <color_fragment>\n" + color);
    if (height) f = f.replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
    { float hh = relief(vP); vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition), r1 = cross(py, normal), r2 = cross(normal, px); float det = dot(px, r1);
      vec3 gr = sign(det) * (dFdx(hh) * r1 + dFdy(hh) * r2) * ${bump.toFixed(3)} * exp(-length(vViewPosition) * 0.028); normal = normalize(abs(det) * normal - gr); }`);
    f = f.replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
totalEmissiveRadiance += diffuseColor.rgb * (${bounce});`);
    if (trans) f = f.replace("#include <lights_physical_pars_fragment>", ShaderChunk.lights_physical_pars_fragment.replace(
      "reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );",
      `$&
	float thru = saturate(-dot(geometryNormal, directLight.direction)); reflectedLight.directDiffuse += (thru * 0.85 + 0.15) * ${trans.toFixed(2)} * directLight.color * BRDF_Lambert(material.diffuseColor * material.diffuseColor * vec3(1.10, 1.10, 1.22));`
    ));
    sh.fragmentShader = f;
  };
  mat2.customProgramCacheKey = () => key;
  return mat2;
}
var N = 16;
var SZ = 16;
var C = SZ / N;
function createBounce(sites, groundY2, dirt, petal) {
  const den = new Float32Array(N * N * N), ix = (x, y, z) => {
    const i = Math.floor((x + 8) / C), j = Math.floor(y / C), k = Math.floor((z + 8) / C);
    return i < 0 || j < 0 || k < 0 || i >= N || j >= N || k >= N ? -1 : (j * N + k) * N + i;
  };
  let top = 0;
  for (const s of sites) {
    const i = ix(s.x, s.y, s.z);
    if (i >= 0) top = Math.max(top, ++den[i]);
  }
  const mean = sites.length / den.filter((d) => d > 0).length;
  const seesSun = (x, y, z) => {
    let s = 0;
    for (let t = 0.5; t < 24; t += 0.5) {
      const i = ix(x + SUN.x * t, y + SUN.y * t, z + SUN.z * t);
      if (i >= 0) s += den[i];
    }
    return Math.exp(-s / mean * 0.42);
  };
  const L = [];
  const e = SUN_I / Math.PI, step = 1.7;
  for (let a = -9; a <= 9; a++) for (let b = -9; b <= 9; b++) {
    const x = a * step, z = b * step, y = groundY2(x, z), v = seesSun(x, y + 0.05, z) * SUN.y * e * step * step;
    if (v > 0.01) L.push([x, y, z, 1, dirt.r * SUN_COL.r * v, dirt.g * SUN_COL.g * v, dirt.b * SUN_COL.b * v]);
  }
  for (let j = 0; j < N; j++) for (let k = 0; k < N; k++) for (let i = 0; i < N; i++) {
    const d = den[(j * N + k) * N + i];
    if (d < mean * 0.4) continue;
    const x = (i + 0.5) * C - 8, y = (j + 0.5) * C, z = (k + 0.5) * C - 8, v = seesSun(x, y, z) * e * 0.34 * Math.min(1, d / mean);
    if (v > 0.02) L.push([x, y, z, 0, petal.r * SUN_COL.r * v, petal.g * SUN_COL.g * v, petal.b * SUN_COL.b * v]);
  }
  const o = [0, 0, 0];
  return {
    lamps: L.length,
    seesSun,
    /** light arriving at a point facing n; n = null: from all round */
    at(x, y, z, nx, ny, nz, gain = 1) {
      let r = 0, g = 0, b = 0;
      const flat = nx === null;
      for (const l of L) {
        const dx = l[0] - x, dy = l[1] - y, dz = l[2] - z, d2 = dx * dx + dy * dy + dz * dz + 0.02, d = Math.sqrt(d2);
        let c = flat ? 0.36 : (dx * nx + dy * ny + dz * nz) / d;
        if (c <= 0) continue;
        if (l[3]) {
          c *= Math.max(0, -dy / d);
          if (c <= 0) continue;
        } else c *= 0.5;
        c /= d2 + 0.8;
        r += l[4] * c;
        g += l[5] * c;
        b += l[6] * c;
      }
      const q = gain / Math.PI * 2;
      o[0] = r * q;
      o[1] = g * q;
      o[2] = b * q;
      return o;
    }
  };
}

// src/logo.js
var LOGO = new URL("../../img/star.png", import.meta.url).href;

// src/sky.js
var STAR_DIR = LOGO_DIR;
var v3 = (v) => `vec3(${v.x.toFixed(4)}, ${v.y.toFixed(4)}, ${v.z.toFixed(4)})`;
var SKY_GLSL = (
  /* glsl */
  `
vec3 skyRamp(float h, vec3 a, vec3 b, vec3 c, vec3 d, vec3 e) {
vec3 k = mix(a, b, smoothstep(0.0, 0.10, h));
k = mix(k, c, smoothstep(0.08, 0.25, h));
k = mix(k, d, smoothstep(0.22, 0.46, h));
return mix(k, e, smoothstep(0.40, 0.72, h));
}
vec3 skySRGB(vec3 d) { // purple at the horizon, black overhead
float h = max(d.y, 0.0);
float toSun = dot(normalize(d.xz + 1e-5), normalize(${v3(STAR_DIR)}.xz));
vec3 c = skyRamp(h, vec3(0.62, 0.20, 0.86), vec3(0.49, 0.14, 0.77), vec3(0.31, 0.085, 0.56), vec3(0.075, 0.02, 0.155), vec3(0.008, 0.004, 0.014));
return c * (0.80 + 0.30 * smoothstep(-0.6, 1.0, toSun));
}
vec3 skyLin(vec3 d) { return pow(clamp(skySRGB(d), 0.0, 1.0), vec3(2.2)); }
`
);
var EL0 = -5;
var EL1 = 90;
var BRUSH = { len: 13, wid: 2.5 };
var POOL = 420;
var STROKE_T = 1.1;
var RATE = 300;
function createPainter(renderer, quality) {
  const big = quality > 0 && renderer.capabilities.maxTextureSize >= 8192;
  const W = big ? 8192 : 4096, H2 = big ? 2048 : 1024;
  const rt = new WebGLRenderTarget(W, H2, { depthBuffer: false, minFilter: LinearFilter, magFilter: LinearFilter, wrapS: RepeatWrapping });
  const r = rng(4242);
  const starAz = Math.atan2(STAR_DIR.z, STAR_DIR.x) / Math.PI * 180 + 180, starEl = Math.asin(STAR_DIR.y) / Math.PI * 180;
  const uSkyT = { value: 0 };
  const m = new ShaderMaterial({
    transparent: true,
    depthTest: false,
    depthWrite: false,
    uniforms: { uSkyT },
    vertexShader: (
      /* glsl */
      `
    attribute vec4 aA, aB; varying vec2 vQ; varying vec3 vC; varying float vS; varying vec2 vR; uniform float uSkyT;
    ${SKY_GLSL}
    vec3 dirOf(float az, float el) { float A = radians(az - 180.0), E = radians(el); return vec3(cos(A) * cos(E), sin(E), sin(A) * cos(E)); }
    void whorl(vec2 p, vec2 c, float R, inout vec2 f) {
      vec2 d = p - c; d.x = mod(d.x + 180.0, 360.0) - 180.0; d.x *= cos(radians(p.y));
      f = mix(f, normalize(vec2(-d.y, d.x) + 1e-4), exp(-dot(d, d) / (R * R)));
    }
    void main() {
      // aA: azimuth, elevation, how much was painted last frame, how much now. aB: seed, tone, wrap offset
      float el = aA.y, a0 = aA.x;
      float t = (sin(radians(a0 * 3.0) + el * 0.09) * 0.55 + sin(radians(a0 * 5.0) - el * 0.06 + 1.7) * 0.3) * (0.10 + 0.75 * smoothstep(4.0, 40.0, el));
      vec2 f = vec2(cos(t), sin(t));
      whorl(vec2(a0, el), vec2(${starAz.toFixed(2)}, ${starEl.toFixed(2)}), 24.0, f);
      whorl(vec2(a0, el), vec2(${(starAz - 58).toFixed(2)}, 34.0), 13.0, f);
      whorl(vec2(a0, el), vec2(${(starAz + 58).toFixed(2)}, 34.0), 13.0, f);
      whorl(vec2(a0, el), vec2(${(starAz + 130).toFixed(2)}, 30.0), 13.0, f);
      whorl(vec2(a0, el), vec2(${(starAz + 205).toFixed(2)}, 32.0), 13.0, f);
      f = length(f) > 0.05 ? normalize(f) : vec2(1.0, 0.0); // where two whorls cancel, a stroke must still be a whole stroke
      vec2 q = position.xy; vQ = q; vS = aB.x; vR = aA.zw;
      vec2 p = f * q.x * ${(BRUSH.len / 2).toFixed(2)} + vec2(-f.y, f.x) * (q.y * ${(BRUSH.wid / 2).toFixed(2)} + (q.x * q.x - 0.4) * ${(BRUSH.wid * 0.3).toFixed(2)} * aB.y);
      p.x /= max(cos(radians(el)), 0.12);
      vec3 d = dirOf(a0 + p.x * 0.5, max(el + p.y * 0.5, 0.0)), c = skySRGB(d);
      // soft cloud bands drift, so each new coat is a little different from the last
      float cl = sin(radians(a0 * 2.0) + uSkyT * 0.05 + sin(el * 0.2) * 1.2 + el * 0.2) * sin(radians(a0 * 2.0) - uSkyT * 0.03 - el * 0.2 + 0.8);
      c *= 1.0 + cl * 0.20 * smoothstep(1.0, 9.0, el);
      c += vec3(0.10, 0.025, 0.12) * smoothstep(-0.3, 1.0, cl) * (1.0 - smoothstep(14.0, 42.0, el));
      c *= 1.0 + aB.y * 0.17;
      vec3 sd = ${v3(STAR_DIR)}; float s = acos(clamp(dot(d, sd), -1.0, 1.0));
      c += vec3(0.44, 0.16, 0.30) * exp(-s * s * 22.0) * (0.6 + 0.4 * sin(s * 40.0 - uSkyT * 0.25));
      vC = c;
      gl_Position = vec4((a0 + aB.z + p.x) / 180.0 - 1.0, (el + p.y - ${EL0.toFixed(1)}) / ${(EL1 - EL0).toFixed(1)} * 2.0 - 1.0, 0.0, 1.0);
    }`
    ),
    fragmentShader: (
      /* glsl */
      `
    varying vec2 vQ; varying vec3 vC; varying float vS; varying vec2 vR;
    float h1(float n) { return fract(sin(n * 127.1 + 311.7) * 43758.5453); }
    float n1(float x) { float i = floor(x), f = fract(x); return mix(h1(i), h1(i + 1.0), f * f * (3.0 - 2.0 * f)); }
    float n2(vec2 p) { return mix(n1(p.x + floor(p.y) * 57.0), n1(p.x + (floor(p.y) + 1.0) * 57.0), smoothstep(0.0, 1.0, fract(p.y))); }
    void main() {
      float s = vS * 97.0, y = vQ.y, x = vQ.x;
      // only the part the bristles crossed since the last frame; the front edge is ragged
      float k = x * 0.5 + 0.5 + (n1(y * 6.0 + s) - 0.5) * 0.10;
      if (k <= vR.x || k > vR.y) discard;
      float hair = n2(vec2(x * 2.2 + s, y * 8.0 + s * 3.0)), fine = n2(vec2(x * 4.0 + s * 2.0, y * 18.0 + s));
      float edge = 1.0 - smoothstep(0.76, 1.0, abs(y) + (hair - 0.5) * 0.3);
      float tip = 1.0 - smoothstep(0.70 + 0.28 * hair, 0.80 + 0.28 * hair, abs(x));
      float a = edge * tip * smoothstep(0.10, 0.38, fine + (1.0 - max(x, 0.0)) * 0.42) * 0.97;
      if (a < 0.01) discard;
      vec3 c = vC * (0.76 + 0.48 * hair) + (fine - 0.5) * 0.08 + 0.08 * smoothstep(0.45, 0.85, y) - 0.07 * smoothstep(0.4, 0.9, -y);
      gl_FragColor = vec4(clamp(max(c, vC * 0.72), 0.0, 1.0), a); // bristle shadows stay a colour, never black
    }`
    )
  });
  const batch = (n3) => {
    const g = new InstancedBufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    const A = new InstancedBufferAttribute(new Float32Array(n3 * 4), 4), B = new InstancedBufferAttribute(new Float32Array(n3 * 4), 4);
    A.setUsage(DynamicDrawUsage);
    B.setUsage(DynamicDrawUsage);
    g.setAttribute("aA", A);
    g.setAttribute("aB", B);
    g.instanceCount = 0;
    const mesh = new Mesh(g, m);
    mesh.frustumCulled = false;
    const sc = new Scene();
    sc.add(mesh);
    return {
      g,
      A,
      B,
      sc,
      n: 0,
      put(k, p0, p1) {
        for (const w of [0, k.az < 60 ? 360 : k.az > 300 ? -360 : null]) if (w !== null && this.n < n3) {
          A.setXYZW(this.n, k.az, k.el, p0, p1);
          B.setXYZW(this.n, k.seed, k.tone, w, 0);
          this.n++;
        }
      },
      flush() {
        g.instanceCount = this.n;
        A.needsUpdate = B.needsUpdate = true;
        if (this.n) draw(sc);
        this.n = 0;
      }
    };
  };
  const cam = new Camera();
  const draw = (sc) => {
    const ac = renderer.autoClear;
    renderer.autoClear = false;
    renderer.setRenderTarget(rt);
    renderer.render(sc, cam);
    renderer.setRenderTarget(null);
    renderer.autoClear = ac;
  };
  let n = 0;
  const fresh = () => {
    n++;
    const v = n * 0.754877666 % 1, el = EL0 + (EL1 - EL0) * (0.62 * v + 0.38 * (1 - Math.sqrt(1 - v)));
    return { az: r() * 360, el, seed: r(), tone: r() * 2 - 1, p: 0 };
  };
  const coat = batch(24e3);
  for (let i = 0; i < 11e3; i++) coat.put(fresh(), -1, 2);
  const under = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
    fragmentShader: `varying vec2 vUv; ${SKY_GLSL}
    void main() { float A = radians(vUv.x * 360.0 - 180.0), E = radians(max(vUv.y * ${(EL1 - EL0).toFixed(1)} + ${EL0.toFixed(1)}, 0.0)); vec3 d = vec3(cos(A) * cos(E), sin(E), sin(A) * cos(E)); float s = acos(clamp(dot(d, ${v3(STAR_DIR)}), -1.0, 1.0));
      gl_FragColor = vec4(clamp(skySRGB(d) + vec3(0.44, 0.16, 0.30) * exp(-s * s * 22.0), 0.0, 1.0), 1.0); }`
  }));
  under.frustumCulled = false;
  const us = new Scene();
  us.add(under);
  draw(us);
  under.geometry.dispose();
  under.material.dispose();
  coat.flush();
  coat.g.dispose();
  const live = Array.from({ length: Math.min(POOL, Math.round(RATE * STROKE_T)) }, (_, i, a) => {
    const s = fresh();
    s.p = i / (RATE * STROKE_T);
    return s;
  });
  const wet = batch(POOL * 2);
  let last = 0;
  return {
    texture: rt.texture,
    paint(T) {
      const dt = clamp2(T - last, 0, 0.1);
      last = T;
      uSkyT.value = T;
      if (!dt) return;
      for (let i = 0; i < live.length; i++) {
        const s = live[i], p0 = s.p;
        s.p += dt / STROKE_T;
        const ease2 = (x) => x * x * (3 - 2 * x) * 1.2 - 0.1;
        wet.put(s, p0 <= 0 ? -1 : ease2(Math.min(p0, 1)), s.p >= 1 ? 2 : ease2(s.p));
        if (s.p >= 1) live[i] = fresh();
      }
      wet.flush();
    }
  };
}
function buildSky(renderer, scene, quality) {
  const painter = createPainter(renderer, quality), tex = painter.texture;
  const dome = new Mesh(new SphereGeometry(400, 64, 40), new ShaderMaterial({
    side: BackSide,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    fog: false,
    uniforms: { tSky: { value: tex }, uTime: U.uTime, uAir: U.uAir },
    vertexShader: "varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: (
      /* glsl */
      `
    varying vec3 vD; uniform sampler2D tSky; uniform float uTime, uAir;
    void main() {
      vec3 d = normalize(vD);
      float az = atan(d.z, d.x), el = degrees(asin(clamp(d.y, -1.0, 1.0)));
      vec2 uv = vec2(az / 6.2831853 + 0.5, (el - ${EL0.toFixed(1)}) / ${(EL1 - EL0).toFixed(1)});
      vec3 c = textureLod(tSky, vec2(uv.x, clamp(uv.y, 0.002, 0.998)), 0.0).rgb;
        if (el < -2.0) c = mix(c, textureLod(tSky, vec2(uv.x, clamp((3.0 - el) / 95.0, 0.002, 0.998)), 0.0).rgb, smoothstep(-2.0, -9.0, el));
      gl_FragColor = vec4(pow(c, vec3(2.2)) * 1.12, uAir);
    }`
    )
  }));
  dome.frustumCulled = false;
  dome.userData.background = true;
  dome.renderOrder = -10;
  const far = new Group();
  far.add(dome);
  const tl = new TextureLoader().load(LOGO);
  tl.colorSpace = SRGBColorSpace;
  tl.anisotropy = 8;
  const VS2 = "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }";
  const sun = new Group();
  sun.name = "sun";
  const glow = new Mesh(new PlaneGeometry(4.2, 4.2), new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: { uTime: U.uTime, uAir: U.uAir },
    vertexShader: VS2,
    fragmentShader: "varying vec2 vUv; uniform float uTime, uAir; void main() { vec2 p = vUv * 2.0 - 1.0; float r = length(p); float g = pow(max(0.0, 1.0 - r), 2.4); gl_FragColor = vec4(vec3(1.0, 0.50, 0.66) * g * (0.95 + 0.07 * sin(uTime * 1.1)) * uAir, 1.0); }"
  }));
  const face = new Mesh(new PlaneGeometry(1.97, 2), new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { t: { value: tl }, uAir: U.uAir },
    vertexShader: VS2,
    fragmentShader: "varying vec2 vUv; uniform sampler2D t; uniform float uAir; void main() { vec4 c = texture2D(t, vUv); if (c.a < 0.004) discard; float l = dot(c.rgb, vec3(0.333)); gl_FragColor = vec4(c.rgb * mix(1.0, 1.9, l), smoothstep(0.0, 0.9, c.a) * uAir); }"
  }));
  glow.renderOrder = -9;
  face.renderOrder = -8;
  sun.add(glow, face);
  sun.position.copy(STAR_DIR).multiplyScalar(150);
  sun.scale.setScalar(17);
  far.add(sun);
  const wool = dress(new MeshStandardMaterial({ color: 16777215, roughness: 1, fog: false, transparent: true }), {
    sky: true,
    pars: "\nvarying vec2 vW; attribute vec2 uv2w; attribute float aSeed;\n",
    bump: 38,
    trans: 0.22,
    vert: "vW = uv2w; { vec3 ip = instanceMatrix[3].xyz; transformed *= 1.0 + 0.05 * sin(uTime * 0.5 + aSeed * 40.0) + 0.05 * sin(position.x * 4.0 + uTime * 0.4 + aSeed * 9.0) * sin(position.y * 5.0 + aSeed * 7.0); }",
    height: "vec2 q = vW * vec2(22.0, 15.0); q.y += abs(fract(q.x) - 0.5) * 1.1; vec2 f = fract(q) - 0.5; float cord = 1.0 - smoothstep(0.0, 0.5, abs(f.y)); float gap = smoothstep(0.0, 0.18, 0.5 - abs(f.x)) * smoothstep(0.0, 0.10, abs(f.x)); float far = smoothstep(0.30, 0.06, fwidth(vW.y) * 15.0); return far * (0.05 * sqrt(cord) * (0.35 + 0.65 * gap) + 0.003 * sin((q.x * 3.0 + q.y) * 12.0));",
    color: "vec2 q = vW * vec2(22.0, 15.0); q.y += abs(fract(q.x) - 0.5) * 1.1; float cord = 1.0 - smoothstep(0.1, 0.5, abs(fract(q.y) - 0.5)); diffuseColor.rgb = vec3(0.80, 0.62, 0.92) * mix(0.72, 0.45 + 0.55 * cord, smoothstep(0.35, 0.08, fwidth(vW.y) * 15.0));",
    bounce: "vec3(0.17, 0.05, 0.27) * (0.80 - 0.45 * normalize(vN0).y)"
  });
  {
    const o = wool.onBeforeCompile;
    wool.onBeforeCompile = (sh) => {
      o(sh);
      sh.fragmentShader = "varying vec2 vW;\n" + sh.fragmentShader.replace("exp(-length(vViewPosition) * 0.028)", "1.0");
    };
  }
  const r = rng(12), sg = new SphereGeometry(1, 40, 28);
  sg.setAttribute("uv2w", sg.attributes.uv);
  const puffs = [], az0 = Math.atan2(STAR_DIR.z, STAR_DIR.x);
  for (const [da, el, size, n] of [[-0.46, 9, 8.5, 9], [0.34, 9, 7, 9], [1.12, 14, 9, 11], [1.75, 9, 7, 8], [2.5, 11, 9, 10], [3.6, 15, 8, 9], [4.7, 10, 8, 9]]) for (let i = 0; i < n; i++) {
    const t = i / (n - 1) * 2 - 1, a = az0 + da + t * size * 0.021, e = el * Math.PI / 180, h = Math.sqrt(Math.max(0, 1 - t * t * 0.92)), D = 142 + r() * 9;
    puffs.push([Math.cos(a) * Math.cos(e) * D, Math.sin(e) * D + (r() * 0.9 - 0.15) * h * size * 0.85, Math.sin(a) * Math.cos(e) * D, size * (0.34 + 0.62 * h * (0.65 + r() * 0.35))]);
  }
  const cl = new InstancedMesh(sg, wool, puffs.length), M = new Matrix4(), Q = new Quaternion(), E = new Euler();
  puffs.forEach(([x, y, z, s], i) => cl.setMatrixAt(i, M.compose(V3(x, y, z), Q.setFromEuler(E.set(r() * 0.5, r() * 6, r() * 0.5)), V3(s, s * 0.86, s))));
  sg.setAttribute("aSeed", new InstancedBufferAttribute(new Float32Array(puffs.map(() => r())), 1));
  sg.setAttribute("aBounce", new Float32BufferAttribute(new Float32Array(sg.attributes.position.count * 3), 3));
  cl.frustumCulled = false;
  far.add(cl);
  far.traverse((o) => {
    o.userData.background = true;
  });
  scene.add(far);
  return {
    sun,
    wool,
    ready: new Promise((ok) => {
      const im = new Image();
      im.onload = () => setTimeout(ok, 60);
      im.src = LOGO;
    }),
    follow(cam) {
      far.position.copy(cam.position);
      sun.lookAt(cam.position);
      sun.rotateZ(Math.sin(uT * 0.4) * 0.07);
      far.updateMatrixWorld(true);
    },
    update(T) {
      uT = T;
      painter.paint(T);
      sun.scale.setScalar(17 * (1 + 0.012 * Math.sin(T * 0.9)));
    }
  };
}
var uT = 0;

// src/ground.js
var h2 = (x, y) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
var n2 = (x, y) => {
  const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g);
  return (h2(i, j) * (1 - u) + h2(i + 1, j) * u) * (1 - v) + (h2(i, j + 1) * (1 - u) + h2(i + 1, j + 1) * u) * v;
};
function groundY(x, z) {
  const R = Math.hypot(x, z);
  return 0.42 * Math.exp(-R * R / 7) + (n2(x * 0.16 + 9, z * 0.16) - 0.5) * 0.75 * clamp2(R / 9) + (n2(x * 0.55, z * 0.55 + 4) - 0.5) * 0.2 + (n2(x * 2.1, z * 2.1) - 0.5) * 0.055 + Math.pow(clamp2((R - 22) / 90), 1.5) * (n2(x * 0.035 + 3, z * 0.035) - 0.25) * 9;
}
var DIRT = new Color(0.2, 0.115, 0.085);
function buildGround(scene, bounce, quality) {
  const n = quality ? 300 : 190, P = [], B = [], I = [], warp = (u) => Math.sign(u) * (Math.abs(u) * 15 + Math.pow(Math.abs(u), 5) * 165);
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
    const x = warp(i / n * 2 - 1), z = warp(j / n * 2 - 1), y = groundY(x, z);
    P.push(x, y, z);
    if (Math.hypot(x, z) < 26) {
      const b = bounce.at(x, y + 0.05, z, 0, 1, 0, 1.25);
      B.push(b[0], b[1], b[2]);
    } else B.push(0, 0, 0);
    if (i < n && j < n) {
      const v = j * (n + 1) + i;
      I.push(v, v + n + 1, v + 1, v + 1, v + n + 1, v + n + 2);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(P, 3));
  g.setAttribute("aBounce", new Float32BufferAttribute(B, 3));
  g.setIndex(I);
  g.computeVertexNormals();
  const m = dress(new MeshStandardMaterial({ color: 16777215, roughness: 0.94 }), {
    bump: 1.7,
    height: (
      /* glsl */
      `float c = cell(p.xz * 5.5 + n3(p * 3.0)), c2 = cell(p.xz * 17.0 + 4.0), f = fbm(vec3(p.xz * 2.2, 1.0));
    float crumbs = smoothstep(0.42, 0.05, c2) * smoothstep(0.45, 0.65, n3(p * 1.7 + 8.0));
    return 0.085 * f + 0.030 * smoothstep(0.55, 0.1, c) * smoothstep(0.4, 0.7, n3(p * 0.9)) + 0.013 * crumbs + 0.016 * fbm(vec3(p.xz * 14.0, 3.0)) + 0.003 * n3(p * 120.0);`
    ),
    color: (
      /* glsl */
      `{ float f = fbm(vec3(vP.xz * 0.7, 2.0)), g = fbm(vec3(vP.xz * 9.0, 5.0)); vec3 c = mix(vec3(0.060, 0.025, 0.014), vec3(0.23, 0.108, 0.058), smoothstep(0.28, 0.70, f * 0.5 + g * 0.5));
    c = mix(c, vec3(0.33, 0.19, 0.115), 0.4 * smoothstep(0.60, 0.8, n3(vP * 38.0))); c *= 0.72 + 0.5 * g;
    float drift = smoothstep(0.42, 0.62, fbm(vec3(vP.xz * 0.16, 7.0)) + 0.25 * (fbm(vec3(vP.xz * 1.3, 4.0)) - 0.5)) * smoothstep(11.0, 26.0, length(vP.xz)) * min(1.0, uCurve * 24.0); // from space: fallen petals lie in drifts all round the planet
    c = mix(c, mix(vec3(0.62, 0.10, 0.30), vec3(1.0, 0.42, 0.66), n3(vP * 2.7)) * (0.75 + 0.5 * g), drift); diffuseColor.rgb = c; }`
    ),
    bounce: "vB * (0.55 + 0.9 * fbm(vec3(vP.xz * 7.0, 3.0)))"
  });
  const mesh = new Mesh(g, m);
  mesh.receiveShadow = true;
  mesh.userData.background = true;
  mesh.name = "dirt";
  scene.add(mesh);
  const r = rng(31), M = new Matrix4(), q = new Quaternion(), e = new Euler(), s = V3();
  const lump = (seed, rough) => {
    const o = new IcosahedronGeometry(1, 3), p = o.attributes.position, v = V3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).normalize();
      const k = 1 + rough * (n2(v.x * 1.7 + seed, v.y * 1.7 + v.z * 2.3) - 0.5) + rough * 0.5 * (n2(v.x * 4 + v.z * 3, v.y * 4 + seed) - 0.5);
      p.setXYZ(i, v.x * k, v.y * k * 0.72, v.z * k);
    }
    o.deleteAttribute("uv");
    const w = o.toNonIndexed ? o : o;
    w.computeVertexNormals();
    return w;
  };
  const scatter = (geo, mat2, count, lo, hi, pw, spread) => {
    const im = new InstancedMesh(geo, mat2, count), bo = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const a = r() * 6.283, R = 1 + Math.pow(r(), 0.65) * spread, x = Math.cos(a) * R, z = Math.sin(a) * R, k = lo + Math.pow(r(), pw) * (hi - lo), y = groundY(x, z);
      im.setMatrixAt(i, M.compose(V3(x, y + k * 0.18, z), q.setFromEuler(e.set(r() * 0.8, r() * 6.28, r() * 0.8)), s.set(k * (0.8 + r() * 0.5), k * (0.7 + r() * 0.4), k)));
      const b = bounce.at(x, y + k, z, 0, 1, 0, 1.1);
      bo.set([b[0], b[1], b[2]], i * 3);
    }
    geo.setAttribute("aBounce", new InstancedBufferAttribute(bo, 3));
    im.castShadow = im.receiveShadow = true;
    im.frustumCulled = false;
    im.userData.background = true;
    scene.add(im);
  };
  const soil = dress(new MeshStandardMaterial({ color: 16777215, roughness: 0.96 }), { bump: 0.5, height: "return 0.25 * fbm(p * 3.0) + 0.08 * n3(p * 14.0);", color: "diffuseColor.rgb = mix(vec3(0.055, 0.024, 0.013), vec3(0.20, 0.095, 0.05), fbm(vP * 2.4 + 2.0));" });
  const granite = dress(new MeshPhysicalMaterial({ color: 16777215, roughness: 0.55, clearcoat: 0.15, clearcoatRoughness: 0.5 }), { bump: 0.35, height: "return 0.22 * fbm(p * 2.6) + 0.05 * n3(p * 20.0);", color: "float gs = n3(vP * 26.0); diffuseColor.rgb = mix(vec3(0.10, 0.085, 0.09), vec3(0.23, 0.195, 0.195), fbm(vP * 3.0)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.035), smoothstep(0.68, 0.74, gs)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.40, 0.30, 0.29), smoothstep(0.30, 0.22, gs));" });
  scatter(lump(1, 0.9), soil, quality ? 900 : 380, 0.018, 0.085, 2.2, 12);
  scatter(lump(5, 0.7), granite, quality ? 170 : 80, 0.03, 0.2, 3.2, 12);
}

// src/tree.js
var Y = V3(0, 1, 0);
function growTree(quality) {
  const r = rng(77), wood = [], sites = [];
  const branch = (p0, dir2, rad, len, depth, end = 0.45) => {
    const n = depth === 0 ? 14 : Math.max(5, Math.round(len * 3.2)), pts = [p0.clone()], rs = [rad], d = dir2.clone().normalize(), p = p0.clone(), sd = r() * 99, h = len / n;
    for (let i = 1; i <= n; i++) {
      const t = i / n, w = depth === 0 ? 0.3 : 0.34;
      d.x += noise1(sd + i * 0.55) * w;
      d.z += noise1(sd + 40 + i * 0.55) * w;
      d.y += noise1(sd + 80 + i * 0.5) * w * 0.7;
      if (depth === 1) d.y += (0.55 - t) * 0.16;
      if (depth >= 3) d.y -= 0.075;
      if (p.y > 6.6) d.y -= 0.12;
      if (p.y < 2.5 && depth > 1) d.y += 0.2;
      d.normalize();
      p.addScaledVector(d, h);
      pts.push(p.clone());
      rs.push(rad * lerp2(1, end, Math.pow(t, 0.85)));
    }
    wood.push({ pts, rs, depth });
    if (depth >= 2) for (let i = depth === 2 ? Math.ceil(n * 0.45) : 1; i <= n; i++) for (let k = 0; k < (depth >= 3 ? 2 : 1); k++) sites.push(pts[i - 1].clone().lerp(pts[i], r()));
    if (depth === 0) {
      const m = 5;
      for (let i = 0; i < m; i++) {
        const a = i / m * 6.283 + 0.5 + r() * 0.5, q = pts[n - i % 3];
        branch(q, V3(Math.cos(a), 0.62 + r() * 0.5, Math.sin(a)), rad * (0.4 + r() * 0.1), 3.5 + r() * 1.1, 1, 0.38);
      }
      branch(pts[n], V3(0.15, 1, -0.1), rad * 0.44, 3, 1, 0.38);
      return;
    }
    if (depth >= 4) return;
    const kids = depth === 1 ? 7 : depth === 2 ? 5 : 3;
    for (let i = 0; i < kids; i++) {
      const t = lerp2(depth === 1 ? 0.28 : 0.18, 1, (i + r() * 0.6) / kids), x = Math.min(n - 1, Math.floor(t * n)), q = pts[x + 1], dd = pts[x + 1].clone().sub(pts[x]).normalize(), sd2 = V3().crossVectors(dd, Y).normalize().multiplyScalar(i % 2 ? 1 : -1);
      const nd = dd.multiplyScalar(0.75).addScaledVector(sd2, 0.75 + r() * 0.3).add(V3(0, (r() - 0.3) * 0.75, 0));
      branch(q, nd, Math.max(rs[x + 1] * (0.5 + r() * 0.15), 0.011), len * (0.42 + r() * 0.2), depth + 1, 0.35);
    }
  };
  branch(V3(0, groundY(0, 0) - 0.15, 0), V3(0.18, 1, 0.05), 0.42, 2.55, 0, 0.74);
  for (let i = 0; i < 9; i++) {
    const a = i / 9 * 6.283 + r() * 0.4, L = 1.5 + r() * 1.9, pts = [], rs = [], n = 16, sd = r() * 50, R = 0.15 + r() * 0.08;
    for (let k = 0; k <= n; k++) {
      const t = k / n, aa = a + noise1(sd + t * 3) * 0.5 * t, d = 0.12 + t * L, x = Math.cos(aa) * d, z = Math.sin(aa) * d, rr = R * Math.pow(1 - t, 0.7) + 0.012;
      pts.push(V3(x, groundY(x, z) + 0.42 * Math.exp(-d * 3.4) + rr * (0.55 - 1.5 * t * t) + 0.05 * noise1(sd + 9 + t * 5) * (1 - t), z));
      rs.push(rr);
    }
    wood.push({ pts, rs, depth: -1 });
  }
  return { wood, sites };
}
function woodGeometry(wood, bounce) {
  const P = [], Nn = [], B = [], Q = [], I = [];
  for (const { pts, rs, depth } of wood) {
    const c = new CatmullRomCurve3(pts), seg = depth === 0 ? 44 : depth === -1 ? 34 : (pts.length - 1) * (depth === 1 ? 3 : 2), rad = depth === 0 ? 40 : depth === -1 ? 12 : depth === 1 ? 14 : depth === 2 ? 8 : 5, fr = c.computeFrenetFrames(seg), base = P.length / 3;
    let s = 0, prev = null;
    for (let i = 0; i <= seg; i++) {
      const t = i / seg, q = c.getPoint(t), x = t * (rs.length - 1), j = Math.min(rs.length - 2, Math.floor(x)), R0 = lerp2(rs[j], rs[j + 1], x - j);
      if (prev) s += q.distanceTo(prev);
      prev = q;
      for (let k = 0; k <= rad; k++) {
        const a = k / rad * 6.28318;
        let R = R0;
        if (depth === 0) {
          const fl = Math.exp(-s * 2.1);
          R *= 1 + 0.62 * fl + (0.1 + 0.22 * fl) * Math.sin(a * 5 + s * 1.6) * 0.55 + 0.06 * Math.sin(a * 3 - s * 2.6 + 1);
        } else if (depth === 1) R *= 1 + 0.08 * Math.sin(a * 3 + s * 3);
        const nx = fr.normals[i].x * Math.cos(a) + fr.binormals[i].x * Math.sin(a), ny = fr.normals[i].y * Math.cos(a) + fr.binormals[i].y * Math.sin(a), nz = fr.normals[i].z * Math.cos(a) + fr.binormals[i].z * Math.sin(a);
        const px2 = q.x + nx * R, py2 = q.y + ny * R, pz2 = q.z + nz * R;
        P.push(px2, py2, pz2);
        Nn.push(nx, ny, nz);
        Q.push(s, a, R0);
        const b = bounce.at(px2, py2, pz2, nx, ny, nz, 1.7);
        B.push(b[0], b[1], b[2]);
        if (i < seg && k < rad) {
          const v = base + i * (rad + 1) + k;
          I.push(v, v + rad + 1, v + 1, v + 1, v + rad + 1, v + rad + 2);
        }
      }
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(P, 3));
  g.setAttribute("normal", new Float32BufferAttribute(Nn, 3));
  g.setAttribute("aBounce", new Float32BufferAttribute(B, 3));
  g.setAttribute("aBark", new Float32BufferAttribute(Q, 3));
  g.setIndex(I);
  const flat = g.attributes.normal;
  g.computeVertexNormals();
  const cn = g.attributes.normal;
  for (let i = 0; i < cn.count; i++) if (Q[i * 3 + 1] < 1e-3 || Q[i * 3 + 1] > 6.283) cn.setXYZ(i, flat.getX(i), flat.getY(i), flat.getZ(i));
  return g;
}
function petals(full, rows) {
  const P = [], N2 = [], K = [], I = [], w = (t) => 0.4 * Math.pow(Math.sin(Math.min(1, 0.1 + t * 0.8) * Math.PI * 0.86), 0.9), cols = [-1, 0, 1];
  for (let f = 0; f < (full ? 5 : 1); f++) {
    const a = f * 1.2566 + (full ? 0.2 : 0), ca = Math.cos(a), sa = Math.sin(a), base = P.length / 3, cup = full ? 0.42 : 0.24;
    rows.forEach((t) => {
      for (const c of cols) {
        const x = 0.05 + t - (c === 0 && t === 1 ? 0.13 : 0) - (c && t === 1 ? 0.05 : 0), z = c * (t === 1 ? 0.21 : w(t)), y = cup * (t * t * 0.75 + c * c * 0.32 * t) - 0.05 * t + (f % 2 ? 0.02 : 0);
        P.push(x * ca - z * sa, y, x * sa + z * ca);
        let nx = -cup * 1.4 * t, ny = 1, nz = -c * cup * 0.9;
        const l = Math.hypot(nx, ny, nz);
        nx /= l;
        ny /= l;
        nz /= l;
        N2.push(nx * ca - nz * sa, ny, nx * sa + nz * ca);
        K.push(t, c);
      }
    });
    for (let i = 0; i < rows.length - 1; i++) for (let c = 0; c < 2; c++) {
      const v = base + i * 3 + c;
      I.push(v, v + 1, v + 3, v + 1, v + 4, v + 3);
    }
  }
  if (full && rows.length > 3) for (let k = 0; k < 7; k++) {
    const a = k * 0.898, l = 0.3 + 0.05 * (k % 3), b = P.length / 3, x = Math.cos(a), z = Math.sin(a);
    P.push(-z * 0.022, 0.02, x * 0.022, z * 0.022, 0.02, -x * 0.022, x * l * 0.75, l, z * l * 0.75);
    N2.push(x, 0.4, z, x, 0.4, z, x, 0.4, z);
    K.push(-0.2, 0, -0.2, 0, -1, 0);
    I.push(b, b + 1, b + 2);
  }
  const g = new InstancedBufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(P, 3));
  g.setAttribute("normal", new Float32BufferAttribute(N2, 3));
  g.setAttribute("aPet", new Float32BufferAttribute(K, 2));
  g.setIndex(I);
  return g;
}
var inst = (g, D) => {
  for (const [n, a, s] of D) g.setAttribute(n, new InstancedBufferAttribute(a, s));
  g.instanceCount = D[0][1].length / D[0][2];
  return g;
};
var PETAL_PARS = (
  /* glsl */
  `
attribute vec2 aPet; attribute vec4 iPos, iRot; attribute vec2 iVar; varying vec2 vK, vVar;
vec3 qr(vec4 q, vec3 v) { return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }`
);
var PETAL_COLOR = (
  /* glsl */
  `
{ float t = vK.x, v = vVar.x; vec3 tip = mix(vec3(0.98, 0.36, 0.66), vec3(1.0, 0.60, 0.82), v), heart = mix(vec3(0.80, 0.055, 0.34), vec3(0.93, 0.14, 0.47), v);
float vein = 0.5 + 0.5 * sin((vK.y * 9.0) / (0.35 + t)); vec3 c = mix(heart, tip, smoothstep(0.02, 0.62, t)); c = mix(c, heart, 0.16 * vein * (1.0 - t)); c = mix(c, vec3(1.0, 0.78, 0.88), 0.30 * smoothstep(0.75, 1.0, t));
if (t < -0.1) c = mix(vec3(0.75, 0.06, 0.25), vec3(1.0, 0.62, 0.12), smoothstep(-0.5, -0.85, t)); diffuseColor.rgb = c; }`
);
var varyF = (m) => {
  const o = m.onBeforeCompile;
  m.onBeforeCompile = (s) => {
    o(s);
    s.fragmentShader = "varying vec2 vK, vVar;\n" + s.fragmentShader;
  };
  return m;
};
var still = { normalV: "objectNormal = qr(iRot, objectNormal);", vert: `vK = aPet; vVar = iVar; { vec3 w = windAt(iPos.xyz); transformed = qr(iRot, transformed * iPos.w); float fl = sin(uTime * 5.0 + iVar.y * 40.0) * 0.06; transformed.y += fl * dot(transformed.xz, vec2(1.0, 0.6)) * step(1.0, iPos.y); transformed += iPos.xyz + w; vP = transformed; }` };
var falling = {
  normalV: `float ph = iVar.y * 6.2831; float ft = fract(uTime / iRot.w + iVar.y * 7.0); float ang = uTime * (1.2 + iVar.x) + ph;
vec3 e1 = normalize(vec3(sin(ang * 0.7), 1.3 * cos(ang), cos(ang * 0.9 + ph))); vec3 e2 = normalize(cross(e1, vec3(0.31, 0.2, 0.93))); vec3 e3 = cross(e1, e2); mat3 tumble = mat3(e2, e1, e3); objectNormal = tumble * objectNormal;`,
  vert: `vK = aPet; vVar = iVar; { float drop = iPos.y * ft * 1.04; float s = smoothstep(0.0, 0.04, ft) * smoothstep(1.0, 0.96, ft);
vec3 c = iPos.xyz + vec3(ft * iRot.x + 0.55 * sin(ang * 0.8) , -drop + 0.12 * sin(ang * 1.6), ft * iRot.y + 0.45 * cos(ang * 0.6 + 1.0)); c.y = max(c.y, 0.05); s *= smoothstep(0.7, 1.9, distance(c, cameraPosition));
transformed = tumble * (transformed * iPos.w * s) + c; vP = transformed; }`
};
function buildTree(scene, tree, bounce, quality) {
  const r = rng(5), root = new Group();
  root.name = "cherry tree";
  scene.add(root);
  const barkPars = "\nattribute vec3 aBark; varying vec3 vQ;\n";
  const bark = dress(new MeshPhysicalMaterial({ color: 16777215, roughness: 0.62, clearcoat: 0.25, clearcoatRoughness: 0.45 }), {
    pars: barkPars,
    vert: "vQ = aBark; transformed += windAt(position);",
    bump: 0.9,
    height: (
      /* glsl */
      `float big = smoothstep(0.03, 0.2, vQ.z), s = vQ.x, a = vQ.y; vec3 q = vec3(cos(a), sin(a), 0.0);
    float len = n3(vec3(q.xy * 3.2, s * 58.0)), band = smoothstep(0.62, 0.80, len) * smoothstep(0.35, 0.6, n3(vec3(q.xy * 4.0, s * 9.0) + 3.0));
    float crack = pow(1.0 - abs(2.0 * fbm(vec3(q.xy * 4.5, s * 1.5)) - 1.0), 7.0) * smoothstep(1.7, 0.2, vP.y);
    return big * (0.010 * band + 0.030 * fbm(vec3(q.xy * 3.0, s * 5.0)) - 0.035 * crack + 0.004 * n3(vP * 90.0));`
    ),
    color: (
      /* glsl */
      `{ float s = vQ.x, a = vQ.y; vec3 q = vec3(cos(a), sin(a), 0.0); float len = smoothstep(0.60, 0.80, n3(vec3(q.xy * 3.2, s * 58.0))) * smoothstep(0.35, 0.6, n3(vec3(q.xy * 4.0, s * 9.0) + 3.0));
    vec3 c = mix(vec3(0.095, 0.058, 0.050), vec3(0.25, 0.155, 0.125), fbm(vec3(q.xy * 2.0, s * 4.0))); c = mix(c, vec3(0.46, 0.33, 0.26), len * 0.75); c = mix(c, vec3(0.16, 0.085, 0.05), smoothstep(0.35, 0.0, vP.y) * 0.8); diffuseColor.rgb = c; }`
    ),
    bounce: "vB * clamp(0.25 + 26.0 * relief(vP) / max(smoothstep(0.03, 0.2, vQ.z), 0.2), 0.12, 2.0)"
  });
  {
    const o = bark.onBeforeCompile;
    bark.onBeforeCompile = (s) => {
      o(s);
      s.fragmentShader = "varying vec3 vQ;\n" + s.fragmentShader;
    };
  }
  const wg = woodGeometry(tree.wood, bounce), wm = new Mesh(wg, bark);
  wm.name = "wood";
  wm.castShadow = wm.receiveShadow = true;
  wm.customDepthMaterial = dress(new MeshDepthMaterial({ depthPacking: RGBADepthPacking }), { pars: barkPars, vert: "transformed += windAt(position);", depth: true });
  root.add(wm);
  const want = quality ? 15e3 : 8000, S = tree.sites, pos = new Float32Array(want * 4), rot = new Float32Array(want * 4), vr = new Float32Array(want * 2), bo = new Float32Array(want * 3), q = new Quaternion(), tw = new Quaternion(), d = V3(), size = quality ? 0.118 : 0.158;
  const tone = S.map(() => r()), hop = 7919; // sites in a scattered order, so any first part of the list is a thinner tree and not half a tree
  for (let i = 0; i < want; i++) {
    const k = i * hop % S.length, s = S[k];
    d.set(r() * 2 - 1, r() * 2 - 0.9, r() * 2 - 1).normalize();
    const R = 0.05 + 0.24 * Math.cbrt(r()), x = s.x + d.x * R, y = s.y + d.y * R * 0.85, z = s.z + d.z * R;
    q.setFromUnitVectors(Y, d).multiply(tw.setFromAxisAngle(Y, r() * 6.28));
    pos.set([x, y, z, size * (0.72 + r() * 0.5)], i * 4);
    rot.set([q.x, q.y, q.z, q.w], i * 4);
    vr.set([clamp2(tone[k] * 0.7 + r() * 0.3), r()], i * 2);
    const b = bounce.at(x, y, z, d.x, d.y, d.z, 0.85);
    bo.set([b[0], b[1], b[2]], i * 3);
  }
  const data = [["iPos", pos, 4], ["iRot", rot, 4], ["iVar", vr, 2], ["aBounce", bo, 3]], ball = new Sphere(V3(0, 4.9, 0), 4.6);
  const mat2 = () => new MeshPhysicalMaterial({ color: 16777215, roughness: 0.55, side: DoubleSide, sheen: 0.35, sheenRoughness: 0.5, sheenColor: 16751812 });
  const dep = (o) => {
    const m = dress(new MeshDepthMaterial({ depthPacking: RGBADepthPacking, side: DoubleSide }), { pars: PETAL_PARS, ...o, depth: true });
    return m;
  };
  const bloom = new Mesh(inst(petals(true, [0, 0.42, 0.78, 1]), data), varyF(dress(mat2(), { pars: PETAL_PARS, ...still, color: PETAL_COLOR, trans: 0.95 })));
  bloom.name = "blossom";
  bloom.receiveShadow = true;
  const shade = new Mesh(inst(petals(true, [0, 1]), data), new MeshBasicMaterial({ colorWrite: false, depthWrite: false, fog: false }));
  shade.material.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace("#include <project_vertex>", "gl_Position = vec4(2.0, 2.0, 2.0, 1.0);");
  };
  shade.castShadow = true;
  shade.customDepthMaterial = dep(still);
  shade.userData.background = true;
  for (const m of [bloom, shade]) {
    m.geometry.boundingSphere = ball.clone();
    m.frustumCulled = false;
    root.add(m);
  }
  const nF = quality ? 620 : 300, fp = new Float32Array(nF * 4), fr = new Float32Array(nF * 4), fv = new Float32Array(nF * 2), fb = new Float32Array(nF * 3);
  for (let i = 0; i < nF; i++) {
    const s = S[Math.floor(r() * S.length)], h = s.y;
    fp.set([s.x, h, s.z, 0.085 + r() * 0.045], i * 4);
    fr.set([2.2 + r() * 5.5, 0.8 + r() * 3.4, 0, h / (0.42 + r() * 0.35)], i * 4);
    fv.set([r(), r()], i * 2);
    const b = bounce.at(s.x + 2, h * 0.5, s.z + 1, null, 0, 0);
    fb.set([b[0], b[1], b[2]], i * 3);
  }
  const fall = new Mesh(inst(petals(false, [0, 0.42, 0.78, 1]), [["iPos", fp, 4], ["iRot", fr, 4], ["iVar", fv, 2], ["aBounce", fb, 3]]), varyF(dress(mat2(), { pars: PETAL_PARS, ...falling, color: PETAL_COLOR, trans: 0.95 })));
  const nG = quality ? 6500 : 3e3, gp = new Float32Array(nG * 4), gr = new Float32Array(nG * 4), gv = new Float32Array(nG * 2), gb = new Float32Array(nG * 3), e = new Euler();
  for (let i = 0; i < nG; i++) {
    const a = r() * 6.283, R = 0.6 + Math.pow(r(), 0.75) * (r() < 0.7 ? 5.5 : 12), x = Math.cos(a) * R + 1.5 * r(), z = Math.sin(a) * R + r(), y = groundY(x, z) + 0.022;
    q.setFromEuler(e.set((r() - 0.5) * 0.7, r() * 6.28, (r() - 0.5) * 0.7));
    if (r() < 0.3) q.multiply(tw.setFromAxisAngle(V3(1, 0, 0), Math.PI));
    gp.set([x, y, z, 0.075 + r() * 0.045], i * 4);
    gr.set([q.x, q.y, q.z, q.w], i * 4);
    gv.set([r(), r()], i * 2);
    const b = bounce.at(x, y, z, 0, 1, 0, 1.2);
    gb.set([b[0], b[1], b[2]], i * 3);
  }
  const laid = new Mesh(inst(petals(false, [0, 0.42, 0.78, 1]), [["iPos", gp, 4], ["iRot", gr, 4], ["iVar", gv, 2], ["aBounce", gb, 3]]), varyF(dress(mat2(), { pars: PETAL_PARS, ...still, color: PETAL_COLOR, trans: 0.7 })));
  fall.customDepthMaterial = dep(falling);
  laid.customDepthMaterial = dep(still);
  for (const m of [fall, laid]) {
    m.castShadow = m.receiveShadow = true;
    m.frustumCulled = false;
    m.userData.background = true;
    m.geometry.boundingSphere = new Sphere(V3(), 14);
    scene.add(m);
  }
  // far away a thinner tree looks the same
  return { root, thin(k) { bloom.geometry.instanceCount = shade.geometry.instanceCount = Math.max(400, Math.round(want * k)); } };
}

// src/observer.js
var V32 = (x = 0, y = 0, z = 0) => new Vector3(x, y, z);
var clamp3 = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
var lerp3 = (a, b, t) => a + (b - a) * t;
var D2R = Math.PI / 180;
var TAU = Math.PI * 2;
var Y2 = V32(0, 1, 0);
var ease = (u) => {
  u = clamp3(u);
  return u * u * u * (u * (u * 6 - 15) + 10);
};
var near = (a, ref) => a + TAU * Math.round((ref - a) / TAU);
var hash = (n) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};
var noise = (x) => {
  const i = Math.floor(x), f = x - i, u = f * f * f * (f * (f * 6 - 15) + 10);
  return lerp3(hash(i), hash(i + 1), u) * 2 - 1;
};
function createEye(renderer, { every = 0.09 } = {}) {
  const gl = renderer.getContext(), quad = new Mesh(new PlaneGeometry(2, 2)), qs = new Scene(), qc = new Camera();
  qs.add(quad);
  quad.frustumCulled = false;
  const rt = new WebGLRenderTarget(96, 108, { depthBuffer: false, minFilter: NearestFilter, magFilter: NearestFilter });
  const mat2 = quad.material = new ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: { tColor: { value: null }, tDepth: { value: null }, uNear: { value: 0.1 }, uFar: { value: 100 }, uCell: { value: new Vector2() } },
    vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
    // bottom half: colour. top half: distance, packed into two bytes on a log scale
    fragmentShader: (
      /* glsl */
      `
    uniform sampler2D tColor, tDepth; uniform float uNear, uFar; uniform vec2 uCell; varying vec2 vUv;
    void main() {
      bool dep = vUv.y > 0.5; vec2 c = vec2(vUv.x, fract(vUv.y * 2.0)); vec3 sum = vec3(0.0); float dv[16]; float dm = 1e9;
      for (int y = 0; y < 4; y++) for (int x = 0; x < 4; x++) {
        vec2 p = c + (vec2(float(x), float(y)) - 1.5) * 0.25 * uCell;
        if (dep) { float d = texture2D(tDepth, p).x; float v = (uNear * uFar) / (uFar - d * (uFar - uNear)); dv[y * 4 + x] = v; dm = min(dm, v); } else { vec3 k = max(texture2D(tColor, p).rgb, 0.0); sum += k / (1.0 + k); }
      }
      if (dep) { // the near thing if it fills a third of the cell, else what is behind it: never a blend of the two
        float n = 0.0, s = 0.0, o = 0.0; for (int i = 0; i < 16; i++) { if (dv[i] < dm * 1.3) { n += 1.0; s += log2(dv[i]); } else o += log2(dv[i]); }
        float g = n > 4.5 ? s / n : o / max(16.0 - n, 1.0), v = clamp((g + 4.0) / 16.0, 0.0, 0.9999); gl_FragColor = vec4(floor(v * 255.0) / 255.0, fract(v * 255.0), 0.0, 1.0); }
      else gl_FragColor = vec4(pow(sum / 16.0, vec3(0.4545)), 1.0);
    }`
    )
  });
  let own = null, w = 0, h = 0, pbo = null, fence = null, shot = null, bytes = null, last = -9;
  const poll = (cb) => {
    if (!fence || gl.clientWaitSync(fence, 0, 0) === gl.TIMEOUT_EXPIRED) return;
    gl.deleteSync(fence);
    fence = null;
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, pbo);
    gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, bytes);
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
    cb({ ...shot, bytes });
  };
  return {
    /** src: { color, depth } textures of the last render of this camera, or a THREE.Scene */
    look(src, camera, time, cb) {
      poll(cb);
      if (fence || time - last < every && time >= last) return;
      last = time;
      const W = clamp3(Math.round(Math.sqrt(5200 * camera.aspect)), 48, 128), H2 = clamp3(Math.round(5200 / W), 36, 108);
      if (W !== w || H2 !== h) {
        w = W;
        h = H2;
        rt.setSize(w, h * 2);
        bytes = new Uint8Array(w * h * 8);
      }
      if (src.isScene) {
        if (!own) {
          own = new WebGLRenderTarget(384, 216, { type: HalfFloatType });
          own.depthTexture = new DepthTexture(384, 216);
        }
        const p = renderer.getRenderTarget();
        renderer.setRenderTarget(own);
        renderer.render(src, camera);
        renderer.setRenderTarget(p);
        src = { color: own.texture, depth: own.depthTexture };
      }
      const u = mat2.uniforms;
      u.tColor.value = src.color;
      u.tDepth.value = src.depth;
      u.uNear.value = camera.near;
      u.uFar.value = camera.far;
      u.uCell.value.set(1 / w, 1 / h);
      const prev = renderer.getRenderTarget();
      renderer.setRenderTarget(rt);
      renderer.render(qs, qc);
      pbo = pbo || gl.createBuffer();
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, pbo);
      gl.bufferData(gl.PIXEL_PACK_BUFFER, bytes.length, gl.STREAM_READ);
      gl.readPixels(0, 0, w, h * 2, gl.RGBA, gl.UNSIGNED_BYTE, 0);
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
      renderer.setRenderTarget(prev);
      fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      shot = { w, h, time, pos: camera.position.clone(), quat: camera.quaternion.clone(), tan: Math.tan(camera.fov * D2R / 2), aspect: camera.aspect, vp: new Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse) };
    }
  };
}
var sat = (a, w, h) => {
  const s = new Float32Array((w + 1) * (h + 1));
  for (let y = 0; y < h; y++) {
    let r = 0;
    for (let x = 0; x < w; x++) {
      r += a[y * w + x];
      s[(y + 1) * (w + 1) + x + 1] = s[y * (w + 1) + x + 1] + r;
    }
  }
  return s;
};
var blur = (a, w, h, k) => {
  const s = sat(a, w, h), o = new Float32Array(w * h), W = w + 1;
  for (let y = 0; y < h; y++) {
    const y0 = Math.max(0, y - k), y1 = Math.min(h, y + k + 1);
    for (let x = 0; x < w; x++) {
      const x0 = Math.max(0, x - k), x1 = Math.min(w, x + k + 1);
      o[y * w + x] = (s[y1 * W + x1] - s[y0 * W + x1] - s[y1 * W + x0] + s[y0 * W + x0]) / ((y1 - y0) * (x1 - x0));
    }
  }
  return o;
};
var unusual = (a) => {
  let m = 0, v = 0;
  for (const x of a) m += x;
  m /= a.length;
  for (const x of a) v += (x - m) ** 2;
  const sd = Math.sqrt(v / a.length) + 6e-3, o = new Float32Array(a.length);
  for (let i = 0; i < a.length; i++) o[i] = clamp3((a[i] - m) / (3.5 * sd));
  return o;
};
function createObserver({ scene, camera, rig, floor = () => -Infinity, avoid = null, home = V32(), bounds = 26, height = [0.95, 3.3], lens = [12, 54], stride = 1, ignore = (o) => o.userData.background }) {
  const f = V32(), a = V32(), b = V32(), fw = V32();
  const spring = (x, to, o, w, z, dt) => {
    const n = Math.max(1, Math.ceil(dt / 0.02)), h = dt / n;
    for (let i = 0; i < n; i++) {
      o.v += (w * w * (to - x) - 2 * z * w * o.v) * h;
      x += o.v * h;
    }
    return x;
  };
  const vy = { v: 0 }, vp = { v: 0 }, vz = { v: 0 }, vf = { v: 0 };
  let clock = 0, prev = null, seenNow = [], centre = 12;
  const reach = /* @__PURE__ */ new WeakMap();
  const sphereOf = (o) => {
    const g = o.geometry;
    if (!g) return null;
    let s;
    if (o.isInstancedMesh) {
      if (!o.boundingSphere) o.computeBoundingSphere();
      s = o.boundingSphere;
    } else {
      if (!g.boundingSphere) g.computeBoundingSphere();
      s = g.boundingSphere;
    }
    return s && s.radius >= 0 && isFinite(s.radius) ? s : null;
  };
  function bounds3(o) {
    const c = reach.get(o);
    if (c && clock - c.t < 6) return c;
    const box = new Box3(), s = new Sphere();
    o.traverse((m) => {
      const g = m.visible && sphereOf(m);
      if (g) {
        s.copy(g).applyMatrix4(m.matrixWorld);
        box.expandByPoint(a.copy(s.center).addScalar(s.radius));
        box.expandByPoint(a.copy(s.center).addScalar(-s.radius));
      }
    });
    const r = { t: clock, r: box.isEmpty() ? 0 : box.getSize(a).length() / 3.46, c: o.worldToLocal(box.getCenter(V32())) };
    reach.set(o, r);
    return r;
  }
  function thingAt(p) {
    let hit = null, hr = Infinity;
    const s = new Sphere();
    scene.traverseVisible((m) => {
      if (ignore(m)) return;
      const g = m.isMesh && sphereOf(m);
      if (!g) return;
      s.copy(g).applyMatrix4(m.matrixWorld);
      if (s.radius < hr && s.radius > 0.02 && s.center.distanceTo(p) < s.radius * 1.05) {
        hr = s.radius;
        hit = m;
      }
    });
    if (!hit) return null;
    let o = hit, r = bounds3(hit).r;
    while (o.parent && o.parent !== scene && !o.parent.isScene) {
      const R = bounds3(o.parent).r, piece = o === hit && R < r * 8, speckle = r < R * 0.06 && R < 9;
      if (R > r * 2.7 && !piece && !speckle) break;
      o = o.parent;
      r = Math.max(r, R);
    }
    return { o, r };
  }
  let crowd = [];
  function feel() {
    crowd = [];
    const s = new Sphere();
    scene.traverseVisible((m) => {
      if (ignore(m) || !m.isMesh) return;
      const g = sphereOf(m);
      if (!g) return;
      s.copy(g).applyMatrix4(m.matrixWorld);
      if (s.radius > 0.12 && s.radius < 2.8 && s.center.distanceTo(rig.pos) < s.radius + 2.2) crowd.push({ m, g });
    });
  }
  function giveRoom(w) {
    const s = new Sphere();
    let best = 0;
    for (const { m, g } of crowd) {
      s.copy(g).applyMatrix4(m.matrixWorld);
      a.copy(rig.pos).sub(s.center);
      const d = a.length() - s.radius - 1;
      if (d < 0 && -d > best) {
        best = -d;
        b.copy(a).setY(a.y * 0.3).normalize();
      }
    }
    if (best) w.addScaledVector(b, Math.min(best, 1.2) * 3);
  }
  const memory = [], swept = new Float32Array(24).fill(-60), noticed = /* @__PURE__ */ new Map();
  function unfinished() {
    let best = null, bs = 0.12;
    for (const [o, n] of noticed) {
      if (clock - n.t > 60) {
        noticed.delete(o);
        continue;
      }
      if (novelty(n.c) < 0.6) {
        noticed.delete(o);
        continue;
      }
      const [y, p, d] = turnTo(n.c.point(a));
      if (d > bounds * 2.2 && n.c.size < d * 0.1 || Math.abs(p) > 1) continue;
      const s = n.c.sal / (1 + Math.abs(y - rig.yaw) * 0.35 + d / 45);
      if (s > bs) {
        bs = s;
        best = y;
      }
    }
    return best;
  }
  const remember = (c, k = 1) => {
    memory.push({ thing: c.thing && c.thing.o, p: c.point(V32()), r: Math.max(c.size * 0.7, 0.4), look: c.look, size: c.size, t: clock, k });
    if (memory.length > 40) memory.shift();
  };
  function novelty(c) {
    let m = 0;
    const p = c.point(b);
    for (const s of memory) {
      const fade = s.k * Math.exp(-(clock - s.t) / 34);
      if (fade < 0.03) continue;
      if (s.thing && c.thing && s.thing === c.thing.o && c.thing.r < 40 || s.p.distanceTo(p) < s.r) m = Math.max(m, fade);
      else {
        const dl = Math.hypot(s.look[0] - c.look[0], s.look[1] - c.look[1], s.look[2] - c.look[2]), ds = Math.abs(Math.log(s.size / c.size));
        if (dl < 0.18 && ds < 1.2) m = Math.max(m, 0.66 * fade);
      }
    }
    return 1 - m;
  }
  function see(F) {
    const { w, h, bytes: B } = F, n = w * h, L = new Float32Array(n), A = new Float32Array(n), C2 = new Float32Array(n), D = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const r = B[i * 4] / 255, g = B[i * 4 + 1] / 255, l = B[i * 4 + 2] / 255;
      L[i] = (r + g + l) / 3;
      A[i] = r - g;
      C2[i] = l - (r + g) / 2;
      const k = (n + i) * 4;
      D[i] = (B[k] + B[k + 1] / 255) / 255 * 16 - 4;
    }
    const s1 = [L, A, C2].map((m) => blur(m, w, h, 1)), s5 = [L, A, C2].map((m) => blur(m, w, h, 7)), Dm = blur(D, w, h, 8), D1 = blur(D, w, h, 1);
    const col = new Float32Array(n), pop = new Float32Array(n), mov = new Float32Array(n), fine = new Float32Array(n), Lf = blur(L, w, h, 3);
    let far = -9;
    for (const d of D) far = Math.max(far, d);
    for (let i = 0; i < n; i++) {
      col[i] = Math.hypot(s1[0][i] - s5[0][i], 1.3 * (s1[1][i] - s5[1][i]), 1.3 * (s1[2][i] - s5[2][i]));
      pop[i] = clamp3(Dm[i] - D1[i], 0, 1.6);
      fine[i] = Math.abs(s1[0][i] - Lf[i]) + 0.6 * Math.abs(s1[1][i] - s5[1][i]);
    }
    const ray = (i, o) => {
      const x = (i % w + 0.5) / w * 2 - 1, y = (Math.floor(i / w) + 0.5) / h * 2 - 1;
      return o.set(x * F.tan * F.aspect, y * F.tan, -1).applyQuaternion(F.quat);
    };
    const at = (i, o, d = Math.pow(2, D[i])) => ray(i, o).multiplyScalar(d).add(F.pos);
    if (prev && prev.w === w && F.time - prev.time < 0.8 && F.time > prev.time) for (let i = 0; i < n; i++) {
      if (D[i] > far - 0.3 && D[i] > 6) continue;
      at(i, a).applyMatrix4(prev.vp);
      const x = Math.floor((a.x * 0.5 + 0.5) * w), y = Math.floor((a.y * 0.5 + 0.5) * h);
      if (x < 1 || y < 1 || x >= w - 1 || y >= h - 1 || a.z > 1) continue;
      let best = 9;
      for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) {
        const j = (y + v) * w + x + u;
        best = Math.min(best, Math.abs(prev.L[j] - L[i]) + Math.abs(prev.A[j] - A[i]) + 0.5 * Math.min(1, Math.abs(prev.D[j] - D[i])));
      }
      mov[i] = best;
    }
    const uc = unusual(col), up = unusual(pop), um = unusual(blur(mov, w, h, 1)), uf = unusual(fine), S = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = (i % w + 0.5) / w * 2 - 1, y = (Math.floor(i / w) + 0.5) / h * 2 - 1, e = Math.max(Math.abs(x), Math.abs(y));
      S[i] = (0.42 * uc[i] + 0.3 * up[i] + 0.38 * um[i] + 0.16 * uf[i]) * (1 - 0.25 * (x * x + y * y) / 2) * (e > 0.95 ? 0.3 : 1) * (D[i] > far - 0.3 && D[i] > 6 ? 0.35 : 1);
    }
    const Sb = blur(S, w, h, 1);
    prev = { w, h, L, A, D, vp: F.vp, time: F.time };
    const mid = [];
    for (let y = (h >> 1) - 2; y <= (h >> 1) + 2; y++) for (let x = (w >> 1) - 2; x <= (w >> 1) + 2; x++) mid.push(D[y * w + x]);
    mid.sort((p, r) => p - r);
    centre = Math.pow(2, mid[12]);
    const taken = new Uint8Array(n), found = [];
    for (let k = 0; k < 7; k++) {
      let m = -1, mv = 0.16;
      for (let i = 0; i < n; i++) if (!taken[i] && Sb[i] > mv) {
        mv = Sb[i];
        m = i;
      }
      if (m < 0) break;
      const d0 = D1[m], stack = [m], cells = [];
      const mark = new Uint8Array(n);
      mark[m] = 1;
      let x0 = w, x1 = 0, y0 = h, y1 = 0, sx = 0, sy = 0, sw = 0, mo = 0, rich = 0;
      while (stack.length && cells.length < n * 0.5) {
        const i = stack.pop(), x = i % w, y = i / w | 0;
        cells.push(i);
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x);
        y0 = Math.min(y0, y);
        y1 = Math.max(y1, y);
        sx += x * Sb[i];
        sy += y * Sb[i];
        sw += Sb[i];
        mo += um[i];
        rich += uf[i];
        for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, y > 0 ? i - w : -1, y < h - 1 ? i + w : -1]) if (j >= 0 && !mark[j] && Math.abs(D[j] - d0) < 0.22 && Sb[j] > mv * 0.38) {
          mark[j] = 1;
          stack.push(j);
        }
      }
      for (const i of cells) {
        const x = i % w, y = i / w | 0;
        for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) if (x + u >= 0 && x + u < w && y + v >= 0 && y + v < h) taken[(y + v) * w + x + u] = 1;
      }
      if (cells.length < 5) continue;
      const cx = sx / sw, cy = sy / sw;
      let c = m, cd = 1e9;
      for (const i of cells) {
        const d = (i % w - cx) ** 2 + ((i / w | 0) - cy) ** 2;
        if (d < cd) {
          cd = d;
          c = i;
        }
      }
      const dist = Math.pow(2, D[c]), p = at(c, V32(), dist), px2 = 2 * F.tan * dist / h, size = Math.max(x1 - x0 + 1, y1 - y0 + 1) * px2;
      const thing = thingAt(p), cand = { size, dist, sal: mv, motion: mo / cells.length, rich: clamp3(rich / cells.length * 1.6), look: [s1[0][c], s1[1][c], s1[2][c]], x: (c % w + 0.5) / w * 2 - 1, y: ((c / w | 0) + 0.5) / h * 2 - 1, thing, cut: x0 <= 1 || x1 >= w - 2 || y0 <= 1 || y1 >= h - 2 };
      if ((!thing || thing.r >= 9) && size < 0.1 * dist) continue;
      hold(cand, p);
      cand.score = cand.sal * novelty(cand) * (thing && thing.r < 30 ? 1.15 : 0.5) * clamp3(size / dist / F.tan * 3.2, 0.25, 1);
      found.push(cand);
    }
    found.sort((p, r) => r.score - p.score);
    seenNow = found;
    feel();
    for (const c of found) if (c.thing && c.thing.r < 30 && c.sal > 0.3 && !(goal && goal.c.thing && goal.c.thing.o === c.thing.o)) noticed.set(c.thing.o, { c, t: clock });
    if (gaze.c) watch(F, { D, D1, uf, uc, w, h, at });
    decide();
  }
  function hold(c, p) {
    const T = c.thing;
    if (T && T.r < 60) {
      const l = T.o.worldToLocal(p.clone()), k = T.r * 2;
      if (T.r < 9 || c.size > k * 0.25) {
        c.size = clamp3(Math.max(c.size, k * 0.68), 0.05, k);
        l.lerp(bounds3(T.o).c, 0.65);
      }
      c.point = (o) => T.o.localToWorld(o.copy(l));
    } else {
      c.size = Math.max(c.size, c.dist * 0.16);
      const s = p.clone();
      c.point = (o) => o.copy(s);
    }
  }
  const gaze = { kind: "way", c: null, t: 0, pan: 1, y0: 0, p0: 0, l0: 0, f0: 0, interest: 1, side: 1, lead: 0, speed: 0, last: null, seenT: null, covered: 0, found: null };
  let goal = null, idle = 0, since = 0, nextLook = 4, scan = { y: 0, p: 0, t: 0, len: 2 }, body = 0, pace = 0, phase = 0, stroll = 0, ground = null, blocked = 0, fromC = null;
  const glanced = /* @__PURE__ */ new Map();
  const isThing = (c) => c.thing && c.thing.r < 9;
  const same = (p, q2) => p === q2 || p.thing && q2.thing && p.thing.o === q2.thing.o || p.point(a).distanceTo(q2.point(b)) < Math.min(p.size, q2.size) * 0.6;
  const noise01 = (x) => 0.5 + 0.5 * noise(x);
  function turnTo(p) {
    const d = a.copy(p).sub(rig.pos), l = d.length() || 1;
    return [near(Math.atan2(-d.x, -d.z), rig.yaw), Math.asin(clamp3(d.y / l, -1, 1)), l];
  }
  function lookAt(kind, c, quick = 1) {
    const ang = c ? Math.hypot(turnTo(c.point(V32()))[0] - rig.yaw, turnTo(c.point(V32()))[1] - rig.pitch) : 0.4;
    Object.assign(gaze, { kind, c, t: 0, pan: (0.75 + Math.min(ang, 2) * 0.95) * quick, y0: rig.yaw, p0: rig.pitch, l0: Math.log(rig.fov), f0: Math.log(rig.focus), interest: 1, last: null, seenT: null, covered: 0, found: null, speed: 0 });
    if (c && kind !== "detail") gaze.side = c.x >= 0 ? 1 : -1;
    trail.length = 0;
  }
  function take(c) {
    if (c.thing) noticed.delete(c.thing.o);
    goal = { c, details: [], seen: 0, turned: 0, t: 0, lastA: null, dir: c.x >= 0 ? -1 : 1, lift: noise01(clock * 3.1) * 0.5 - 0.1, want: 0.85 + 0.9 * c.rich + (isThing(c) ? 0.25 : -0.35), arrived: false, moving: 0 };
    lookAt("whole", c);
  }
  function leave() {
    if (goal) remember(goal.c);
    goal = null;
    idle = 0;
    fromC = null;
    lookAt("way", null);
    gaze.pan = 1.6;
    body = rig.yaw;
  }
  const trail = [];
  const then = (time) => {
    let m = null;
    for (const q2 of trail) if (!m || Math.abs(q2.t - time) < Math.abs(m.t - time)) m = q2;
    return m && m.m;
  };
  function watch(F, m) {
    const c = gaze.kind === "detail" && goal ? goal.c : gaze.c, O = c.thing && c.thing.r < 60 ? c.thing.o : null, was2 = O && then(F.time), p = (gaze.kind === "detail" ? gaze.c : c).point(V32());
    if (was2) p.copy(O.worldToLocal(p)).applyMatrix4(was2);
    const inv = was2 && was2.clone().invert(), gap = clamp3(F.time - (gaze.seenT ?? F.time), 0, 0.4);
    gaze.seenT = F.time;
    const d = p.distanceTo(F.pos);
    a.copy(p).applyMatrix4(F.vp);
    const x = Math.floor((a.x * 0.5 + 0.5) * m.w), y = Math.floor((a.y * 0.5 + 0.5) * m.h);
    let closest = Infinity;
    for (let j = Math.max(0, y - 3); j <= Math.min(m.h - 1, y + 3); j++) for (let i = Math.max(0, x - 3); i <= Math.min(m.w - 1, x + 3); i++) closest = Math.min(closest, Math.pow(2, m.D[j * m.w + i]));
    if (x >= 0 && y >= 0 && x < m.w && y < m.h) gaze.covered = Math.pow(2, m.D[y * m.w + x]) < d - c.size * 0.6 - d * 0.12 || gaze.t > gaze.pan && closest > d * 1.35 + c.size ? gaze.covered + gap : Math.max(0, gaze.covered - gap * 0.6);
    if (gaze.kind !== "whole" || !goal || gaze.t < gaze.pan * 0.9) {
      gaze.found = null;
      return;
    }
    const R = c.size / 2 / d / F.tan * m.h / 2 * 1.05, d0 = Math.log2(d), room = Math.max(0.12, c.size / d * 0.9);
    let best = 0, bi = -1;
    for (let j = Math.max(1, Math.floor(y - R)); j <= Math.min(m.h - 2, y + R); j++) for (let i = Math.max(1, Math.floor(x - R)); i <= Math.min(m.w - 2, x + R); i++) {
      const k = j * m.w + i;
      if (Math.abs(m.D[k] - d0) > room) continue;
      const v = 0.7 * m.uf[k] + 0.4 * m.uc[k];
      if (v <= best) continue;
      const e2 = m.at(k, a);
      if (goal.details.some((q2) => {
        q2.point(b);
        if (was2) O.worldToLocal(b).applyMatrix4(was2);
        return b.distanceTo(e2) < c.size * 0.26;
      })) continue;
      best = v;
      bi = k;
    }
    if (bi < 0 || best < 0.3) {
      gaze.found = null;
      return;
    }
    const n = { thing: c.thing, size: c.size * (isThing(c) ? 0.32 : 0.5), value: best, rich: c.rich, x: 0 }, e = m.at(bi, V32());
    if (O) {
      const l = inv ? e.applyMatrix4(inv) : O.worldToLocal(e);
      n.point = (o) => O.localToWorld(o.copy(l));
    } else n.point = (o) => o.copy(e);
    gaze.found = n;
  }
  const was = /* @__PURE__ */ new WeakMap();
  function crossing(c) {
    if (!isThing(c)) return 0;
    const o = c.thing.o, p = a.setFromMatrixPosition(o.matrixWorld), m = was.get(o);
    let v = m ? m.v : 0;
    if (m && clock - m.t > 0.05) v = clock - m.t < 1.5 ? p.distanceTo(m.p) / (clock - m.t) : 0;
    if (!m || clock - m.t > 0.05) was.set(o, { p: p.clone(), t: clock, v });
    return v / Math.max(c.dist, 1);
  }
  function decide() {
    since += 0;
    for (const c of seenNow) c.cross = crossing(c);
    const other = seenNow.filter((c) => !(goal && same(c, goal.c)) && !(gaze.c && gaze.kind !== "detail" && same(c, gaze.c)));
    const lost = gaze.c && (gaze.covered > 0.9 || Math.abs(turnTo(gaze.c.point(V32()))[1]) > 1.05 || gaze.c.point(a).distanceTo(rig.pos) < 0.7);
    if (gaze.kind !== "glance" && gaze.t > gaze.pan + 0.9 && since > 3.2) {
      const fly = other.find((c2) => c2.cross > 0.07 && c2.size / c2.dist > 0.05 && clock - (glanced.get(c2.thing.o) ?? -99) > 16 && clock - (glanced.get("any") ?? -99) > 11);
      const idleLook = clock > nextLook && gaze.kind !== "detail" ? other.find((c2) => c2.score > 0.2 && clock - (glanced.get(c2.thing ? c2.thing.o : 0) ?? -99) > 14) : null;
      const c = fly || idleLook;
      if (c) {
        fromC = { kind: gaze.kind, c: gaze.c, interest: gaze.interest };
        if (c.thing) glanced.set(c.thing.o, clock);
        if (fly) glanced.set("any", clock);
        lookAt("glance", c, 0.72);
        gaze.moving = !!fly;
        gaze.hold = (fly ? 1.5 : 0.7) + 1.3 * clamp3(c.score) + 0.5 * noise01(clock * 1.7);
        nextLook = clock + 9 + 9 * noise01(clock * 0.9);
        since = 0;
        return;
      }
    }
    if (gaze.kind === "glance") {
      if (lost || gaze.t > gaze.pan + gaze.hold) {
        const c = gaze.c;
        since = 0;
        if (!lost && !goal && gaze.t > gaze.pan + 0.5 && c.score * novelty(c) > 0.3) return take(c);
        remember(c, 0.45);
        const f0 = fromC;
        fromC = null;
        lookAt(f0 && f0.c && goal ? f0.kind : goal ? "whole" : "way", f0 && f0.c && goal ? f0.c : goal ? goal.c : null, 0.9);
        if (f0 && goal) gaze.interest = Math.max(0.55, f0.interest);
      }
      return;
    }
    if (!goal) {
      const best = other[0];
      if (idle > 3 + 2.5 * noise01(memory.length * 1.3) && gaze.t > gaze.pan && best && best.score > 0.5 - 0.34 * clamp3((idle - 3) / 8)) take(best);
      return;
    }
    if (gaze.covered > 0.9 && goal.arrived && blocked < 2) {
      goal.dir = -goal.dir;
      blocked++;
      gaze.covered = 0;
      return;
    }
    if (lost) {
      blocked = 0;
      return leave();
    }
    if (goal.t > 1 && goal.moving > 1 && goal.c.point(a).distanceTo(rig.pos) > goal.c.size * 9 + 8) return leave();
    if (!goal.arrived && goal.moving < 1 && goal.t < 14 && gaze.kind === "whole" && goal.c.dist < 60) return;
    if (gaze.kind === "whole") {
      if (goal.seen < goal.want && gaze.found && gaze.t > gaze.pan + 1.6 && gaze.interest < 0.72 && goal.details.length < 2 + Math.round(goal.c.rich * 3)) {
        const d = gaze.found;
        goal.details.push(d);
        lookAt("detail", d, 1.35);
        return;
      }
      if (gaze.t > gaze.pan + 2.2 && (goal.seen >= goal.want || gaze.interest < 0.12)) {
        blocked = 0;
        return leave();
      }
    } else if (gaze.kind === "detail" && gaze.interest < 0.42) {
      goal.seen += 0.36;
      lookAt("whole", goal.c, 1.2);
      gaze.interest = 0.95;
    }
  }
  const lensFor = (size, fill, d) => clamp3(2 * Math.atan(size / fill / 2 / Math.max(d, 0.3)) / D2R, lens[0], lens[1]);
  const gnd = (T) => {
    const g = floor(rig.pos.x, rig.pos.z, T);
    return isFinite(g) ? g : 0;
  };
  function move(dt, T, aspect2) {
    clock += dt;
    gaze.t += dt;
    since += dt;
    if (goal) goal.t += dt;
    else idle += dt;
    if (gaze.c && gaze.c.thing) {
      trail.push({ t: T, m: gaze.c.thing.o.matrixWorld.clone() });
      if (trail.length > 14) trail.shift();
    }
    const g0 = gnd(T);
    ground = ground === null ? g0 : lerp3(ground, g0, 1 - Math.exp(-dt * 1.6));
    const half = Math.atan(Math.tan(rig.fov * D2R / 2) * aspect2);
    for (let i = 0; i < 24; i++) if (Math.abs(near(i / 24 * TAU, rig.yaw) - rig.yaw) < half * 0.8) swept[i] = clock;
    const want = V32();
    let eyeY = ground + 1.7, top = 1.35;
    if (goal) {
      const c = goal.c, p = c.point(V32()), dx = rig.pos.x - p.x, dz = rig.pos.z - p.z, hd = Math.hypot(dx, dz) || 1e-3;
      if (goal.lastP) goal.moving = lerp3(goal.moving, p.distanceTo(goal.lastP) / Math.max(dt, 1e-3), 1 - Math.exp(-dt * 3));
      goal.lastP = p.clone();
      const reachable = hd < 70 && c.size < 30, R = clamp3(c.size * 1.5, 1.9, 14), ang = Math.atan2(dz, dx);
      if (goal.moving > 1 || !reachable) {
        want.set(-dz / hd, 0, dx / hd).multiplyScalar(goal.dir * 0.45);
        eyeY = ground + 1.9;
      } else {
        if (!goal.arrived && hd < R * 1.25 + 0.4) goal.arrived = true;
        if (!goal.arrived) {
          want.set(-dx / hd, 0, -dz / hd);
          top = clamp3(0.9 + hd * 0.06, 1.2, 2.3);
          want.multiplyScalar(top);
        } else {
          const lean = gaze.kind === "detail" ? 0.72 : 1, r = R * lean, arc = (gaze.kind === "detail" ? 0.42 : 0.78) * (0.75 + 0.5 * noise01(clock * 0.21)) * ease(goal.t / 2);
          if (goal.lastA !== null) goal.turned += Math.abs(near(ang, goal.lastA) - goal.lastA);
          goal.lastA = ang;
          want.set(-dz / hd, 0, dx / hd).multiplyScalar(goal.dir * arc);
          const pull = clamp3((r - hd) * 0.55, -0.9, 0.9);
          want.x += dx / hd * pull;
          want.z += dz / hd * pull;
          const up = clamp3(goal.lift + 0.45 * noise(clock * 0.17 + 5), -0.35, 0.75);
          eyeY = clamp3(p.y + r * Math.sin(up), ground + 0.95, ground + height[1]);
          goal.seen += dt * 0.045 + Math.abs(arc) * dt / R * 0.45;
          top = 1.1;
        }
      }
    } else {
      stroll = lerp3(stroll, noise(clock * 0.23 + 11) > -0.35 ? 1 : 0, 1 - Math.exp(-dt * 1.4));
      const out = Math.hypot(rig.pos.x - home.x, rig.pos.z - home.z) / bounds, hy = Math.atan2(-(home.x - rig.pos.x), -(home.z - rig.pos.z));
      let bs = -1e9, by = body;
      for (let i = 0; i < 24; i++) {
        const y = near(i / 24 * TAU, body), d = y - body, s = Math.min(clock - swept[i], 45) - Math.abs(d) * 7 + Math.cos(y - hy) * (6 + 34 * clamp3(out - 0.3));
        if (s > bs) {
          bs = s;
          by = y;
        }
      }
      const u0 = unfinished();
      if (u0 !== null) by = near(u0, body);
      body += clamp3(by - body, -1, 1) * dt * 0.62;
      want.set(-Math.sin(body), 0, -Math.cos(body)).multiplyScalar(1.15 * stroll);
    }
    giveRoom(want);
    if (avoid) avoid(rig.pos, want);
    const R0 = Math.hypot(rig.pos.x - home.x, rig.pos.z - home.z);
    if (R0 > bounds) {
      want.x -= (rig.pos.x - home.x) / R0 * (R0 - bounds) * 0.3;
      want.z -= (rig.pos.z - home.z) / R0 * (R0 - bounds) * 0.3;
    }
    want.y = 0;
    if (want.length() > top * 1.6) want.setLength(top * 1.6);
    want.multiplyScalar(stride);
    const vyv = clamp3((eyeY - rig.pos.y) * 0.9, -0.8, 0.8);
    a.set(rig.vel.x, 0, rig.vel.z).lerp(want, 1 - Math.exp(-dt * 2.1));
    rig.vel.set(a.x, lerp3(rig.vel.y, vyv, 1 - Math.exp(-dt * 2)), a.z);
    rig.pos.addScaledVector(rig.vel, dt);
    const lo = g0 + 0.5;
    if (rig.pos.y < lo) rig.pos.y += (lo - rig.pos.y) * (1 - Math.exp(-dt * 6));
    pace = Math.hypot(rig.vel.x, rig.vel.z);
    phase += pace * dt / 0.74 * Math.PI;
    if (goal && pace > 0.3) body = near(Math.atan2(-rig.vel.x, -rig.vel.z), body);
    const u = ease(gaze.t / gaze.pan);
    let wy, wp, lf, tf;
    if (gaze.c) {
      const p = gaze.c.point(V32()), dt1 = Math.max(dt, 1e-3);
      let drift = 0;
      if (gaze.last) {
        a.copy(p).sub(gaze.last);
        const v = a.length() / dt1;
        gaze.speed = lerp3(gaze.speed, v, 1 - Math.exp(-dt * 4));
        b.set(Math.cos(rig.yaw), 0, -Math.sin(rig.yaw));
        drift = a.dot(b) / dt1;
        if (v > 0.5) gaze.lead = lerp3(gaze.lead, -Math.sign(drift), 1 - Math.exp(-dt * 1.6));
      }
      gaze.last = p.clone();
      const [ty, tp, d] = turnTo(p), tan = Math.tan(rig.fov * D2R / 2), fill = gaze.kind === "detail" ? 0.6 : gaze.kind === "glance" ? 0.36 : 0.56, half2 = gaze.c.size / 2 / d / tan;
      const spare = Math.max(0, aspect2 * 0.92 - half2 * 1.05), off = Math.min((gaze.kind === "detail" ? 0.1 : 0.3) * Math.min(aspect2, 1.8), spare * 0.55), side = gaze.speed > 0.6 ? gaze.lead : gaze.side, sink = gaze.kind === "detail" ? 0 : Math.min(0.1, Math.max(0, 0.9 - half2) * 0.3);
      wy = lerp3(gaze.y0, near(ty, gaze.y0) + Math.atan(off * tan * side), u);
      wp = lerp3(gaze.p0, tp + Math.atan(tan * sink), u);
      let fov2 = lensFor(gaze.c.size, fill, d);
      if (gaze.kind === "whole" && goal && !goal.arrived && goal.moving < 1 && goal.c.size < 30) fov2 = Math.max(fov2, 30);
      lf = lerp3(gaze.l0, Math.log(fov2), ease(gaze.t / (gaze.pan * 1.35))) - (gaze.kind === "detail" ? 0.09 * clamp3((gaze.t - gaze.pan) / 4) : 0);
      tf = lerp3(gaze.f0, Math.log(clamp3(d, 0.4, 160)), ease((gaze.t - 0.12 * gaze.pan) / gaze.pan));
      if (gaze.t > gaze.pan * 0.8) gaze.interest *= Math.exp(-dt / ((gaze.kind === "detail" ? 2.9 : 4.6) + 1.8 * (gaze.c.rich || 0) + 1.5 * clamp3(gaze.speed / 3)));
    } else {
      scan.t += dt;
      if (scan.t > scan.len) {
        const k2 = clock * 1.37;
        scan = { y: noise(k2) * 0.75, p: noise01(k2 + 9) < 0.28 ? -0.3 : 0.02 + 0.24 * noise01(k2 + 21), t: 0, len: 1.5 + 2.2 * noise01(k2 + 33), y1: gaze.sy ?? 0, p1: gaze.sp ?? 0 };
      }
      const k = ease(scan.t / 1.15);
      gaze.sy = lerp3(scan.y1 ?? 0, scan.y, k);
      gaze.sp = lerp3(scan.p1 ?? 0, scan.p, k);
      wy = lerp3(gaze.y0, near(body, gaze.y0) + gaze.sy, u);
      wp = lerp3(gaze.p0, gaze.sp, u);
      lf = lerp3(gaze.l0, Math.log(lens[1] * 0.96), ease(gaze.t / 2));
      tf = lerp3(gaze.f0, Math.log(clamp3(centre, 0.8, 160)), ease(gaze.t / 1.5));
    }
    const y1 = spring(rig.yaw, wy, vy, 8.5, 0.86, dt), cap = 1.7 * dt;
    if (Math.abs(y1 - rig.yaw) > cap) {
      rig.yaw += Math.sign(y1 - rig.yaw) * cap;
      vy.v = clamp3(vy.v, -1.7, 1.7);
    } else rig.yaw = y1;
    rig.pitch = clamp3(spring(rig.pitch, wp, vp, 8.5, 0.88, dt), -1.3, 1.3);
    rig.fov = Math.exp(spring(Math.log(rig.fov), clamp3(lf, Math.log(lens[0]), Math.log(lens[1])), vz, 5.5, 1, dt));
    rig.focus = Math.exp(spring(Math.log(rig.focus), tf, vf, 9, 0.8, dt));
  }
  return {
    see,
    move,
    lean: () => vy.v,
    /** how the body is moving, for headmount() */
    get gait() {
      return { phase, pace, lean: vy.v };
    },
    begin() {
      goal = null;
      idle = 1;
      ground = null;
      fromC = null;
      since = 0;
      nextLook = clock + 5;
      body = rig.yaw;
      stroll = 0;
      prev = null;
      vy.v = vp.v = vz.v = vf.v = 0;
      lookAt("way", null);
      gaze.t = 1;
      gaze.sy = gaze.sp = 0;
      scan = { y: 0, p: 0, t: 0, len: 1.5 };
    },
    /** for a caption, a test, or curiosity */
    get state() {
      return { doing: goal ? goal.arrived ? "around" : goal.moving > 1 ? "tracking" : "walking to" : "strolling", gaze: gaze.kind, thing: gaze.c && gaze.c.thing && gaze.c.thing.o, goal: goal && goal.c.thing && goal.c.thing.o, size: gaze.c && gaze.c.size, point: gaze.c && gaze.c.point(V32()), t: gaze.t, pan: gaze.pan, turned: goal ? goal.turned : 0, seenEnough: goal ? goal.seen / goal.want : 0, seen: seenNow };
    }
  };
}
function headmount(camera, T, amount, { phase = 0, pace = 0, lean = 0 } = {}) {
  const n = (a, b) => noise(T * a + b), k = amount * D2R * Math.pow(camera.fov / 45, 0.75), w = clamp3(pace / 1.3) * amount, s = Math.sin(phase), s2 = Math.cos(phase * 2);
  const side = V32(1, 0, 0).applyQuaternion(camera.quaternion);
  camera.position.addScaledVector(side, 0.022 * w * s + 0.012 * amount * n(0.4, 3));
  camera.position.y += -0.026 * w * s2 + 9e-3 * amount * Math.sin(T * 1.45) + 0.012 * amount * n(0.33, 13);
  camera.rotateY(k * (n(0.37, 31) * 0.55 + n(1.15, 37) * 0.22 + 0.3 * w * s));
  camera.rotateX(k * (n(0.31, 51) * 0.45 + n(1.05, 57) * 0.2 + 0.32 * w * s2));
  camera.rotateZ(k * (n(0.26, 71) * 0.5 - 0.42 * w * s) - clamp3(lean, -1.5, 1.5) * 0.02);
}

// src/roam.js
var Y3 = V3(0, 1, 0);

var minY = (x, z) => groundY(x, z) + 0.28;
var SHOTS = [
  { dur: 9, f: (k) => ({ pos: V3(lerp2(1.5, 0.5, k), lerp2(0.75, 1.5, k), lerp2(16.5, 13.6, k)), tgt: V3(lerp2(-4.3, -4.1, k), lerp2(3.9, 4.2, k), 0), fov: 50, ap: 0.8, rack: [[0, 2.2], [2.6, 14.5]] }) },
  { dur: 7, f: (k) => {
    const p = V3(lerp2(-3.1, -3.5, k), lerp2(2.7, 3, k), lerp2(5.6, 5, k));
    return { pos: p, tgt: p.clone().addScaledVector(V3(LOGO_DIR.x + 0.16, LOGO_DIR.y - 0.03, LOGO_DIR.z), 10), fov: 34, ap: 0.8, rack: [[0, 2.4], [3.4, 150]] };
  } },
  { dur: 7, f: (k) => ({ pos: V3(lerp2(-2.6, -1, k), lerp2(0.55, 0.95, k), lerp2(4.6, 5.1, k)), tgt: V3(0.1, lerp2(0.7, 2.3, k), 0), fov: 44, ap: 0.7, rack: [[0, 1.6], [1.8, 4.7]] }) },
  { dur: 9, f: (k) => ({ pos: V3(lerp2(5.5, 0.8, k), lerp2(5.6, 2.5, k), lerp2(12.5, 14.6, k)), tgt: V3(lerp2(-1, -4.1, k), lerp2(4.2, 5, k), 0), fov: 50, ap: 0.55, rack: [[0, 13], [4, 15]] }) }
];
var INTRO = SHOTS.reduce((a, s) => a + s.dur, 0);
function createRoam({ scene, cam }) {
  const f = V3(), r = V3(), e = new Euler(0, 0, 0, "YXZ");
  const st = { pos: V3(0, 2, 14), yaw: 0, pitch: 0, vel: V3(), focus: 12, fov: 47, wantFov: 47, ap: 1, auto: false, keys: /* @__PURE__ */ new Set(), stick: [0, 0] };
  let hands = 0.35, seen = null;
  const recent = [], has = (...a) => a.some((k) => st.keys.has(k));
  const observer = createObserver({
    scene,
    camera: cam,
    rig: st,
    home: V3(0, 0, 2),
    bounds: 14,
    floor: (x, z) => minY(x, z) - 0.2,
    height: [0.8, 3.6],
    stride: 0.8,
    avoid(p, w) {
      const l = Math.hypot(p.x, p.z), R = 2.1;
      if (l < R) {
        const g = (R - l) * 2.4 / (l || 1);
        w.x += p.x * g;
        w.z += p.z * g;
      }
    }
  });
  const wide = (a, v) => a < 1.35 ? Math.min(84, v * lerp2(1.75, 1, clamp2((a - 0.45) / 0.9))) : v;
  return {
    st,
    observer,
    intro(T, aspect2) {
      let t = Math.min(T, INTRO - 1e-3), i = 0;
      while (t > SHOTS[i].dur) t -= SHOTS[i++].dur;
      const d = SHOTS[i].f(smooth(0, 1, t / SHOTS[i].dur) * 0.6 + t / SHOTS[i].dur * 0.4);
      if (aspect2 < 1 && (i === 0 || i === 3)) {
        d.pos.set(lerp2(9.6, 9, t / SHOTS[i].dur), lerp2(1.2, 1.8, t / SHOTS[i].dur), lerp2(13, 12.3, t / SHOTS[i].dur));
        d.tgt.set(-0.9, 4.6, 0.7);
      }
      d.pos.y = Math.max(d.pos.y, minY(d.pos.x, d.pos.z));
      cam.aspect = aspect2;
      cam.fov = wide(aspect2, d.fov);
      cam.position.copy(d.pos);
      cam.up.copy(Y3);
      cam.lookAt(d.tgt);
      e.setFromQuaternion(cam.quaternion);
      st.pos.copy(d.pos);
      st.yaw = e.y;
      st.pitch = e.x;
      st.fov = st.wantFov = cam.fov;
      st.vel.set(0, 0, 0);
      headmount(cam, T, 0.7);
      cam.updateProjectionMatrix();
      cam.updateMatrixWorld(true);
      let j = 0;
      d.rack.forEach((q, n) => {
        if (t >= q[0]) j = n;
      });
      let fo = d.rack[j][1];
      if (j) fo = 1 / lerp2(1 / d.rack[j - 1][1], 1 / fo, smooth(0, 1, (t - d.rack[j][0]) / 1.5));
      st.focus = fo;
      return { focus: fo, aperture: d.ap * 0.72 * st.ap };
    },
    look(dx, dy) {
      st.yaw -= dx;
      st.pitch = clamp2(st.pitch - dy, -1.35, 1.35);
    },
    // drag right looks right
    zoom(k) {
      st.wantFov = clamp2(st.wantFov * k, 5, 78);
    },
    iris(k) {
      st.ap = clamp2(st.ap * k, 0.08, 3.2);
    },
    setAuto(on) {
      if (on === st.auto) return;
      st.auto = on;
      recent.length = 0;
      seen = null;
      if (on) observer.begin();
      else st.wantFov = Math.max(st.fov, 30);
    },
    sight(d) {
      if (d === null || st.auto) return;
      recent.push(d);
      if (recent.length > 5) recent.shift();
      seen = [...recent].sort((a, b) => a - b)[recent.length >> 1];
    },
    update(T, dt, aspect2) {
      if (st.auto) observer.move(dt, T, aspect2);
      else {
        st.fov += (st.wantFov - st.fov) * (1 - Math.exp(-dt * 5));
        f.set(-Math.sin(st.yaw) * Math.cos(st.pitch), Math.sin(st.pitch), -Math.cos(st.yaw) * Math.cos(st.pitch));
        r.crossVectors(f, Y3).normalize();
        const w = V3().addScaledVector(f, (has("KeyW", "ArrowUp") ? 1 : 0) - (has("KeyS", "ArrowDown") ? 1 : 0) - st.stick[1]).addScaledVector(r, (has("KeyD", "ArrowRight") ? 1 : 0) - (has("KeyA", "ArrowLeft") ? 1 : 0) + st.stick[0]);
        w.y += (has("KeyE", "Space") ? 1 : 0) - (has("KeyQ", "KeyC") ? 1 : 0);
        if (w.lengthSq() > 1) w.normalize();
        st.vel.lerp(w.multiplyScalar(has("ShiftLeft", "ShiftRight") ? 9 : 3.6), 1 - Math.exp(-dt * 3.4));
        st.pos.addScaledVector(st.vel, dt);
        if (seen !== null) st.focus = 1 / lerp2(1 / st.focus, 1 / clamp2(seen, 0.5, 160), 1 - Math.exp(-dt * 5));
      }
      const p = st.pos, R = Math.hypot(p.x, p.z), l = R || 1;
      if (R > 32) {
        p.x *= 32 / R;
        p.z *= 32 / R;
      }
      if (R < 0.95 && p.y < 2.8) {
        p.x *= 0.95 / l;
        p.z *= 0.95 / l;
      }
      p.y = clamp2(p.y, minY(p.x, p.z), 18);
      cam.position.copy(p);
      cam.quaternion.setFromEuler(e.set(st.pitch, st.yaw, 0));
      cam.aspect = aspect2;
      cam.fov = st.fov;
      hands += ((st.auto ? 1 : 0.35) - hands) * (1 - Math.exp(-dt * 1.2));
      headmount(cam, T, hands, st.auto ? observer.gait : { phase: T * 5, pace: Math.min(1, Math.hypot(st.vel.x, st.vel.z) * 0.25) });
      cam.updateProjectionMatrix();
      cam.updateMatrixWorld(true);
      return { focus: st.focus, aperture: 0.6 * st.ap * clamp2(Math.sqrt(45 / st.fov), 0.85, 1.6) };
    }
  };
}

/** The whole world, ready to be drawn by somebody else's lens. */
export async function createCherry(renderer, quality) {
  const scene = new Scene(), air = new Scene(), cam = new PerspectiveCamera(47, 1, 0.12, 2400);
  scene.fog = new Fog(new Color(0.05, 0.012, 0.115), 13, 120);
  const sky = buildSky(renderer, air, quality);
  const day = new DirectionalLight(SUN_COL, SUN_I); day.position.copy(SUN).multiplyScalar(45); air.add(day);
  buildLight(scene, quality);
  const glow = new HemisphereLight(0xc79bff, 0x5a2140, 0); scene.add(glow); // starlight on the night side, only seen from space
  const tree = growTree(quality), bounce = createBounce(tree.sites, groundY, DIRT, new Color(1, 0.36, 0.68));
  buildGround(scene, bounce, quality);
  const boughs = buildTree(scene, tree, bounce, quality);
  await sky.ready;
  return { scene, air, cam, U, groundY, starDir: LOGO_DIR, roam: createRoam({ scene, cam }), eye: createEye(renderer),
    /** k: 1 on the ground, 0 out in space. curve: 1 / radius of the planet right now */
    update(T, k, curve, star) {
      if (star) { const s = scene.getObjectByName("sun"); s.position.copy(star).lerp(SUN, k).normalize().multiplyScalar(45).add(s.target.position); }
      boughs.thin(k > 0 ? 1 : 0.1);
      U.uTime.value = T; U.uAir.value = k; U.uCurve.value = curve; sky.wool.opacity = k;
      scene.fog.near = 13 + (1 - k) * 4000; scene.fog.far = 120 + (1 - k) * 40000; glow.intensity = 0.9 * (1 - k);
      if (k > 0) sky.update(T);
      sky.follow(cam);
    } };
}
export { installSoftShadows, groundY };
