// Unified WebGL2 multi-pass PostFX pipeline (ink outlines, DOF, bloom, grade, split-tone, vignette, grain).
import { useFrame, useThree } from "@react-three/fiber";
import React, { useEffect, useMemo, useRef } from "react";
import { useCurrentFrame } from "remotion";
import * as THREE from "three";
import type { PostSettings } from "../core/moods.ts";

export type { PostSettings };
export type DeepPartial<T> = { [K in keyof T]?: T[K] extends object ? Partial<T[K]> : T[K] };

export const defaultPost: PostSettings = {
  outline: { enabled: true, color: "#17111c", widthPx: 4.0, depthThreshold: 0.04, normalThreshold: 0.28, strength: 0.95, fadeNear: 25, fadeFar: 160, farWidth: 0.55, farOpacity: 0.55, wobble: 0.35 },
  dof: { enabled: true, focusDistance: 8, focusRange: 30, maxBlurPx: 7 },
  bloom: { enabled: true, threshold: 1.0, strength: 1.3, radiusPx: 90, scatter: 0.72, tint: "#ffe2b8" },
  grade: { exposure: 0.05, contrast: 1.2, saturation: 1.24, lift: "#100a18", gamma: "#818080", gain: "#fffcf6", shadowTint: "#4e3a96", highlightTint: "#ffdca0", splitAmount: 0.1, sharpen: 0.4 },
  vignette: { amount: 0.28, softness: 0.8, color: "#4a3050" },
  grain: 0.35,
};

export const withPost = (o: DeepPartial<PostSettings>, base: PostSettings = defaultPost): PostSettings => ({
  outline: { ...base.outline, ...(o.outline ?? {}) },
  dof: { ...base.dof, ...(o.dof ?? {}) },
  bloom: { ...base.bloom, ...(o.bloom ?? {}) },
  grade: { ...base.grade, ...(o.grade ?? {}) },
  vignette: { ...base.vignette, ...(o.vignette ?? {}) },
  grain: o.grain ?? base.grain,
});

export const postLooks = {
  day: defaultPost,
  night: withPost({ bloom: { strength: 1.6, radiusPx: 110, tint: "#ffd09a" }, grade: { exposure: 0.12, contrast: 1.22, saturation: 1.16, lift: "#0a0c2a", gamma: "#7c7f90", gain: "#f6f6ff", shadowTint: "#3440b4", highlightTint: "#ffc070", splitAmount: 0.2 }, vignette: { amount: 0.42, softness: 0.85, color: "#141850" } }),
  storm: withPost({ dof: { maxBlurPx: 5 }, bloom: { strength: 1.4, radiusPx: 100, tint: "#d8e0ff" }, grade: { exposure: 0.05, contrast: 1.3, saturation: 1.2, lift: "#080a26", gamma: "#787b92", gain: "#eef0ff", shadowTint: "#3038b0", highlightTint: "#c8d8ff", splitAmount: 0.18 }, vignette: { amount: 0.5, softness: 0.85, color: "#101444" } }),
  dawn: withPost({ bloom: { threshold: 0.9, strength: 1.4, radiusPx: 140, tint: "#ffc8a0" }, grade: { exposure: 0.1, contrast: 1.15, saturation: 1.2, lift: "#1a0a1e", gamma: "#848080", gain: "#fff2e6", shadowTint: "#7a3a8e", highlightTint: "#ffb48a", splitAmount: 0.18 }, vignette: { amount: 0.3, softness: 0.8, color: "#5a2a50" } }),
  interior: withPost({ dof: { focusRange: 6, maxBlurPx: 10 }, bloom: { threshold: 0.95, strength: 1.5, radiusPx: 100, tint: "#ffcf90" }, grade: { exposure: 0.08, contrast: 1.2, saturation: 1.15, lift: "#160a18", gamma: "#838080", gain: "#fff4e4", shadowTint: "#5a2e7a", highlightTint: "#ffc878", splitAmount: 0.16 }, vignette: { amount: 0.4, softness: 0.85, color: "#2a1630" } }),
  goldenHour: withPost({ bloom: { threshold: 0.85, strength: 1.55, radiusPx: 130, tint: "#ffb86b" }, grade: { exposure: 0.14, contrast: 1.22, saturation: 1.3, lift: "#1c0e14", gamma: "#867c76", gain: "#fff3df", shadowTint: "#6b325c", highlightTint: "#ffae5c", splitAmount: 0.22 }, vignette: { amount: 0.34, softness: 0.82, color: "#4a2232" } }),
  cyberNeon: withPost({ bloom: { threshold: 0.78, strength: 1.85, radiusPx: 120, tint: "#7de2ff" }, grade: { exposure: 0.1, contrast: 1.32, saturation: 1.38, lift: "#080922", gamma: "#767a94", gain: "#f0f9ff", shadowTint: "#2835c8", highlightTint: "#ff5cb8", splitAmount: 0.28 }, vignette: { amount: 0.48, softness: 0.82, color: "#0b0e36" } }),
  noir: withPost({ bloom: { threshold: 1.05, strength: 0.95, radiusPx: 85, tint: "#e6ecf5" }, grade: { exposure: 0.02, contrast: 1.42, saturation: 0.14, lift: "#06070a", gamma: "#787878", gain: "#ffffff", shadowTint: "#202430", highlightTint: "#e8ecf2", splitAmount: 0.08, sharpen: 0.55 }, vignette: { amount: 0.58, softness: 0.78, color: "#050608" } }),
  pastelDream: withPost({ bloom: { threshold: 0.88, strength: 1.4, radiusPx: 135, tint: "#ffe0f0" }, grade: { exposure: 0.16, contrast: 1.06, saturation: 1.18, lift: "#1e1628", gamma: "#8a8690", gain: "#fffaff", shadowTint: "#7b62a8", highlightTint: "#ffd6ec", splitAmount: 0.18 }, vignette: { amount: 0.2, softness: 0.9, color: "#6a4c78" } }),
  animeAction: withPost({ outline: { widthPx: 4.8, strength: 1.0 }, bloom: { threshold: 0.9, strength: 1.65, radiusPx: 105, tint: "#ffe4a0" }, grade: { exposure: 0.12, contrast: 1.34, saturation: 1.36, lift: "#0e0818", gamma: "#807e84", gain: "#ffffff", shadowTint: "#3a2c8c", highlightTint: "#ffd066", splitAmount: 0.2, sharpen: 0.55 }, vignette: { amount: 0.38, softness: 0.78, color: "#1c1230" } }),
  documentary: withPost({ dof: { focusRange: 40, maxBlurPx: 4 }, bloom: { threshold: 1.15, strength: 0.8, radiusPx: 70, tint: "#fff4e0" }, grade: { exposure: 0.06, contrast: 1.14, saturation: 0.96, lift: "#0f1014", gamma: "#808080", gain: "#fcfbf7", shadowTint: "#2c3a4c", highlightTint: "#e8d6bc", splitAmount: 0.12, sharpen: 0.45 }, vignette: { amount: 0.24, softness: 0.86, color: "#181c22" } }),
};

