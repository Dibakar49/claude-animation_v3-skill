// One 3D world through one camera: PCF shadow stabilization, snapped shadow box, LookLights, LookSky, CastLight, PostFX.
import { useFrame, useThree } from "@react-three/fiber";
import { ThreeCanvas } from "@remotion/three";
import React from "react";
import * as THREE from "three";
import { moodOf, skyProps, type LookPreset, type MoodPreset } from "../core/moods.ts";
import { clamp, type Cam, type V3 } from "../core/types.ts";
import { PostFX } from "../fx/post3d.tsx";
import { SkyDome, setToonLook } from "../worlds/toon3d/materials.ts";
import { castLightRig, snapShadowCenter } from "./camera.ts";

// Patch three's screen-locked PCF dither so soft shadows never crawl across moving cameras
const IGN = "interleavedGradientNoise( gl_FragCoord.xy )";
if (THREE.ShaderChunk.shadowmap_pars_fragment.includes(IGN)) {
  (THREE.ShaderChunk as Record<string, string>).shadowmap_pars_fragment = THREE.ShaderChunk.shadowmap_pars_fragment.split(IGN).join("0.0");
}

const norm = (v: V3): V3 => {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};

export const applyToon = (look: LookPreset) => setToonLook({ ...look.toon });

export const shotLight = (mood: MoodPreset, cam: Cam, keyDir?: V3) => {
  const look = keyDir ? { ...mood, lights: { ...mood.lights, key: { ...mood.lights.key, dir: keyDir } } } : mood;
  const d = Math.hypot(cam.pos[0] - cam.look[0], cam.pos[1] - cam.look[1], cam.pos[2] - cam.look[2]);
  const extent = clamp(Math.ceil((d * 1.2 + 3) / 2) * 2, 4, 16);
  const c0: V3 = [Math.round(cam.look[0] * 2) / 2, Math.round(cam.look[1] * 2) / 2, Math.round(cam.look[2] * 2) / 2];
  return { look, center: snapShadowCenter(c0, look.lights.key.dir, extent, look.lights.key.mapSize), extent };
};

export const LookLights: React.FC<{ look: LookPreset; center?: V3; extent?: number; fog?: boolean }> = ({ look, center = [0, 0, 0], extent = 16, fog = true }) => {
  applyToon(look);
  const L = look.lights;
  const D = 60;
  const at = (d: V3): V3 => [center[0] + d[0] * D, center[1] + d[1] * D, center[2] + d[2] * D];
  const target = React.useMemo(() => new THREE.Object3D(), []);
  target.position.set(...center);
  target.updateMatrixWorld();
  const keyRef = React.useRef<THREE.DirectionalLight>(null);
  React.useLayoutEffect(() => {
    const l = keyRef.current;
    if (!l) return;
    const c = l.shadow.camera;
    c.left = -extent; c.right = extent; c.top = extent; c.bottom = -extent; c.near = 1; c.far = D * 2 + extent;
    c.updateProjectionMatrix();
  });
  return (
    <>
      <primitive object={target} />
      <hemisphereLight args={[L.hemi.sky, L.hemi.ground, L.hemi.intensity]} color={L.hemi.sky} groundColor={L.hemi.ground} intensity={L.hemi.intensity} />
      {L.key.intensity > 0.001 ? (
        <directionalLight
          ref={keyRef} position={at(norm(L.key.dir))} target={target} color={L.key.color} intensity={L.key.intensity}
          castShadow={L.key.castShadow} shadow-mapSize-width={L.key.mapSize} shadow-mapSize-height={L.key.mapSize}
          shadow-camera-left={-extent} shadow-camera-right={extent} shadow-camera-top={extent} shadow-camera-bottom={-extent}
          shadow-camera-near={1} shadow-camera-far={D * 2 + extent} shadow-bias={L.key.shadowBias} shadow-normalBias={L.key.shadowNormalBias}
        />
      ) : null}
      {L.rim.intensity > 0.001 ? <directionalLight position={at(norm(L.rim.dir))} target={target} color={L.rim.color} intensity={L.rim.intensity} /> : null}
      {L.fill.intensity > 0.001 ? <directionalLight position={at(norm(L.fill.dir))} target={target} color={L.fill.color} intensity={L.fill.intensity} /> : null}
      {fog ? <fogExp2 attach="fog" args={[look.fog.color, look.fog.density]} color={look.fog.color} density={look.fog.density} /> : null}
    </>
  );
};

export const LookSky: React.FC<{ look: LookPreset; t: number; cloudSeed?: number; cloudStyle?: "mixed" | "puffy" | "streak" }> = ({ look, t, cloudSeed, cloudStyle }) => (
  <SkyDome {...skyProps(look, t)} cloudSeed={cloudSeed} cloudStyle={cloudStyle} />
);

