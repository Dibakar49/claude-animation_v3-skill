// Parameterized 3D vehicles & driver/passenger interior cockpit POV rig.
import React from "react";
import type { V3 } from "../../core/types.ts";
import { ContactShadow, Label, M, boxG, coreMat, cylG, torG } from "./worldKit.tsx";

export type VehicleKind = "sedan" | "taxi" | "sports" | "truck" | "train";

export const Vehicle: React.FC<{ p: V3; r?: V3; kind?: VehicleKind; color?: string; label?: string; headlights?: boolean; wheelSpin?: number }> = ({
  p, r, kind = "sedan", color, label, headlights = true, wheelSpin = 0,
}) => {
  const isTrain = kind === "train", isTruck = kind === "truck";
  const bodyCol = color ?? (kind === "taxi" ? "#eab826" : kind === "sports" ? "#d93b32" : kind === "train" ? "#262832" : "#2f7a6d");
  const w = isTrain ? 2.5 : 1.95, l = isTrain ? 7.2 : isTruck ? 4.9 : 4.25;
  const bodyH = isTrain ? 2.4 : isTruck ? 0.95 : 0.72, wheelZ = l * 0.32, wheelR = isTrain ? 0.45 : 0.36;
  return (
    <group position={p} rotation={r}>
      <ContactShadow p={[0, 0.01, 0]} w={w * 1.15} d={l * 1.05} opacity={0.48} />
      <M g={boxG(w, bodyH, l)} p={[0, wheelR + bodyH / 2 - 0.08, 0]} c={bodyCol} tex="metal" />
      {!isTrain ? (
        <M g={boxG(w * 0.86, 0.62, isTruck ? 1.7 : 2.1)} p={[0, wheelR + bodyH + 0.22, isTruck ? 0.55 : -0.15]} c={bodyCol} tex="metal" />
      ) : (
        <>
          <M g={cylG(0.85, 0.85, l * 0.65, 20)} p={[0, 1.55, 0.6]} r={[Math.PI / 2, 0, 0]} c="#22242c" tex="metal" />
          <M g={cylG(0.24, 0.32, 0.85, 16)} p={[0, 2.55, 1.9]} c="#1d1f26" tex="metal" />
        </>
      )}
      {!isTrain ? <M g={boxG(w * 0.82, 0.48, 0.08)} p={[0, wheelR + bodyH + 0.22, isTruck ? 1.41 : 0.91]} r={[-0.32, 0, 0]} c="#9cc2de" /> : null}
      {kind === "taxi" ? (
        <>
          <M g={boxG(0.75, 0.22, 0.28)} p={[0, wheelR + bodyH + 0.64, -0.1]} c="#fff3b8" e="#ffdf70" ei={0.9} />
          <Label text="TAXI" p={[0, wheelR + bodyH + 0.64, 0.05]} w={0.62} h={0.18} fg="#1a1a1a" bg="none" />
          <M g={boxG(w + 0.03, 0.18, l * 0.72)} p={[0, wheelR + bodyH * 0.55, 0]} c="#222328" />
        </>
      ) : null}
      {label ? <Label text={label} p={[w / 2 + 0.02, wheelR + bodyH * 0.5, 0]} r={[0, Math.PI / 2, 0]} w={1.4} h={0.38} fg="#ffffff" bg="none" /> : null}
      {headlights
        ? ([-w * 0.33, w * 0.33] as const).map((hx) => (
            <mesh key={hx} position={[hx, wheelR + bodyH * 0.48, l / 2 + 0.02]} material={coreMat("#fff0c2", 1.25)} userData={{ outline: false }}>
              <circleGeometry args={[isTrain ? 0.28 : 0.14, 14]} />
            </mesh>
          ))
        : null}
      {([-w / 2 - 0.04, w / 2 + 0.04] as const).map((wx) =>
        ([-wheelZ, wheelZ] as const).map((wz) => (
          <group key={`${wx}-${wz}`} position={[wx, wheelR, wz]} rotation={[wheelSpin, 0, Math.PI / 2]}>
            <M g={cylG(wheelR, wheelR, 0.22, 18)} p={[0, 0, 0]} c="#222429" />
            <M g={cylG(wheelR * 0.55, wheelR * 0.55, 0.24, 12)} p={[0, 0, 0]} c="#b8bdc7" tex="metal" />
          </group>
        )),
      )}
    </group>
  );
};

export const VehicleInterior: React.FC<{ p?: V3; r?: V3; dashColor?: string; seatColor?: string; steerDeg?: number; phoneText?: string; children?: React.ReactNode }> = ({
  p = [0, 0, 0], r, dashColor = "#242730", seatColor = "#424652", steerDeg = 0, phoneText, children,
}) => (
  <group position={p} rotation={r}>
    <M g={boxG(1.75, 0.12, 2.2)} p={[0, 0.06, 0]} c="#1e2026" />
    <M g={boxG(0.32, 0.45, 1.3)} p={[0, 0.34, 0.2]} c={dashColor} />
    <M g={boxG(1.72, 0.48, 0.58)} p={[0, 0.82, 0.72]} c={dashColor} />
    <mesh position={[-0.42, 0.92, 0.42]} material={coreMat("#5ec8ff", 0.9)} userData={{ outline: false }}><planeGeometry args={[0.38, 0.16]} /></mesh>
    <group position={[-0.42, 0.88, 0.26]} rotation={[0.35, 0, (steerDeg * Math.PI) / 180]}>
      <M g={torG(0.19, 0.024)} p={[0, 0, 0]} c="#1a1c22" />
      <M g={boxG(0.34, 0.04, 0.03)} p={[0, 0, 0]} c="#2c303a" />
      <M g={cylG(0.03, 0.035, 0.25, 10)} p={[0, 0, 0.12]} r={[Math.PI / 2, 0, 0]} c="#22252d" />
    </group>
    {phoneText ? (
      <group position={[-0.08, 1.14, 0.56]} rotation={[0, 0.18, 0]}>
        <M g={boxG(0.14, 0.24, 0.025)} p={[0, 0, 0]} c="#1a1b20" />
        <mesh position={[0, 0, -0.015]} rotation={[0, Math.PI, 0]} material={coreMat("#9ad7ff", 0.95)} userData={{ outline: false }}><planeGeometry args={[0.12, 0.2]} /></mesh>
        <Label text={phoneText} p={[0, 0, -0.018]} r={[0, Math.PI, 0]} w={0.11} h={0.08} fg="#141720" bg="none" />
      </group>
    ) : null}
    {([-0.42, 0.42] as const).map((sx) => (
      <group key={sx} position={[sx, 0.28, -0.25]}>
        <M g={boxG(0.54, 0.16, 0.54)} p={[0, 0, 0]} c={seatColor} tex="fabric" />
        <M g={boxG(0.52, 0.72, 0.16)} p={[0, 0.42, -0.24]} r={[-0.14, 0, 0]} c={seatColor} tex="fabric" />
      </group>
    ))}
    <M g={boxG(0.09, 0.95, 0.09)} p={[-0.84, 1.32, 0.55]} r={[-0.45, 0, 0]} c="#2b2e38" />
    <M g={boxG(0.09, 0.95, 0.09)} p={[0.84, 1.32, 0.55]} r={[-0.45, 0, 0]} c="#2b2e38" />
    <M g={boxG(1.76, 0.08, 1.6)} p={[0, 1.72, -0.1]} c="#d9d6ce" />
    {children}
  </group>
);