const FULLSCREEN_VERT = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const DEPTH_HELPERS = /* glsl */ `
uniform float uNear;
uniform float uFar;
uniform float uPersp;
float viewDist(float d) {
  if (uPersp > 0.5) return (uNear * uFar) / ((uFar - uNear) * d - uFar) * -1.0;
  return uNear + d * (uFar - uNear);
}`;

const EDGE_FRAG = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform sampler2D tNormal;
uniform sampler2D tDepth;
uniform vec2 uTexel;
uniform float uDepthThr;
uniform float uNormalThr;
uniform float uJump;
uniform float uIdEdge;
uniform float uFadeNear;
uniform float uFadeFar;
${DEPTH_HELPERS}
float invZ(vec2 uv) { float d = texture2D(tDepth, uv).x; return d >= 0.999999 ? 0.0 : 1.0 / max(viewDist(d), 1e-4); }
vec4 nrm(vec2 uv) { vec4 n = texture2D(tNormal, uv); return vec4(n.xyz * 2.0 - 1.0, n.a); }
void main() {
  float wc = invZ(vUv);
  vec4 nc = nrm(vUv);
  float edge = 0.0;
  if (nc.a > 0.5 && wc > 0.0) {
    vec2 dirs[4];
    dirs[0] = vec2(1.0, 0.0); dirs[1] = vec2(0.0, 1.0); dirs[2] = vec2(1.0, 1.0); dirs[3] = vec2(1.0, -1.0);
    float dEdge = 0.0;
    for (int i = 0; i < 4; i++) {
      vec2 o = dirs[i] * uTexel;
      float wa = invZ(vUv + o);
      float wb = invZ(vUv - o);
      float lap = (2.0 * wc - wa - wb) / wc;
      float jump = max(wc - wa, wc - wb) / wc * uJump;
      dEdge = max(dEdge, ((i >= 2) ? 0.85 : 1.0) * max(lap * 0.5, jump));
    }
    float depthEdge = smoothstep(uDepthThr, uDepthThr * 1.8, dEdge);
    float nEdge = 0.0;
    vec2 offs[2]; offs[0] = vec2(1.0, 0.0); offs[1] = vec2(0.0, 1.0);
    for (int i = 0; i < 2; i++) {
      vec2 uv2 = vUv + offs[i] * uTexel;
      vec4 nb = nrm(uv2);
      if (nb.a < 0.5) continue;
      float wb = invZ(uv2);
      nEdge = max(nEdge, (1.0 - dot(normalize(nc.xyz), normalize(nb.xyz))) * (1.0 - smoothstep(0.03, 0.12, abs(wb - wc) / wc)));
    }
    edge = max(depthEdge, smoothstep(uNormalThr, uNormalThr * 1.6 + 0.02, nEdge));
    if (uIdEdge > 0.0) {
      vec2 io[4]; io[0] = vec2(1.0, 0.0); io[1] = vec2(-1.0, 0.0); io[2] = vec2(0.0, 1.0); io[3] = vec2(0.0, -1.0);
      float idE = 0.0;
      for (int i = 0; i < 4; i++) {
        vec2 uv2 = vUv + io[i] * uTexel;
        vec4 nb = nrm(uv2);
        if (nb.a < 0.5 || abs(nb.a - nc.a) < 0.002) continue;
        if (invZ(uv2) <= wc * 1.0005) idE = 1.0;
      }
      edge = max(edge, idE * uIdEdge);
    }
  }
  float dist = wc > 0.0 ? 1.0 / wc : uFar;
  gl_FragColor = vec4(edge, smoothstep(uFadeNear, uFadeFar, dist), 0.0, 1.0);
}`;

const INK_FRAG = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform sampler2D tScene; uniform sampler2D tEdge; uniform sampler2D tDepth; uniform sampler2D tBloom;
uniform vec2 uTexel; uniform float uOutline; uniform vec3 uInk; uniform float uWidth; uniform float uStrength;
uniform float uFarWidth; uniform float uFarOpacity; uniform float uDof; uniform float uFocus; uniform float uFocusRange;
uniform float uMaxBlur; uniform float uBloom; uniform vec3 uBloomTint; uniform float uExposure; uniform float uContrast;
uniform float uSaturation; uniform vec3 uLift; uniform vec3 uGamma; uniform vec3 uGain; uniform vec3 uShadowTint;
uniform vec3 uHighTint; uniform float uSplit; uniform float uWobble; uniform float uSharpen; uniform vec2 uRes;
uniform float uSS; uniform float uSSOff;
${DEPTH_HELPERS}
const int MAXI = 9;
float hash12(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float vnoise(vec2 p) { vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f); return mix(mix(hash12(i), hash12(i + vec2(1, 0)), u.x), mix(hash12(i + vec2(0, 1)), hash12(i + vec2(1, 1)), u.x), u.y); }
float luma(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
vec3 toSRGB(vec3 c) { c = max(c, vec3(0.0)); return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), c)); }
vec3 shoulder(vec3 x) { vec3 t = max(x - 0.8, 0.0); return mix(x, 0.8 + 0.2 * (1.0 - exp(-t / 0.2)), step(0.8, x)); }
float uLiq = 0.0;
vec3 grade(vec3 c) {
  c *= exp2(uExposure);
  float M = max(c.r, max(c.g, c.b));
  float Ms = shoulder(vec3(M)).x;
  vec3 hue = c * ((M > 1e-5) ? Ms / M : 1.0);
  c = toSRGB(mix(hue, vec3(Ms) * vec3(1.0, 0.97, 0.9), clamp((M - 1.0) / 3.0, 0.0, 0.75)));
  float Lc = clamp(luma(c), 0.0, 1.0);
  float Lt = clamp(mix((Lc - 0.46) * uContrast + 0.46, Lc * Lc * (3.0 - 2.0 * Lc), clamp((uContrast - 1.0) * 0.8, 0.0, 0.6)), 0.0, 1.0);
  c = clamp(mix(c * (Lt / max(Lc, 1e-4)), c + (Lt - Lc), 0.5), 0.0, 1.0);
  c = clamp(c * uGain + uLift * (1.0 - 0.88 * uLiq) * (1.0 - c), 0.0, 1.0);
  c = pow(c, log(vec3(0.5)) / log(clamp(uGamma, vec3(0.02), vec3(0.98))));
  c = mix(vec3(luma(c)), c, uSaturation);
  float l3 = clamp(luma(c), 0.0, 1.0);
  c += (uShadowTint - luma(uShadowTint)) * uSplit * (1.0 - smoothstep(0.05, 0.5, l3));
  c += (uHighTint - luma(uHighTint)) * uSplit * smoothstep(0.55, 1.0, l3);
  return clamp(c, 0.0, 1.0);
}
void main() {
  vec4 scene0 = texture2D(tScene, vUv);
  vec3 col = scene0.rgb;
  uLiq = clamp((1.0 - scene0.a) / 0.6, 0.0, 1.0) * step(0.2, scene0.a);
  if (uSharpen > 0.0) {
    vec3 b = (texture2D(tScene, vUv + vec2(2.5, 0.0) * uTexel).rgb + texture2D(tScene, vUv + vec2(-2.5, 0.0) * uTexel).rgb +
              texture2D(tScene, vUv + vec2(0.0, 2.5) * uTexel).rgb + texture2D(tScene, vUv + vec2(0.0, -2.5) * uTexel).rgb +
              texture2D(tScene, vUv + vec2(1.8, 1.8) * uTexel).rgb + texture2D(tScene, vUv + vec2(-1.8, 1.8) * uTexel).rgb +
              texture2D(tScene, vUv + vec2(1.8, -1.8) * uTexel).rgb + texture2D(tScene, vUv + vec2(-1.8, -1.8) * uTexel).rgb) / 8.0;
    col *= clamp(1.0 + uSharpen * (luma(col) - luma(b)) / max(luma(b) + 0.05, 1e-3), 0.6, 1.6);
  }
  if (uBloom > 0.0) col += texture2D(tBloom, vUv).rgb * uBloom * uBloomTint;
  col = grade(col);
  if (uOutline > 0.5) {
    float ink = 0.0;
    vec2 px = vUv * vec2(1080.0, 1080.0 * uRes.y / uRes.x);
    float wMax = uWidth * (1.0 + uWobble * (vnoise(px / 46.0) * 0.65 + vnoise(px / 13.0 + 7.3) * 0.35 - 0.5) * 1.3);
    float dMax = wMax * 0.5 + 0.75;
    for (int y = -MAXI; y <= MAXI; y++) {
      for (int x = -MAXI; x <= MAXI; x++) {
        vec2 o = (vec2(float(x), float(y)) + uSSOff) / uSS;
        float d = length(o);
        if (d > dMax) continue;
        vec4 e = texture2D(tEdge, vUv + o * uTexel);
        if (e.r <= 0.001) continue;
        float w = wMax * mix(1.0, uFarWidth, e.g);
        ink = max(ink, clamp(w * 0.5 - d + 0.5, 0.0, 1.0) * e.r * mix(1.0, uFarOpacity, e.g));
      }
    }
    col = mix(col, uInk, clamp(ink * uStrength, 0.0, 1.0));
  }
  float coc = 0.0;
  if (uDof > 0.5) {
    float d = texture2D(tDepth, vUv).x;
    float z = d >= 0.999999 ? 1e6 : viewDist(d);
    float f = max(uFocus, 0.01);
    float norm = 1.0 - f / (f + max(uFocusRange, 0.01));
    float c = (1.0 - f / max(z, 0.001)) / max(norm, 1e-3);
    coc = clamp(sign(c) * max(abs(c) - 0.06, 0.0) / 0.94, -1.6, 1.0) * uMaxBlur;
  }
  gl_FragColor = vec4(col, coc);
}`;

