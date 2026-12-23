// Remotion timeline helpers, transitions, editorial reveals, B-roll cards, cutaway wipes, and motion-blur timing.
import React, { useState } from "react";
import { AbsoluteFill, Easing, OffthreadVideo, continueRender, delayRender, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { linearTiming } from "@remotion/transitions";
import { CLAMP, MOTION_THEME, useTiming } from "../core/safeZones.ts";
import { settle } from "../core/types.ts";
import { Badge2D } from "./split.tsx";
import { Entrance2D, KenBurns2D } from "./motion.tsx";

export { linearTiming, settle };

export const GESTURE_FRAMES = 5;
export const GESTURE_LEAD = 4;
export const HEAD_TRAIL = 3;
export const FACE_LEAD = 2;
export const DISSOLVE = 6;

export const msToFrame = (ms: number, fps = 30) => Math.round((ms / 1000) * fps);
export const beat = (wordFrame: number) => wordFrame - GESTURE_LEAD;
export const easeOut = Easing.bezier(0.2, 0.9, 0.3, 1);
export const easeInOut = Easing.bezier(0.6, 0, 0.3, 1);
export const easeBack = Easing.out(Easing.back(1.6));

export const editTiming = (frames: number) =>
  linearTiming({ durationInFrames: frames, easing: Easing.bezier(0.65, 0, 0.35, 1) });

let fontsPromise: Promise<void> | null = null;
const loadFonts = () => {
  if (!fontsPromise) {
    fontsPromise = Promise.all(
      [
        ["fonts/Poppins-ExtraBold.ttf", "800"],
        ["fonts/Poppins-Bold.ttf", "700"],
      ].map(([f, w]) =>
        new FontFace("Poppins", `url(${staticFile(f)})`, { weight: w })
          .load()
          .then((x) => {
            document.fonts.add(x);
          })
          .catch(() => undefined),
      ),
    ).then(() => undefined);
  }
  return fontsPromise;
};

export const useFonts = () => {
  const [ready, setReady] = useState(false);
  const [h] = useState(() => delayRender("fonts"));
  React.useEffect(() => {
    loadFonts().then(() => {
      setReady(true);
      continueRender(h);
    });
  }, [h]);
  return ready;
};

export const SUB = 4;
export const subFrame = (g: number, sub = SUB, shutter = 0.5) => {
  const n = Math.floor(g / sub);
  const k = g % sub;
  return { n, fp: Math.max(0, n + ((k + 0.5) / sub) * shutter - shutter / 2) };
};

export const FocusReveal: React.FC<{ x: number; y: number; progress: number; children: React.ReactNode }> = ({ x, y, progress, children }) => (
  <AbsoluteFill style={{ clipPath: `circle(${145 * settle(progress)}% at ${x * 100}% ${y * 100}%)` }}>{children}</AbsoluteFill>
);

export const focusTransform = (x: number, y: number, zoom: number) => {
  const z = Math.max(1, zoom);
  const axis = (a: number) => 100 * Math.max((1 - z) / 2, Math.min((z - 1) / 2, (0.5 - a) * z));
  return `translate(${axis(x)}%,${axis(y)}%) scale(${z})`;
};

type CompareRow = { at: number; label: string; value: string; color: string; art: React.ReactNode; valueAt?: number };
export const CompareRows: React.FC<{ rows: readonly [CompareRow, CompareRow]; time?: number }> = ({ rows, time }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = time ?? frame / fps;
  return (
    <div style={{ display: "grid", gap: 28, fontFamily: MOTION_THEME.font, color: "white" }}>
      {rows.map(({ at, label, value, color, art, valueAt }, i) => {
        const enter = settle((t - at) / 0.48);
        const amount = settle((t - (valueAt ?? at + 0.54)) / 0.35);
        return (
          <div
            key={i}
            style={{
              opacity: enter,
              transform: `translateY(${(1 - enter) * 52}px)`,
              padding: "42px 48px",
              borderRadius: 38,
              border: "2px solid #ffffff25",
              overflow: "hidden",
              background: `radial-gradient(ellipse at 16% 90%, ${color}38, transparent 68%), #2b2723`,
            }}
          >
            <div style={{ height: 158, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div style={{ transform: `translateX(${(enter - 1) * 85}px)` }}>{art}</div>
              <div style={{ fontSize: 42, fontWeight: 700, color }}>{label}</div>
            </div>
            <div style={{ height: 3, background: color, transformOrigin: "left", transform: `scaleX(${enter})`, opacity: 0.6 }} />
            <div style={{ opacity: amount, fontWeight: 800, fontSize: 88, lineHeight: 1.28, paddingTop: 24, fontVariantNumeric: "tabular-nums", transform: `translateY(${(1 - amount) * 22}px)` }}>
              {value}
            </div>
          </div>
        );
      })}
    </div>
  );
};

export const RouteTrace: React.FC<{ points: readonly (readonly [number, number])[]; progress: number; color?: string; width?: number }> = ({
  points,
  progress,
  color = "#c6a574",
  width = 10,
}) => {
  if (points.length < 2 || progress <= 0) return null;
  const lengths = points.slice(1).map(([x, y], i) => Math.hypot(x - points[i][0], y - points[i][1]));
  let left = lengths.reduce((a, b) => a + b, 0) * Math.min(1, progress);
  const pts = [points[0]];
  for (const [i, len] of lengths.entries()) {
    if (!len) continue;
    const [x, y] = points[i];
    const [u, v] = points[i + 1];
    const k = Math.min(1, left / len);
    pts.push([x + (u - x) * k, y + (v - y) * k]);
    left -= len;
    if (left <= 0) break;
  }
  const [cx, cy] = pts[pts.length - 1];
  const poly = pts.map((p) => p.join(",")).join(" ");
  return (
    <g strokeLinejoin="round" strokeLinecap="round" fill="none">
      <polyline points={poly} stroke="#201d19" strokeOpacity={0.76} strokeWidth={width * 1.9} />
      <polyline points={poly} stroke={color} strokeWidth={width} />
      <circle cx={cx} cy={cy} r={width * 2.5} fill={color} opacity={0.14} />
      <circle cx={cx} cy={cy} r={width * 1.7} fill="#2b2723" stroke={color} strokeWidth={width * 0.55} />
    </g>
  );
};

export function reactionAt(t: number, cue: number, direction: -1 | 1) {
  const age = t - cue;
  const glance = settle((age + 0.14) / 0.16) - settle((age - 0.53) / 0.32);
  const turn = settle(age / 0.3) - settle((age - 0.65) / 0.45);
  const nod = settle((age - 0.08) / 0.22) - settle((age - 0.3) / 0.32);
  return { look: direction * 0.66 * glance, headYaw: direction * 10 * turn, headNod: 5 * nod };
}

export const BRollCard: React.FC<{
  src: string;
  kind?: "image" | "video";
  startFrom?: number;
  volume?: number;
  muted?: boolean;
  label?: string;
  fullBleed?: boolean;
  breathe?: boolean;
  fit?: "cover" | "contain";
  focalPoint?: readonly [number, number];
  durationFrames?: number;
  frame?: number;
  fps?: number;
  style?: React.CSSProperties;
}> = ({
  src,
  kind = "image",
  startFrom = 0,
  volume = 0,
  muted = true,
  label,
  fullBleed = false,
  breathe = true,
  fit = "cover",
  focalPoint = [0.5, 0.5],
  durationFrames,
  frame: frameIn,
  fps: fpsIn,
  style,
}) => {
  const { frame, fps } = useTiming(frameIn, fpsIn);
  const floatY = breathe && !fullBleed ? Math.sin(frame / 26) * 4 : 0;
  const media =
    kind === "video" ? (
      <OffthreadVideo
        src={staticFile(src)}
        startFrom={startFrom}
        muted={muted}
        volume={volume}
        style={{ width: "100%", height: "100%", objectFit: fit, backgroundColor: "#0c1827", objectPosition: `${focalPoint[0] * 100}% ${focalPoint[1] * 100}%` }}
      />
    ) : (
      <KenBurns2D
        src={src}
        durationFrames={durationFrames}
        frame={frame}
        zoomTo={fit === "contain" ? 1 : undefined}
        panX={fit === "contain" ? 0 : undefined}
        style={{ objectFit: fit, objectPosition: `${focalPoint[0] * 100}% ${focalPoint[1] * 100}%` }}
      />
    );

  if (fullBleed) {
    return (
      <AbsoluteFill style={style}>
        {media}
        {label ? <Badge2D text={label} frame={frame} fps={fps} /> : null}
      </AbsoluteFill>
    );
  }

  return (
    <Entrance2D frame={frame} fps={fps} style={style}>
      <div
        style={{
          position: "relative",
          width: "100%",
          height: "100%",
          borderRadius: 28,
          overflow: "hidden",
          border: `2px solid ${MOTION_THEME.colors.border}`,
          boxShadow: "0 32px 64px -16px rgba(0, 0, 0, 0.65)",
          background: MOTION_THEME.colors.surface,
          transform: floatY ? `translateY(${floatY}px)` : undefined,
        }}
      >
        {media}
        {label ? <Badge2D text={label} frame={frame} fps={fps} /> : null}
      </div>
    </Entrance2D>
  );
};

export const CutawayWipe: React.FC<{
  direction?: "from-right" | "from-left" | "from-bottom";
  preset?: "slide" | "zoomPunch" | "foregroundWipe" | "whip";
  wipeFrames?: number;
  durationFrames?: number;
  frame?: number;
  children: React.ReactNode;
}> = ({ direction = "from-right", preset = "slide", wipeFrames = 12, durationFrames, frame: frameIn, children }) => {
  const { frame, durationInFrames } = useTiming(frameIn);
  const total = durationFrames ?? durationInFrames;
  const enter = interpolate(frame, [0, wipeFrames], [1, 0], { easing: MOTION_THEME.ease.out, ...CLAMP });
  const exit = interpolate(frame, [Math.max(wipeFrames, total - 10), Math.max(wipeFrames + 1, total)], [0, 1], { easing: MOTION_THEME.ease.in, ...CLAMP });
  const offset = (enter - exit) * 100;
  const slideTf =
    direction === "from-left" ? `translateX(${-offset}%)` : direction === "from-bottom" ? `translateY(${Math.abs(enter + exit) * 100}%)` : `translateX(${offset}%)`;
  const sc = preset === "zoomPunch" ? interpolate(enter, [1, 0], [1.14, 1], CLAMP) : 1;
  const whipTf = preset === "whip" ? `translateX(${offset * 1.15}%) skewX(${-offset * 0.14}deg)` : slideTf;
  const fgX = preset === "foregroundWipe" ? interpolate(frame, [0, wipeFrames], [-25, 115], { easing: MOTION_THEME.ease.out, ...CLAMP }) : 0;

  return (
    <AbsoluteFill style={{ transform: preset === "zoomPunch" ? `scale(${sc})` : whipTf, opacity: preset === "zoomPunch" ? 1 - enter * 0.6 : 1, overflow: "hidden" }}>
      {children}
      {preset === "foregroundWipe" && frame < wipeFrames ? (
        <div
          style={{
            position: "absolute",
            top: 0,
            bottom: 0,
            left: `${fgX}%`,
            width: "28%",
            background: "linear-gradient(90deg, rgba(14,12,18,0) 0%, rgba(14,12,18,0.96) 28%, rgba(14,12,18,0.96) 72%, rgba(14,12,18,0) 100%)",
            pointerEvents: "none",
          }}
        />
      ) : null}
    </AbsoluteFill>
  );
};
