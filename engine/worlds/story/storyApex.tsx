// Track 4 Apex — Whiteboard, Cyber Terminal & 3D Book-Flip Story Stages:
// WhiteboardExplainStage2D, TerminalHackerStage2D + computeTerminalLines(), BookPageFlipStage2D.
// 100% deterministic (zero Math.random/Date.now).
import React from "react";
import { AbsoluteFill, interpolate, spring } from "remotion";
import { CLAMP, MOTION_THEME, useTiming } from "../../core/safeZones.ts";

const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));
const easeInOutCubic = (u: number): number => {
  const x = clamp01(u);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};

// ─── 1. WhiteboardExplainStage2D ─────────────────────────────────────────────

export interface WhiteboardPoint {
  title: string;
  note?: string;
  accentColor?: string;
  appearAtFrame?: number;
}

/** Crisp dot-grid whiteboard / marker explainer stage with animated SVG underlines. */
export const WhiteboardExplainStage2D: React.FC<{
  heading: string;
  points: readonly WhiteboardPoint[];
  accentColor?: string;
  staggerFrames?: number;
  frame?: number;
  fps?: number;
}> = ({ heading, points, accentColor = "#2563eb", staggerFrames = 10, frame: frameIn, fps: fpsIn }) => {
  const { frame, fps } = useTiming(frameIn, fpsIn);
  const headU = interpolate(frame, [0, 18], [0, 1], CLAMP);

  return (
    <AbsoluteFill
      style={{
        backgroundColor: "#fafaf7",
        backgroundImage: "radial-gradient(#cbd5e1 1.6px, transparent 1.6px)",
        backgroundSize: "30px 30px",
        padding: "120px 64px",
        fontFamily: MOTION_THEME.font,
        color: "#0f172a",
      }}
    >
      <div style={{ marginBottom: 42 }}>
        <div style={{ fontSize: 52, fontWeight: 900, lineHeight: 1.08, letterSpacing: -1 }}>{heading}</div>
        <svg width={440} height={18} style={{ display: "block", marginTop: 6 }}>
          <path
            d="M 4 10 Q 210 2 436 12"
            fill="none"
            stroke={accentColor}
            strokeWidth={6}
            strokeLinecap="round"
            strokeDasharray={460}
            strokeDashoffset={(1 - headU) * 460}
          />
        </svg>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 26 }}>
        {points.map((pt, i) => {
          const at = pt.appearAtFrame ?? 10 + i * staggerFrames;
          const sp = spring({ frame: Math.max(0, frame - at), fps, config: { damping: 16, stiffness: 170, mass: 0.72 } });
          const col = pt.accentColor ?? accentColor;
          return (
            <div
              key={i}
              style={{
                padding: "22px 26px",
                borderRadius: 20,
                background: "#ffffff",
                border: `3px solid #0f172a`,
                boxShadow: `8px 8px 0px ${col}`,
                opacity: frame < at ? 0 : clamp01(sp * 1.3),
                transform: `translateY(${interpolate(sp, [0, 1], [24, 0], CLAMP).toFixed(1)}px)`,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                <span style={{ width: 38, height: 38, borderRadius: 999, background: col, color: "#ffffff", display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: 20, fontWeight: 900 }}>
                  {i + 1}
                </span>
                <span style={{ fontSize: 30, fontWeight: 900, lineHeight: 1.15 }}>{pt.title}</span>
              </div>
              {pt.note ? <div style={{ fontSize: 22, fontWeight: 600, color: "#475569", marginTop: 10, paddingLeft: 52 }}>{pt.note}</div> : null}
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

// ─── 2. TerminalHackerStage2D + computeTerminalLines ─────────────────────────

export interface TerminalEntry {
  text: string;
  kind?: "cmd" | "ok" | "warn" | "info";
}

export interface ComputedTerminalLine {
  text: string;
  kind: "cmd" | "ok" | "warn" | "info";
  visibleChars: number;
  complete: boolean;
}

/** Pure deterministic sequential terminal line typing state evaluator. */
export function computeTerminalLines(
  entries: readonly TerminalEntry[],
  frame: number,
  charsPerFrame = 1.6,
  gapFrames = 6,
): ComputedTerminalLine[] {
  let cursorFrame = 0;
  const speed = Math.max(0.2, charsPerFrame);
  const out: ComputedTerminalLine[] = [];

  for (const e of entries) {
    const dur = Math.ceil(e.text.length / speed);
    if (frame < cursorFrame) break;
    const shown = Math.min(e.text.length, Math.floor((frame - cursorFrame) * speed));
    out.push({
      text: e.text,
      kind: e.kind ?? "info",
      visibleChars: shown,
      complete: shown >= e.text.length,
    });
    cursorFrame += dur + gapFrames;
  }
  return out;
}

export const TerminalHackerStage2D: React.FC<{
  title?: string;
  entries: readonly TerminalEntry[];
  charsPerFrame?: number;
  accentColor?: string;
  frame?: number;
  fps?: number;
}> = ({ title = "root@studio:~", entries, charsPerFrame = 1.6, accentColor = "#22c55e", frame: frameIn, fps: fpsIn }) => {
  const { frame } = useTiming(frameIn, fpsIn);
  const lines = computeTerminalLines(entries, frame, charsPerFrame);
  const blink = Math.floor(frame / 8) % 2 === 0;

  return (
    <AbsoluteFill
      style={{
        background: "#05070c",
        padding: "130px 54px",
        fontFamily: "ui-monospace, 'SFMono-Regular', Menlo, monospace",
      }}
    >
      <div
        style={{
          width: "100%",
          height: "100%",
          background: "#0b101b",
          border: `2px solid ${accentColor}66`,
          borderRadius: 22,
          overflow: "hidden",
          boxShadow: `0 28px 64px rgba(0,0,0,0.7), 0 0 28px ${accentColor}22`,
          display: "flex",
          flexDirection: "column",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "16px 22px", background: "rgba(255,255,255,0.05)", borderBottom: "1px solid rgba(255,255,255,0.1)" }}>
          <span style={{ width: 14, height: 14, borderRadius: 999, background: "#ef4444" }} />
          <span style={{ width: 14, height: 14, borderRadius: 999, background: "#f59e0b" }} />
          <span style={{ width: 14, height: 14, borderRadius: 999, background: "#22c55e" }} />
          <span style={{ marginLeft: 12, fontSize: 19, fontWeight: 700, color: "#94a3b8" }}>{title}</span>
        </div>
        <div style={{ padding: "26px 28px", display: "flex", flexDirection: "column", gap: 14, fontSize: 23, lineHeight: 1.4 }}>
          {lines.map((ln, i) => {
            const col = ln.kind === "cmd" ? "#38bdf8" : ln.kind === "ok" ? "#4ade80" : ln.kind === "warn" ? "#facc15" : "#e2e8f0";
            const prefix = ln.kind === "cmd" ? "$ " : ln.kind === "ok" ? "[OK] " : ln.kind === "warn" ? "[!] " : "> ";
            const displayText = ln.kind === "cmd" ? ln.text.replace(/^\$\s*/, "") : ln.text;
            const isLast = i === lines.length - 1;
            return (
              <div key={i} style={{ color: col, whiteSpace: "pre-wrap" }}>
                <span style={{ opacity: 0.75, fontWeight: 900 }}>{prefix}</span>
                <span>{displayText.slice(0, ln.visibleChars)}</span>
                {isLast && blink ? <span style={{ background: accentColor, color: "#05070c", marginLeft: 3 }}> </span> : null}
              </div>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ─── 3. BookPageFlipStage2D ──────────────────────────────────────────────────

/** Dramatic 3D perspective storybook / history-book page flip between frontPage and backPage. */
export const BookPageFlipStage2D: React.FC<{
  frontPage: React.ReactNode;
  backPage: React.ReactNode;
  flipStartFrame?: number;
  flipDurationFrames?: number;
  bgColor?: string;
  frame?: number;
  fps?: number;
}> = ({ frontPage, backPage, flipStartFrame = 20, flipDurationFrames = 24, bgColor = "#14110f", frame: frameIn, fps: fpsIn }) => {
  const { frame } = useTiming(frameIn, fpsIn);
  const u = easeInOutCubic(interpolate(frame, [flipStartFrame, flipStartFrame + Math.max(1, flipDurationFrames)], [0, 1], CLAMP));
  const rotY = -u * 180;
  const showBack = u >= 0.5;
  const shadeOp = Math.sin(u * Math.PI) * 0.35;

  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(circle at 50% 45%, #2b221a 0%, ${bgColor} 100%)`,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "110px 58px",
        perspective: 1600,
      }}
    >
      <div
        style={{
          position: "relative",
          width: "100%",
          height: "100%",
          transformStyle: "preserve-3d",
          transform: `rotateY(${rotY.toFixed(2)}deg)`,
        }}
      >
        <div
          style={{
            position: "absolute",
            inset: 0,
            borderRadius: 14,
            overflow: "hidden",
            background: "#f6efe0",
            boxShadow: "0 28px 64px rgba(0,0,0,0.65)",
            opacity: showBack ? 0 : 1,
          }}
        >
          {frontPage}
          <AbsoluteFill style={{ pointerEvents: "none", background: `rgba(0,0,0,${shadeOp.toFixed(3)})` }} />
        </div>
        <div
          style={{
            position: "absolute",
            inset: 0,
            borderRadius: 14,
            overflow: "hidden",
            background: "#f6efe0",
            boxShadow: "0 28px 64px rgba(0,0,0,0.65)",
            transform: "rotateY(180deg)",
            opacity: showBack ? 1 : 0,
          }}
        >
          {backPage}
          <AbsoluteFill style={{ pointerEvents: "none", background: `rgba(0,0,0,${shadeOp.toFixed(3)})` }} />
        </div>
      </div>
    </AbsoluteFill>
  );
};