const DOF_TAP_COUNT = 64;
const dofTaps = (n = DOF_TAP_COUNT) =>
  Array.from({ length: n }, (_, i) => {
    const rad = Math.sqrt((i + 0.5) / n);
    const ang = i * 2.399963229728653;
    return new THREE.Vector3(rad * Math.cos(ang), rad * Math.sin(ang), rad);
  });

const DOF_FRAG = /* glsl */ `
precision highp float;
varying vec2 vUv; uniform sampler2D tColor; uniform vec2 uTexel; uniform float uMaxBlur; uniform vec3 uTaps[${DOF_TAP_COUNT}];
float reach(float radius, float dist) { return clamp(radius - dist + 1.0, 0.0, 1.0); }
void main() {
  vec4 here = texture2D(tColor, vUv);
  float hereBlur = abs(here.a);
  float hereW = 1.0 / max(hereBlur * hereBlur, 1.0);
  vec3 sum = here.rgb * hereW; float wsum = hereW;
  for (int k = 0; k < ${DOF_TAP_COUNT}; k++) {
    vec3 tap = uTaps[k];
    float dist = tap.z * uMaxBlur;
    vec4 nb = texture2D(tColor, vUv + tap.xy * uMaxBlur * uTexel);
    float nbBlur = abs(nb.a);
    float w = reach(nb.a > here.a ? min(nbBlur, hereBlur) : nbBlur, dist) / max(nbBlur * nbBlur, 1.0);
    sum += nb.rgb * w; wsum += w;
  }
  gl_FragColor = vec4(sum / wsum, here.a);
}`;