export const CastLight: React.FC<{ at: V3; cam: V3; mood: MoodPreset; k?: number; rimBack?: number; rimUp?: number; rimSide?: number; fillDist?: number; fillUp?: number; fillSide?: number }> = ({
  at, cam, mood, k = 1, ...o
}) => {
  const rimRef = React.useRef<THREE.PointLight>(null);
  const fillRef = React.useRef<THREE.PointLight>(null);
  useThree();
  const l = Math.hypot(cam[0] - at[0], cam[2] - at[2]) || 1;
  const s = mood.lights.key.dir[0] * -((cam[2] - at[2]) / l) + mood.lights.key.dir[2] * ((cam[0] - at[0]) / l);
  const P = castLightRig(at, cam, o, Math.abs(s) < 1e-3 ? -1 : Math.sign(s));
  useFrame(() => {
    rimRef.current?.position.set(...P.rim);
    fillRef.current?.position.set(...P.fill);
  }, 0);
  return (
    <>
      <pointLight ref={rimRef} position={P.rim} color={mood.castLight.rim.color} intensity={mood.castLight.rim.intensity * k} distance={2.4} decay={2} />
      <pointLight ref={fillRef} position={P.fill} color={mood.castLight.fill.color} intensity={mood.castLight.fill.intensity * k} distance={3.0} decay={2} />
    </>
  );
};

const CamSet: React.FC<{ cam: Cam; far: number }> = ({ cam, far }) => {
  const { camera } = useThree();
  const c = camera as THREE.PerspectiveCamera;
  c.fov = cam.fov; c.near = 0.02; c.far = far; c.position.set(...cam.pos);
  const dir = new THREE.Vector3(...cam.look).sub(c.position).normalize();
  c.up.copy(new THREE.Vector3(0, 1, 0).applyAxisAngle(dir, ((cam.roll ?? 0) * Math.PI) / 180));
  c.lookAt(...cam.look);
  c.updateProjectionMatrix();
  return null;
};
const ToonSync: React.FC<{ look: MoodPreset }> = ({ look }) => { useFrame(() => applyToon(look), 0); return null; };
const CamFill: React.FC<{ cam: Cam; color: string; intensity: number }> = ({ cam, color, intensity }) => {
  const target = React.useMemo(() => new THREE.Object3D(), []);
  target.position.set(...cam.look); target.updateMatrixWorld();
  const d = new THREE.Vector3(...cam.pos).sub(new THREE.Vector3(...cam.look));
  const side = new THREE.Vector3(0, 1, 0).cross(d).normalize();
  const p = new THREE.Vector3(...cam.pos).addScaledVector(side, d.length() * 0.3).add(new THREE.Vector3(0, d.length() * 0.35, 0));
  return <><primitive object={target} /><directionalLight position={[p.x, p.y, p.z]} target={target} color={color} intensity={intensity} /></>;
};

export type ViewProps = {
  mood: string | MoodPreset; cam: Cam; t: number; focus?: V3; blur?: number;
  exposure?: number; sky?: boolean; width?: number; height?: number; children?: React.ReactNode; style?: React.CSSProperties;
};

export const View: React.FC<ViewProps> = ({ mood: m, cam, t, focus, blur = 1.4, exposure = 0, sky = true, width = 1080, height = 1920, children, style }) => {
  const mood = typeof m === "string" ? moodOf(m) : m;
  const L = shotLight(mood, cam);
  const fd = Math.max(0.2, new THREE.Vector3(...cam.pos).distanceTo(new THREE.Vector3(...(focus ?? cam.look))));
  const P = mood.post;
  const k = width / 1080;
  const post = {
    ...P,
    outline: { ...P.outline, widthPx: P.outline.widthPx * k },
    dof: { enabled: blur > 0, focusDistance: fd, focusRange: fd * 2.2, maxBlurPx: blur * k },
    bloom: { ...P.bloom, radiusPx: P.bloom.radiusPx * k },
    grade: { ...P.grade, exposure: P.grade.exposure + exposure },
  };
  return (
    <ThreeCanvas width={width} height={height} shadows flat style={{ position: "absolute", inset: 0, ...style }}>
      <CamSet cam={cam} far={600} />
      <LookLights look={L.look} center={L.center} extent={L.extent} fog />
      <ToonSync look={L.look} />
      <CamFill cam={cam} color={mood.camFill.color} intensity={mood.camFill.intensity} />
      {sky ? <LookSky look={L.look} t={t} cloudSeed={3} /> : null}
      {children}
      <PostFX settings={post} />
    </ThreeCanvas>
  );
};