const BLOOM_PREFILTER_FRAG = /* glsl */ `
precision highp float;
varying vec2 vUv; uniform sampler2D tSrc; uniform vec2 uTexel; uniform float uThreshold; uniform float uKnee;
vec3 tap(vec2 o) { return texture2D(tSrc, vUv + o * uTexel).rgb; }
void main() {
  vec3 a = tap(vec2(-2,-2)), b = tap(vec2(0,-2)), c = tap(vec2(2,-2)), d = tap(vec2(-1,-1)), e = tap(vec2(1,-1));
  vec3 f = tap(vec2(-2,0)), g = tap(vec2(0,0)), h = tap(vec2(2,0)), i = tap(vec2(-1,1)), j = tap(vec2(1,1));
  vec3 k = tap(vec2(-2,2)), l = tap(vec2(0,2)), m = tap(vec2(2,2));
  vec3 col = (d+e+i+j)*0.125 + (a+b+f+g+b+c+g+h+f+g+k+l+g+h+l+m)*0.03125;
  float br = max(col.r, max(col.g, col.b));
  float soft = clamp(br - uThreshold + uKnee, 0.0, 2.0 * uKnee);
  col *= max(soft * soft / (4.0 * uKnee + 1e-4), br - uThreshold) / max(br, 1e-4);
  gl_FragColor = vec4(min(col, vec3(40.0)), 1.0);
}`;

const DOWN_FRAG = /* glsl */ `
precision highp float;
varying vec2 vUv; uniform sampler2D tSrc; uniform vec2 uTexel;
vec3 tap(vec2 o) { return texture2D(tSrc, vUv + o * uTexel).rgb; }
void main() {
  vec3 a = tap(vec2(-2,-2)), b = tap(vec2(0,-2)), c = tap(vec2(2,-2)), d = tap(vec2(-1,-1)), e = tap(vec2(1,-1));
  vec3 f = tap(vec2(-2,0)), g = tap(vec2(0,0)), h = tap(vec2(2,0)), i = tap(vec2(-1,1)), j = tap(vec2(1,1));
  vec3 k = tap(vec2(-2,2)), l = tap(vec2(0,2)), m = tap(vec2(2,2));
  gl_FragColor = vec4((d+e+i+j)*0.125 + (a+b+f+g+b+c+g+h+f+g+k+l+g+h+l+m)*0.03125, 1.0);
}`;

const UP_FRAG = /* glsl */ `
precision highp float;
varying vec2 vUv; uniform sampler2D tLow; uniform sampler2D tHigh; uniform vec2 uTexel; uniform float uScatter;
vec3 tap(vec2 o) { return texture2D(tLow, vUv + o * uTexel).rgb; }
void main() {
  vec3 s = (tap(vec2(-1,-1))+tap(vec2(1,-1))+tap(vec2(-1,1))+tap(vec2(1,1)) + 2.0*(tap(vec2(0,-1))+tap(vec2(0,1))+tap(vec2(-1,0))+tap(vec2(1,0))) + 4.0*tap(vec2(0))) / 16.0;
  gl_FragColor = vec4(mix(texture2D(tHigh, vUv).rgb, s, uScatter), 1.0);
}`;

const FINAL_FRAG = /* glsl */ `
precision highp float;
varying vec2 vUv; uniform sampler2D tColor; uniform float uVigAmount; uniform float uVigSoft; uniform vec3 uVigColor;
uniform float uGrain; uniform float uFrame; uniform vec2 uRes;
float luma(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
float hash12(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float vnoise(vec2 p) { vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f); return mix(mix(hash12(i), hash12(i + vec2(1,0)), u.x), mix(hash12(i + vec2(0,1)), hash12(i + vec2(1,1)), u.x), u.y); }
float fbm(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { s += a * vnoise(p); p = p * 2.03 + 17.1; a *= 0.5; } return s; }
void main() {
  vec3 c = texture2D(tColor, vUv).rgb;
  float rr = length((vUv - 0.5) * 2.0) / 1.41421;
  c = mix(c, c * uVigColor, smoothstep(1.0 - clamp(uVigSoft, 0.05, 1.0), 1.0, rr) * uVigAmount);
  if (uGrain > 0.0) {
    vec2 px = vUv * vec2(1080.0, 1080.0 * uRes.y / uRes.x);
    float paper = fbm(px / 7.0) - 0.5 + 0.6 * (fbm(px / 38.0 + 3.7) - 0.5);
    float g = hash12(floor(vUv * uRes) + fract(uFrame * 0.6180339) * 913.0) - 0.5;
    c += (paper * 0.07 + g * 0.03) * uGrain * (1.0 - abs(luma(c) - 0.5) * 1.3);
  }
  c += (hash12(gl_FragCoord.xy + uFrame * 7.0) - 0.5) / 255.0;
  gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
}`;

const FLAT_NORMAL_FRAG = /* glsl */ `void main() { gl_FragColor = vec4(0.5, 0.5, 1.0, 1.0); }`;
const BLOOM_LEVELS = 7;
const HIDDEN_MAT = new THREE.MeshBasicMaterial({ visible: false });

export const hexToRgb = (hex: string): [number, number, number] => {
  const h = hex.trim();
  if (/^#([0-9a-f]{3}){1,2}$/i.test(h)) {
    let s = h.slice(1);
    if (s.length === 3) s = s.split("").map((x) => x + x).join("");
    return [parseInt(s.slice(0, 2), 16) / 255, parseInt(s.slice(2, 4), 16) / 255, parseInt(s.slice(4, 6), 16) / 255];
  }
  const c = new THREE.Color().setStyle(h, THREE.SRGBColorSpace);
  const t = { r: 0, g: 0, b: 0 };
  c.getRGB(t, THREE.SRGBColorSpace);
  return [t.r, t.g, t.b];
};
const v3 = (a: [number, number, number]) => new THREE.Vector3(a[0], a[1], a[2]);
const mkMat = (frag: string, uniforms: Record<string, THREE.IUniform>) =>
  new THREE.ShaderMaterial({ vertexShader: FULLSCREEN_VERT, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false, toneMapped: false });
const halfRT = (w: number, h: number, opts: Partial<THREE.RenderTargetOptions> = {}) =>
  new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, stencilBuffer: false, ...opts });

export class PostPipeline {
  w = 0; h = 0; ss = 2;
  sceneRT!: THREE.WebGLRenderTarget; normalRT!: THREE.WebGLRenderTarget; edgeRT!: THREE.WebGLRenderTarget;
  inkRT!: THREE.WebGLRenderTarget; dofRT!: THREE.WebGLRenderTarget;
  down: THREE.WebGLRenderTarget[] = []; up: THREE.WebGLRenderTarget[] = [];
  quadScene = new THREE.Scene(); quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad: THREE.Mesh;
  edgeMat: THREE.ShaderMaterial; inkMat: THREE.ShaderMaterial; dofMat: THREE.ShaderMaterial;
  preMat: THREE.ShaderMaterial; downMat: THREE.ShaderMaterial; upMat: THREE.ShaderMaterial; finalMat: THREE.ShaderMaterial;
  normalMats = new Map<number, THREE.MeshNormalMaterial>();
  idMats = new Map<string, THREE.MeshNormalMaterial>();
  clothMats = new Map<number, THREE.MeshBasicMaterial>();
  flatMats = new WeakMap<THREE.ShaderMaterial, THREE.ShaderMaterial>();
  black = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);

  constructor() {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
    this.quad = new THREE.Mesh(geo);
    this.quad.frustumCulled = false;
    this.quadScene.add(this.quad);
    this.black.needsUpdate = true;
    const depthU = () => ({ uNear: { value: 0.1 }, uFar: { value: 1000 }, uPersp: { value: 1 } });
    this.edgeMat = mkMat(EDGE_FRAG, { tNormal: { value: null }, tDepth: { value: null }, uTexel: { value: new THREE.Vector2() }, uDepthThr: { value: 0.05 }, uNormalThr: { value: 0.3 }, uJump: { value: 1 }, uIdEdge: { value: 0 }, uFadeNear: { value: 20 }, uFadeFar: { value: 150 }, ...depthU() });
    this.inkMat = mkMat(INK_FRAG, {
      tScene: { value: null }, tEdge: { value: null }, tDepth: { value: null }, tBloom: { value: this.black },
      uTexel: { value: new THREE.Vector2() }, uOutline: { value: 1 }, uInk: { value: new THREE.Vector3() }, uWidth: { value: 2.5 },
      uStrength: { value: 1 }, uFarWidth: { value: 0.5 }, uFarOpacity: { value: 0.45 }, uDof: { value: 1 }, uFocus: { value: 8 },
      uFocusRange: { value: 20 }, uMaxBlur: { value: 10 }, uBloom: { value: 0 }, uBloomTint: { value: new THREE.Vector3(1, 1, 1) },
      uExposure: { value: 0 }, uContrast: { value: 1 }, uSaturation: { value: 1 }, uLift: { value: new THREE.Vector3() },
      uGamma: { value: new THREE.Vector3(0.5, 0.5, 0.5) }, uGain: { value: new THREE.Vector3(1, 1, 1) },
      uShadowTint: { value: new THREE.Vector3(0.5, 0.5, 0.5) }, uHighTint: { value: new THREE.Vector3(0.5, 0.5, 0.5) },
      uSplit: { value: 0 }, uWobble: { value: 0.35 }, uSS: { value: 2 }, uSSOff: { value: 0.5 }, uSharpen: { value: 0 }, uRes: { value: new THREE.Vector2(1080, 1920) }, ...depthU(),
    });
    this.dofMat = mkMat(DOF_FRAG, { tColor: { value: null }, uTexel: { value: new THREE.Vector2() }, uMaxBlur: { value: 10 }, uTaps: { value: dofTaps() } });
    this.preMat = mkMat(BLOOM_PREFILTER_FRAG, { tSrc: { value: null }, uTexel: { value: new THREE.Vector2() }, uThreshold: { value: 0.9 }, uKnee: { value: 0.3 } });
    this.downMat = mkMat(DOWN_FRAG, { tSrc: { value: null }, uTexel: { value: new THREE.Vector2() } });
    this.upMat = mkMat(UP_FRAG, { tLow: { value: null }, tHigh: { value: null }, uTexel: { value: new THREE.Vector2() }, uScatter: { value: 0.7 } });
    this.finalMat = mkMat(FINAL_FRAG, { tColor: { value: null }, uVigAmount: { value: 0 }, uVigSoft: { value: 0.5 }, uVigColor: { value: new THREE.Vector3() }, uGrain: { value: 0 }, uFrame: { value: 0 }, uRes: { value: new THREE.Vector2() } });
  }

  private alloc(w: number, h: number, ss: number) {
    if (w === this.w && h === this.h && ss === this.ss && this.sceneRT) return;
    this.ss = ss;
    this.disposeTargets();
    this.w = w; this.h = h;
    this.sceneRT = halfRT(w, h, { depthBuffer: true, samples: 4 });
    const depthTex = new THREE.DepthTexture(w * ss, h * ss, THREE.FloatType);
    this.normalRT = new THREE.WebGLRenderTarget(w * ss, h * ss, { type: THREE.UnsignedByteType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: true, depthTexture: depthTex });
    this.edgeRT = new THREE.WebGLRenderTarget(w * ss, h * ss, { type: THREE.UnsignedByteType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false });
    this.inkRT = halfRT(w, h, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    this.dofRT = halfRT(w, h);
    this.down = []; this.up = [];
    let lw = w, lh = h;
    for (let i = 0; i < BLOOM_LEVELS; i++) {
      lw = Math.max(1, Math.round(lw / 2));
      lh = Math.max(1, Math.round(lh / 2));
      this.down.push(halfRT(lw, lh));
      this.up.push(halfRT(lw, lh));
    }
  }

  private disposeTargets() {
    for (const t of [this.sceneRT, this.normalRT, this.edgeRT, this.inkRT, this.dofRT, ...this.down, ...this.up]) {
      if (!t) continue;
      t.depthTexture?.dispose();
      t.dispose();
    }
  }

  dispose() {
    this.disposeTargets();
    [this.edgeMat, this.inkMat, this.dofMat, this.preMat, this.downMat, this.upMat, this.finalMat].forEach((m) => m.dispose());
    this.normalMats.forEach((m) => m.dispose());
    this.idMats.forEach((m) => m.dispose());
    this.clothMats.forEach((m) => m.dispose());
    this.quad.geometry.dispose();
    this.black.dispose();
  }

  private blit(gl: THREE.WebGLRenderer, mat: THREE.ShaderMaterial, target: THREE.WebGLRenderTarget | null) {
    this.quad.material = mat;
    gl.setRenderTarget(target);
    gl.render(this.quadScene, this.quadCam);
  }

  private outlineMaterial(mat: THREE.Material, objId = -1, clothFlat = false): THREE.Material | null {
    if (!mat.visible || mat.transparent || !mat.depthWrite || !mat.colorWrite) return null;
    if ((mat as THREE.SpriteMaterial).isSpriteMaterial || (mat as THREE.PointsMaterial).isPointsMaterial || (mat as THREE.LineBasicMaterial).isLineBasicMaterial || (mat as THREE.RawShaderMaterial).isRawShaderMaterial) return null;
    if ((mat as THREE.MeshBasicMaterial).isMeshBasicMaterial && mat.side === THREE.BackSide) return null;
    if ((mat as THREE.ShaderMaterial).isShaderMaterial) {
      const src = mat as THREE.ShaderMaterial;
      let m = this.flatMats.get(src);
      if (!m) { m = new THREE.ShaderMaterial({ vertexShader: src.vertexShader, fragmentShader: FLAT_NORMAL_FRAG, uniforms: src.uniforms, defines: src.defines, side: src.side, glslVersion: src.glslVersion }); this.flatMats.set(src, m); }
      return m;
    }
    if (mat.alphaTest > 0 && ((mat as THREE.MeshStandardMaterial).map || (mat as THREE.MeshStandardMaterial).alphaMap)) return null;
    const flat = !!(mat as THREE.MeshStandardMaterial).flatShading;
    if (clothFlat && mat.side === THREE.DoubleSide) {
      const step = objId >= 0 ? Math.round(((objId * 0.6180339887) % 1) * 119) + 1 : 0;
      let m = this.clothMats.get(step);
      if (!m) { m = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, transparent: true, blending: THREE.NoBlending, toneMapped: false }); m.color.setRGB(0.5, 0.5, 1.0, THREE.LinearSRGBColorSpace); m.opacity = step ? 0.52 + step / 255 : 1; this.clothMats.set(step, m); }
      return m;
    }
    if (objId >= 0) {
      const step = Math.round(((objId * 0.6180339887) % 1) * 119) + 1;
      const key = `${mat.side}:${flat ? 1 : 0}:${step}`;
      let m = this.idMats.get(key);
      if (!m) { m = new THREE.MeshNormalMaterial({ side: mat.side, flatShading: flat, transparent: true, blending: THREE.NoBlending }); m.opacity = 0.52 + step / 255; this.idMats.set(key, m); }
      return m;
    }
    const key = mat.side * 2 + (flat ? 1 : 0);
    let m = this.normalMats.get(key);
    if (!m) { m = new THREE.MeshNormalMaterial({ side: mat.side, flatShading: flat }); this.normalMats.set(key, m); }
    return m;
  }

  render(gl: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera, s: PostSettings, frame: number) {
    const size = gl.getDrawingBufferSize(new THREE.Vector2());
    const w = Math.max(1, Math.floor(size.x));
    const h = Math.max(1, Math.floor(size.y));
    const ss = s.outline.supersample === 1 ? 1 : 2;
    this.alloc(w, h, ss);
    const scale = w / 1080;
    const texel = new THREE.Vector2(1 / w, 1 / h);
    const prevTarget = gl.getRenderTarget();
    const prevAutoClear = gl.autoClear;
    const prevClear = new THREE.Color();
    gl.getClearColor(prevClear);
    const prevAlpha = gl.getClearAlpha();
    const prevShadowAuto = gl.shadowMap.autoUpdate;
    gl.autoClear = true;

    gl.setRenderTarget(this.sceneRT);
    gl.clear(true, true, true);
    gl.render(scene, camera);

    const pc = camera as THREE.PerspectiveCamera;
    const near = pc.near ?? 0.1;
    const far = pc.far ?? 1000;
    const persp = pc.isPerspectiveCamera ? 1 : 0;

    if (s.outline.enabled || s.dof.enabled) {
      const swapped: { o: THREE.Mesh; m: THREE.Material | THREE.Material[] }[] = [];
      const hidden: THREE.Object3D[] = [];
      const minPx = s.outline.minPx ?? 0;
      const pxPerUnit = pc.isPerspectiveCamera ? (h / 2) / Math.tan((pc.fov * Math.PI) / 360) : 0;
      const camPos = new THREE.Vector3().setFromMatrixPosition(camera.matrixWorld);
      const tmpBox = new THREE.Box3(), tmpV = new THREE.Vector3(), tmpS = new THREE.Vector3();
      let idN = 1;
      scene.traverseVisible((o) => {
        const mesh = o as THREE.Mesh;
        if (o.userData?.outline === false || (o as THREE.Sprite).isSprite || (o as THREE.Points).isPoints || (o as THREE.Line).isLine) { hidden.push(o); return; }
        if (!mesh.isMesh) return;
        if (minPx > 0 && pxPerUnit && mesh.geometry) {
          const g = mesh.geometry as THREE.BufferGeometry & { parameters?: Record<string, number> };
          if (!g.boundingBox) g.computeBoundingBox();
          mesh.getWorldScale(tmpS);
          const sc = Math.max(Math.abs(tmpS.x), Math.abs(tmpS.y), Math.abs(tmpS.z));
          const pr = g.parameters;
          let thick: number;
          if (pr && (pr.radius !== undefined || pr.radiusTop !== undefined) && pr.tubularSegments !== undefined) thick = 2 * pr.radius * sc;
          else if (pr && pr.radiusTop !== undefined) thick = 2 * Math.max(pr.radiusTop, pr.radiusBottom ?? 0) * sc;
          else { g.boundingBox!.getSize(tmpV); thick = [tmpV.x * Math.abs(tmpS.x), tmpV.y * Math.abs(tmpS.y), tmpV.z * Math.abs(tmpS.z)].sort((a, b) => a - b)[1]; }
          tmpBox.copy(g.boundingBox!).applyMatrix4(mesh.matrixWorld);
          if ((thick / Math.max(0.05, tmpBox.distanceToPoint(camPos))) * pxPerUnit < minPx) { hidden.push(o); return; }
        }
        const m = mesh.material;
        if (Array.isArray(m)) {
          const repl = m.map((x) => this.outlineMaterial(x, -1, !!s.outline.clothFlat));
          if (repl.every((x) => x === null)) { hidden.push(o); return; }
          swapped.push({ o: mesh, m });
          mesh.material = repl.map((x) => x ?? HIDDEN_MAT);
        } else {
          const r = this.outlineMaterial(m, (s.outline.idEdges ?? 0) > 0 ? idN++ : -1, !!s.outline.clothFlat);
          if (!r) { hidden.push(o); return; }
          swapped.push({ o: mesh, m });
          mesh.material = r;
        }
      });
      hidden.forEach((o) => (o.visible = false));
      const { background: bg, fog, environment: env } = scene;
      scene.background = null; scene.fog = null;
      gl.shadowMap.autoUpdate = false;
      gl.setClearColor(0x8080ff, 0);
      gl.setRenderTarget(this.normalRT);
      gl.clear(true, true, true);
      gl.render(scene, camera);
      swapped.forEach(({ o, m }) => (o.material = m));
      hidden.forEach((o) => (o.visible = true));
      scene.background = bg; scene.fog = fog; scene.environment = env;
      gl.shadowMap.autoUpdate = prevShadowAuto;
      gl.setClearColor(prevClear, prevAlpha);
    }

    const setDepthU = (m: THREE.ShaderMaterial) => { m.uniforms.uNear.value = near; m.uniforms.uFar.value = far; m.uniforms.uPersp.value = persp; };
    if (s.outline.enabled) {
      const u = this.edgeMat.uniforms;
      u.tNormal.value = this.normalRT.texture; u.tDepth.value = this.normalRT.depthTexture;
      u.uTexel.value.set(1 / (w * ss), 1 / (h * ss));
      u.uDepthThr.value = s.outline.depthThreshold; u.uNormalThr.value = s.outline.normalThreshold;
      u.uJump.value = s.outline.jumpEdges ?? 1; u.uIdEdge.value = s.outline.idEdges ?? 0;
      u.uFadeNear.value = s.outline.fadeNear ?? 25; u.uFadeFar.value = s.outline.fadeFar ?? 160;
      setDepthU(this.edgeMat);
      this.blit(gl, this.edgeMat, this.edgeRT);
    }

    let bloomTex: THREE.Texture = this.black;
    if (s.bloom.enabled && s.bloom.strength > 0) {
      const pu = this.preMat.uniforms;
      pu.tSrc.value = this.sceneRT.texture; pu.uTexel.value.copy(texel);
      pu.uThreshold.value = s.bloom.threshold; pu.uKnee.value = Math.max(0.05, s.bloom.threshold * 0.5);
      this.blit(gl, this.preMat, this.down[0]);
      const levels = Math.max(2, Math.min(BLOOM_LEVELS, Math.ceil(Math.log2(Math.max(4, s.bloom.radiusPx * scale) / 2))));
      for (let i = 1; i < levels; i++) {
        this.downMat.uniforms.tSrc.value = this.down[i - 1].texture;
        this.downMat.uniforms.uTexel.value.set(1 / this.down[i - 1].width, 1 / this.down[i - 1].height);
        this.blit(gl, this.downMat, this.down[i]);
      }
      let low = this.down[levels - 1];
      for (let i = levels - 2; i >= 0; i--) {
        this.upMat.uniforms.tLow.value = low.texture; this.upMat.uniforms.tHigh.value = this.down[i].texture;
        this.upMat.uniforms.uTexel.value.set(1 / low.width, 1 / low.height);
        this.upMat.uniforms.uScatter.value = s.bloom.scatter ?? 0.72;
        this.blit(gl, this.upMat, this.up[i]);
        low = this.up[i];
      }
      bloomTex = low.texture;
    }

    const iu = this.inkMat.uniforms;
    const g = s.grade;
    iu.tScene.value = this.sceneRT.texture; iu.tEdge.value = this.edgeRT.texture; iu.tDepth.value = this.normalRT.depthTexture; iu.tBloom.value = bloomTex;
    iu.uTexel.value.copy(texel); iu.uOutline.value = s.outline.enabled ? 1 : 0; iu.uInk.value.copy(v3(hexToRgb(s.outline.color)));
    iu.uWidth.value = Math.min(8.5, s.outline.widthPx * scale); iu.uStrength.value = s.outline.strength;
    iu.uFarWidth.value = s.outline.farWidth ?? 0.55; iu.uFarOpacity.value = s.outline.farOpacity ?? 0.5;
    iu.uDof.value = s.dof.enabled ? 1 : 0; iu.uFocus.value = s.dof.focusDistance; iu.uFocusRange.value = s.dof.focusRange; iu.uMaxBlur.value = s.dof.maxBlurPx * scale;
    iu.uBloom.value = s.bloom.enabled ? s.bloom.strength : 0; iu.uBloomTint.value.copy(v3(hexToRgb(s.bloom.tint ?? "#ffffff")));
    iu.uExposure.value = g.exposure; iu.uContrast.value = g.contrast; iu.uSaturation.value = g.saturation;
    iu.uLift.value.copy(v3(hexToRgb(g.lift))); iu.uGamma.value.copy(v3(hexToRgb(g.gamma))); iu.uGain.value.copy(v3(hexToRgb(g.gain)));
    iu.uShadowTint.value.copy(v3(hexToRgb(g.shadowTint))); iu.uHighTint.value.copy(v3(hexToRgb(g.highlightTint)));
    iu.uSplit.value = g.splitAmount; iu.uWobble.value = s.outline.wobble ?? 0.35; iu.uSS.value = ss; iu.uSSOff.value = ss === 2 ? 0.5 : 0;
    iu.uSharpen.value = g.sharpen ?? 0; iu.uRes.value.set(w, h);
    setDepthU(this.inkMat);
    this.blit(gl, this.inkMat, this.inkRT);

    let colorTex: THREE.Texture = this.inkRT.texture;
    if (s.dof.enabled && s.dof.maxBlurPx > 0.3) {
      this.dofMat.uniforms.tColor.value = this.inkRT.texture;
      this.dofMat.uniforms.uTexel.value.copy(texel);
      this.dofMat.uniforms.uMaxBlur.value = s.dof.maxBlurPx * scale;
      this.blit(gl, this.dofMat, this.dofRT);
      colorTex = this.dofRT.texture;
    }

    const fu = this.finalMat.uniforms;
    fu.tColor.value = colorTex; fu.uVigAmount.value = s.vignette.amount; fu.uVigSoft.value = s.vignette.softness;
    fu.uVigColor.value.copy(v3(hexToRgb(s.vignette.color))); fu.uGrain.value = s.grain; fu.uFrame.value = frame; fu.uRes.value.set(w, h);
    this.blit(gl, this.finalMat, null);

    gl.setRenderTarget(prevTarget);
    gl.autoClear = prevAutoClear;
  }
}

export const PostFX: React.FC<{ settings: PostSettings }> = ({ settings }) => {
  const frame = useCurrentFrame();
  const pipeline = useMemo(() => new PostPipeline(), []);
  const sRef = useRef(settings);
  const fRef = useRef(frame);
  sRef.current = settings;
  fRef.current = frame;
  const { invalidate } = useThree();
  useEffect(() => () => pipeline.dispose(), [pipeline]);
  useEffect(() => { invalidate(); }, [settings, frame, invalidate]);
  useFrame((state) => { pipeline.render(state.gl, state.scene, state.camera, sRef.current, fRef.current); }, 1);
  return null;
};
