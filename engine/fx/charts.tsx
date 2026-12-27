// High-craft deterministic data-viz widgets + shared CARD_THEMES presets.
import React from "react";
import { interpolate, spring } from "remotion";
import { CLAMP, MOTION_THEME, useTiming } from "../core/safeZones.ts";
import { Entrance2D } from "../edit/motion.tsx";

export const CARD_THEMES = {
  pop: { bg: "#eee7dd", card: "#ffffff", text: "#14121b", muted: "#655f78", accent: "#735b49", pillBg: "#eee2cd", pillText: "#14121b", border: "rgba(20,18,27,0.12)" },
  mono: { bg: "#f4f4f5", card: "#ffffff", text: "#09090b", muted: "#71717a", accent: "#57705f", pillBg: "#e7eae2", pillText: "#43594b", border: "rgba(9,9,11,0.12)" },
  glow: { bg: "#211e1b", card: "#302a24", text: "#ffffff", muted: "#c9baaa", accent: "#dec094", pillBg: "rgba(222,192,148,0.15)", pillText: "#dec094", border: "rgba(255,255,255,0.14)" },
  paper: { bg: "#f5e9d7", card: "#fffdf8", text: "#2b2622", muted: "#6c635a", accent: "#c88d2c", pillBg: "#efe1c6", pillText: "#3a2e1c", border: "rgba(43,38,34,0.14)" },
  ember: { bg: "#1c1816", card: "#29221e", text: "#f5efe6", muted: "#bca796", accent: "#d94a38", pillBg: "rgba(217,74,56,0.18)", pillText: "#ff8c7a", border: "rgba(245,239,230,0.16)" },
  editorialLight: { bg: "#f1f1f1", card: "#ffffff", text: "#111315", muted: "#6b7280", accent: "#16a34a", pillBg: "rgba(22,163,74,0.14)", pillText: "#15803d", border: "rgba(17,19,21,0.10)" },
  darkDoc: { bg: "#12161f", card: "#182132", text: "#f4f8fd", muted: "#98abc6", accent: "#38bdf8", pillBg: "rgba(56,189,248,0.18)", pillText: "#7dd3fc", border: "rgba(242,246,252,0.14)" },
  midnight: { bg: "#0c0a18", card: "#19142e", text: "#ffffff", muted: "#b4a8d1", accent: "#a855f7", pillBg: "rgba(168,85,247,0.18)", pillText: "#d8b4fe", border: "rgba(255,255,255,0.14)" },
  studioBlue: { bg: "#0c4cb8", card: "#ffffff", text: "#0f2247", muted: "#4b6289", accent: "#1b74e4", pillBg: "rgba(27,116,228,0.14)", pillText: "#0c4cb8", border: "rgba(255,255,255,0.28)" },
  warmCream: { bg: "#f8f1d7", card: "#fffdf6", text: "#26231f", muted: "#5f5c56", accent: "#f4c430", pillBg: "rgba(244,196,48,0.34)", pillText: "#26231f", border: "rgba(38,35,31,0.14)" },
} as const;

export type CardThemeName = keyof typeof CARD_THEMES;
export type BarDatum = { label: string; value: number; displayValue?: string; color?: string };

const isDarkTheme = (t?: CardThemeName) => t === "glow" || t === "ember" || t === "darkDoc" || t === "midnight";

function smoothSplinePath(pts: ReadonlyArray<readonly [number, number]>): string {
  if (pts.length < 2) return "";
  let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    const c1x = p1[0] + (p2[0] - p0[0]) / 6;
    const c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6;
    const c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += ` C${c1x.toFixed(1)},${c1y.toFixed(1)} ${c2x.toFixed(1)},${c2y.toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
  }
  return d;
}

export const Counter2D: React.FC<{
  target: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  delay?: number;
  frame?: number;
  fps?: number;
  style?: React.CSSProperties;
}> = ({ target, decimals = 0, prefix = "", suffix = "", delay = 0, frame: frameIn, fps: fpsIn, style }) => {
  const { frame, fps } = useTiming(frameIn, fpsIn);
  const p = spring({ frame: Math.max(0, frame - delay), fps, config: { damping: 28, stiffness: 65, mass: 1 } });
  const val = interpolate(p, [0, 1], [0, target], CLAMP);
  return (
    <span style={{ fontFamily: MOTION_THEME.font, fontVariantNumeric: "tabular-nums", ...style }}>
      {prefix}
      {val.toFixed(decimals)}
      {suffix}
    </span>
  );
};

export const BarChart2D: React.FC<{
  data: BarDatum[];
  title?: string;
  subtitle?: string;
  theme?: CardThemeName;
  compact?: boolean;
  delay?: number;
  staggerFrames?: number;
  frame?: number;
  fps?: number;
  style?: React.CSSProperties;
}> = ({ data, title, subtitle, theme, compact = false, delay = 0, staggerFrames = 5, frame: frameIn, fps: fpsIn, style }) => {
  const { frame, fps } = useTiming(frameIn, fpsIn);
  const max = Math.max(1e-6, ...data.map((d) => d.value));
  const pal = theme ? CARD_THEMES[theme] : null;
  const dark = !theme || isDarkTheme(theme);
  const bg = pal ? pal.card : MOTION_THEME.colors.surface;
  const border = pal ? pal.border : MOTION_THEME.colors.border;
  const textCol = pal ? pal.text : MOTION_THEME.colors.text;
  const mutedCol = pal ? pal.muted : MOTION_THEME.colors.muted;
  const accentCol = pal ? pal.accent : MOTION_THEME.colors.accent;
  const trackBg = dark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.07)";

  return (
    <Entrance2D
      delay={delay}
      preset="snappy"
      frame={frame}
      fps={fps}
      style={{
        position: "relative",
        overflow: "hidden",
        padding: compact ? "14px 18px" : "24px 28px",
        borderRadius: compact ? 18 : 26,
        background: dark ? `linear-gradient(160deg, ${bg}, #111827)` : bg,
        border: `1.5px solid ${border}`,
        boxShadow: dark ? "0 24px 52px rgba(0,0,0,0.48), inset 0 1px 0 rgba(255,255,255,0.06)" : "0 20px 44px rgba(0,0,0,0.12)",
        display: "flex",
        flexDirection: "column",
        gap: compact ? 10 : 16,
        ...style,
      }}
    >
      {(title || subtitle) && (
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
          {title ? <div style={{ fontFamily: MOTION_THEME.font, fontWeight: 800, fontSize: compact ? 15 : 19, color: mutedCol, letterSpacing: 1.2, textTransform: "uppercase" }}>{title}</div> : null}
          {subtitle ? <div style={{ fontFamily: MOTION_THEME.font, fontWeight: 600, fontSize: 13, color: mutedCol, opacity: 0.78 }}>{subtitle}</div> : null}
        </div>
      )}
      {data.map((d, i) => {
        const f = Math.max(0, frame - delay - i * staggerFrames);
        const p = spring({ frame: f, fps, config: MOTION_THEME.spring.smooth });
        const pct = Math.min(100, Math.max(5, (d.value / max) * 100 * p));
        const col = d.color ?? accentCol;
        const shown = d.displayValue ?? `${Math.round(d.value * p)}`;
        return (
          <div key={i} style={{ display: "flex", flexDirection: "column", gap: compact ? 5 : 7 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontFamily: MOTION_THEME.font, fontSize: compact ? 17 : 21, fontWeight: 700, gap: 12 }}>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 10, color: textCol }}>
                <span style={{ width: 24, height: 24, borderRadius: 7, background: `${col}26`, color: col, fontSize: 13, fontWeight: 800, display: "grid", placeItems: "center" }}>
                  {i + 1}
                </span>
                {d.label}
              </span>
              <span style={{ color: col, fontVariantNumeric: "tabular-nums", fontWeight: 800 }}>{shown}</span>
            </div>
            <div style={{ position: "relative", height: compact ? 12 : 16, borderRadius: 999, background: trackBg, overflow: "hidden" }}>
              {/* Subtle quarter ticks */}
              {[25, 50, 75].map((tk) => (
                <div key={tk} style={{ position: "absolute", left: `${tk}%`, top: 0, bottom: 0, width: 1, background: dark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.05)" }} />
              ))}
              <div
                style={{
                  position: "relative",
                  width: `${pct}%`,
                  height: "100%",
                  borderRadius: 999,
                  background: `linear-gradient(90deg, ${col}99, ${col}, #ffffff66)`,
                  boxShadow: `0 0 14px ${col}66`,
                }}
              />
            </div>
          </div>
        );
      })}
    </Entrance2D>
  );
};

export const LineChart2D: React.FC<{
  values: number[];
  labels?: string[];
  title?: string;
  subtitle?: string;
  theme?: CardThemeName;
  compact?: boolean;
  width?: number;
  height?: number;
  color?: string;
  delay?: number;
  drawFrames?: number;
  frame?: number;
  fps?: number;
  style?: React.CSSProperties;
}> = ({ values, labels, title, subtitle, theme, compact = false, width = compact ? 380 : 860, height = compact ? 96 : 190, color, delay = 0, drawFrames = 30, frame: frameIn, fps: fpsIn, style }) => {
  const { frame, fps } = useTiming(frameIn, fpsIn);
  const pal = theme ? CARD_THEMES[theme] : null;
  const dark = !theme || isDarkTheme(theme);
  const lineCol = color ?? (pal ? pal.accent : MOTION_THEME.colors.accent);
  const bg = pal ? pal.card : MOTION_THEME.colors.surface;
  const border = pal ? pal.border : MOTION_THEME.colors.border;
  const mutedCol = pal ? pal.muted : MOTION_THEME.colors.muted;
  const gridStroke = dark ? "rgba(255,255,255,0.07)" : "rgba(0,0,0,0.07)";

  const min = Math.min(...values);
  const max = Math.max(min + 1e-6, ...values);
  const padL = compact ? 10 : 46;
  const padR = compact ? 10 : 22;
  const padT = compact ? 10 : 18;
  const padB = compact ? 10 : labels ? 32 : 16;

  const pts = values.map(
    (v, i) =>
      [
        padL + (i / Math.max(1, values.length - 1)) * (width - padL - padR),
        height - padB - ((v - min) / (max - min)) * (height - padT - padB),
      ] as const,
  );
  const dAttr = smoothSplinePath(pts);
  let totalLen = 0;
  for (let i = 1; i < pts.length; i++) totalLen += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  totalLen *= 1.15;

  const areaD = `${dAttr} L${pts[pts.length - 1][0].toFixed(1)},${height - padB} L${pts[0][0].toFixed(1)},${height - padB} Z`;
  const gradId = `lc-area-${values.length}-${Math.round(width)}`;
  const prog = interpolate(frame, [delay, delay + drawFrames], [0, 1], { easing: MOTION_THEME.ease.out, ...CLAMP });
  const headIdx = Math.min(pts.length - 1, Math.max(0, Math.round(prog * (pts.length - 1))));
  const head = pts[headIdx];
  const headVal = values[headIdx];

  return (
    <Entrance2D
      delay={delay}
      preset="smooth"
      frame={frame}
      fps={fps}
      style={{
        padding: compact ? "14px 18px" : "22px 26px",
        borderRadius: compact ? 18 : 26,
        background: dark ? `linear-gradient(160deg, ${bg}, #111827)` : bg,
        border: `1.5px solid ${border}`,
        boxShadow: dark ? "0 24px 52px rgba(0,0,0,0.48), inset 0 1px 0 rgba(255,255,255,0.06)" : "0 20px 44px rgba(0,0,0,0.12)",
        ...style,
      }}
    >
      {(title || subtitle) && (
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: compact ? 6 : 12 }}>
          {title ? <div style={{ fontFamily: MOTION_THEME.font, fontWeight: 800, fontSize: compact ? 15 : 19, color: mutedCol, letterSpacing: 1.2, textTransform: "uppercase" }}>{title}</div> : null}
          {subtitle ? <div style={{ fontFamily: MOTION_THEME.font, fontWeight: 700, fontSize: 15, color: lineCol }}>{subtitle}</div> : null}
        </div>
      )}
      <svg width="100%" viewBox={`0 0 ${width} ${height}`} style={{ display: "block", overflow: "visible" }}>
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={lineCol} stopOpacity={0.38} />
            <stop offset="70%" stopColor={lineCol} stopOpacity={0.08} />
            <stop offset="100%" stopColor={lineCol} stopOpacity={0.0} />
          </linearGradient>
        </defs>

        {/* Horizontal dashed gridlines & Y ticks */}
        {!compact &&
          [0, 0.5, 1].map((f) => {
            const gy = height - padB - f * (height - padT - padB);
            const gv = Math.round(min + f * (max - min));
            return (
              <g key={f}>
                <line x1={padL} y1={gy} x2={width - padR} y2={gy} stroke={gridStroke} strokeWidth={1.4} strokeDasharray="5 7" />
                <text x={padL - 10} y={gy + 4} textAnchor="end" fill={mutedCol} fontSize={13} fontFamily="Space Mono, monospace" opacity={0.7}>
                  {gv}
                </text>
              </g>
            );
          })}

        {/* Area gradient + cubic spline */}
        <path d={areaD} fill={`url(#${gradId})`} opacity={prog} />
        <path d={dAttr} fill="none" stroke={lineCol} strokeOpacity={0.22} strokeWidth={12} strokeLinecap="round" />
        <path d={dAttr} fill="none" stroke={lineCol} strokeWidth={4.5} strokeLinecap="round" strokeDasharray={totalLen} strokeDashoffset={totalLen * (1 - prog)} />

        {/* Data point rings */}
        {!compact &&
          pts.map(([px, py], i) =>
            i / Math.max(1, pts.length - 1) <= prog + 0.02 ? (
              <circle key={i} cx={px} cy={py} r={4.5} fill={dark ? "#121a2a" : "#ffffff"} stroke={lineCol} strokeWidth={2.5} />
            ) : null,
          )}

        {/* X-axis labels */}
        {!compact &&
          labels?.map((lb, i) => {
            const lx = padL + (i / Math.max(1, labels.length - 1)) * (width - padL - padR);
            return (
              <text key={lb + i} x={lx} y={height - 8} textAnchor="middle" fill={mutedCol} fontSize={13} fontFamily="Space Mono, monospace" opacity={0.72}>
                {lb}
              </text>
            );
          })}

        {/* Active head glowing dot + floating value pill */}
        {prog > 0.05 && (
          <g>
            <circle cx={head[0]} cy={head[1]} r={16} fill={lineCol} opacity={0.28} />
            <circle cx={head[0]} cy={head[1]} r={8.5} fill={lineCol} stroke="#ffffff" strokeWidth={3} />
            {!compact && (
              <g transform={`translate(${Math.min(width - 68, Math.max(padL, head[0] - 26))}, ${Math.max(0, head[1] - 38)})`}>
                <rect x={0} y={0} width={52} height={26} rx={8} fill={lineCol} />
                <text x={26} y={18} textAnchor="middle" fill="#07121f" fontSize={14} fontWeight={800} fontFamily="Space Mono, monospace">
                  {Math.round(headVal)}
                </text>
              </g>
            )}
          </g>
        )}
      </svg>
    </Entrance2D>
  );
};

export const ProgressRing2D: React.FC<{
  percent: number;
  label?: string;
  size?: number;
  strokeWidth?: number;
  color?: string;
  delay?: number;
  frame?: number;
  fps?: number;
}> = ({ percent, label, size = 140, strokeWidth = 14, color = MOTION_THEME.colors.accent, delay = 0, frame: frameIn, fps: fpsIn }) => {
  const { frame, fps } = useTiming(frameIn, fpsIn);
  const p = spring({ frame: Math.max(0, frame - delay), fps, config: MOTION_THEME.spring.smooth });
  const r = (size - strokeWidth) / 2 - 12;
  const circ = 2 * Math.PI * r;
  const frac = Math.min(1, Math.max(0, (percent / 100) * p));
  const gid = `pr-grad-${size}`;
  return (
    <div style={{ position: "relative", width: size, height: size, display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
      <svg width={size} height={size}>
        <defs>
          <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={color} />
            <stop offset="100%" stopColor="#a7f3d0" />
          </linearGradient>
        </defs>
        {/* Outer segmented precision dial ticks */}
        {Array.from({ length: 24 }, (_, i) => {
          const a = (i / 24) * Math.PI * 2 - Math.PI / 2;
          const r1 = size / 2 - 8;
          const r2 = size / 2 - (i % 6 === 0 ? 1 : 4);
          return (
            <line
              key={i}
              x1={size / 2 + Math.cos(a) * r1}
              y1={size / 2 + Math.sin(a) * r1}
              x2={size / 2 + Math.cos(a) * r2}
              y2={size / 2 + Math.sin(a) * r2}
              stroke={i / 24 <= frac ? color : "rgba(255,255,255,0.18)"}
              strokeWidth={i % 6 === 0 ? 2.6 : 1.5}
              strokeLinecap="round"
            />
          );
        })}
        <g transform={`rotate(-90 ${size / 2} ${size / 2})`}>
          <circle cx={size / 2} cy={size / 2} r={r} fill="rgba(255,255,255,0.03)" stroke="rgba(255,255,255,0.1)" strokeWidth={strokeWidth} />
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={`url(#${gid})`} strokeWidth={strokeWidth} strokeLinecap="round" strokeDasharray={circ} strokeDashoffset={circ * (1 - frac)} style={{ filter: `drop-shadow(0 0 12px ${color}88)` }} />
        </g>
      </svg>
      <div style={{ position: "absolute", textAlign: "center", fontFamily: MOTION_THEME.font, lineHeight: 1.05 }}>
        <div style={{ fontWeight: 800, fontSize: Math.round(size * 0.22), color: MOTION_THEME.colors.text, fontVariantNumeric: "tabular-nums" }}>{Math.round(percent * p)}%</div>
        {label ? <div style={{ fontWeight: 700, fontSize: Math.round(size * 0.085), color: MOTION_THEME.colors.muted, letterSpacing: 1.4, marginTop: 4 }}>{label}</div> : null}
      </div>
    </div>
  );
};

export const KpiCard2D: React.FC<{
  label: string;
  value: number;
  prefix?: string;
  suffix?: string;
  delta?: string;
  spark?: number[];
  accent?: string;
  theme?: CardThemeName;
  compact?: boolean;
  delay?: number;
  tilt3D?: boolean;
  frame?: number;
  fps?: number;
  style?: React.CSSProperties;
}> = ({ label, value, prefix = "", suffix = "", delta, spark, accent, theme = "mono", compact = false, delay = 0, tilt3D = true, frame: frameIn, fps: fpsIn, style }) => {
  const { frame, fps } = useTiming(frameIn, fpsIn);
  const pal = CARD_THEMES[theme];
  const dark = isDarkTheme(theme);
  const acc = accent ?? pal.accent;
  const p = spring({ frame: Math.max(0, frame - delay), fps, config: MOTION_THEME.spring.snappy });
  const op = frame < delay ? 0 : Math.min(1, p * 1.3);
  const rx = tilt3D ? interpolate(p, [0, 1], [18, 0], CLAMP) : 0;
  const ry = tilt3D ? interpolate(p, [0, 1], [-10, 0], CLAMP) : 0;
  const shown = Math.round(value * p).toLocaleString("en-US");
  const maxSp = spark && spark.length ? Math.max(...spark, 1) : 1;

  return (
    <div
      style={{
        position: "relative",
        overflow: "hidden",
        padding: compact ? "14px 18px" : "24px 28px",
        borderRadius: compact ? 18 : 26,
        background: dark ? `radial-gradient(circle at 92% 10%, ${acc}22 0%, rgba(0,0,0,0) 52%), linear-gradient(160deg, ${pal.card}, #111827)` : pal.card,
        border: `1.5px solid ${pal.border}`,
        borderTop: `4px solid ${acc}`,
        boxShadow: dark ? "0 24px 48px rgba(0,0,0,0.48), inset 0 1px 0 rgba(255,255,255,0.06)" : "0 20px 44px rgba(0,0,0,0.14)",
        fontFamily: MOTION_THEME.font,
        opacity: op,
        transform: `perspective(900px) rotateX(${rx}deg) rotateY(${ry}deg) translateY(${interpolate(p, [0, 1], [28, 0], CLAMP)}px) scale(${interpolate(p, [0, 1], [0.92, 1], CLAMP)})`,
        ...style,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, marginBottom: compact ? 6 : 10 }}>
        <span style={{ fontSize: compact ? 14 : 16, fontWeight: 800, color: pal.muted, letterSpacing: 1.2, textTransform: "uppercase" }}>{label}</span>
        {delta ? <span style={{ padding: compact ? "3px 9px" : "4px 12px", borderRadius: 999, background: `${acc}26`, color: acc, fontSize: compact ? 13 : 15, fontWeight: 800 }}>{delta}</span> : null}
      </div>
      <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 14 }}>
        <div style={{ fontSize: compact ? 38 : 58, fontWeight: 800, color: pal.text, lineHeight: 1.0, fontVariantNumeric: "tabular-nums" }}>
          {prefix}
          {shown}
          {suffix}
        </div>
        {spark && spark.length > 1 && (
          <div style={{ display: "flex", alignItems: "flex-end", gap: 4, height: compact ? 28 : 40, width: compact ? 76 : 112 }}>
            {spark.map((v, i) => (
              <div
                key={i}
                style={{
                  flex: 1,
                  height: `${Math.max(16, Math.round((v / maxSp) * 100 * Math.min(1, p)))}%`,
                  borderRadius: 3,
                  background: acc,
                  opacity: 0.35 + (i / spark.length) * 0.65,
                }}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export interface ComputedSparkline {
  linePath: string;
  areaPath: string;
  points: readonly { x: number; y: number }[];
  min: number;
  max: number;
  lengthApprox: number;
}

/** Pure deterministic SVG line + area path calculator for SparklineCard2D. */
export function computeSparklinePath(
  values: readonly number[],
  width: number,
  height: number,
  pad = 8,
): ComputedSparkline {
  if (values.length === 0) {
    return { linePath: "", areaPath: "", points: [], min: 0, max: 0, lengthApprox: 0 };
  }
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = Math.max(1e-6, max - min);
  const innerW = Math.max(1, width - pad * 2);
  const innerH = Math.max(1, height - pad * 2);
  const stepX = values.length > 1 ? innerW / (values.length - 1) : 0;

  const points = values.map((v, i) => {
    const x = values.length > 1 ? pad + i * stepX : width / 2;
    const norm = Math.abs(max - min) < 1e-6 ? 0.5 : (v - min) / span;
    const y = pad + (1 - norm) * innerH;
    return { x, y };
  });

  const linePath = points
    .map((pt, i) => `${i === 0 ? "M" : "L"} ${pt.x.toFixed(2)} ${pt.y.toFixed(2)}`)
    .join(" ");
  const last = points[points.length - 1];
  const first = points[0];
  const areaPath = `${linePath} L ${last.x.toFixed(2)} ${(height - pad).toFixed(2)} L ${first.x.toFixed(2)} ${(height - pad).toFixed(2)} Z`;

  let lengthApprox = 0;
  for (let i = 1; i < points.length; i++) {
    lengthApprox += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
  }
  return { linePath, areaPath, points, min, max, lengthApprox };
}

/** Compact live-draw stock / metric sparkline card with gradient area fill, pulsing end dot, and delta badge. */
export const SparklineCard2D: React.FC<{
  title: string;
  value: string;
  delta?: string;
  positive?: boolean;
  series: readonly number[];
  theme?: CardThemeName;
  accentColor?: string;
  width?: number;
  chartHeight?: number;
  delay?: number;
  frame?: number;
  fps?: number;
  style?: React.CSSProperties;
}> = ({
  title,
  value,
  delta,
  positive = true,
  series,
  theme = "darkDoc",
  accentColor,
  width = 460,
  chartHeight = 130,
  delay = 0,
  frame: frameIn,
  fps: fpsIn,
  style,
}) => {
  const { frame, fps } = useTiming(frameIn, fpsIn);
  const th = CARD_THEMES[theme] ?? CARD_THEMES.darkDoc;
  const col = accentColor ?? (positive ? "#22c55e" : "#ef4444");
  const sp = spring({ frame: Math.max(0, frame - delay), fps, config: MOTION_THEME.spring.snappy });
  const drawU = interpolate(frame, [delay + 3, delay + 25], [0, 1], CLAMP);
  const draw = 1 - Math.pow(1 - drawU, 4);
  const chartW = Math.max(160, width - 56);
  const spark = computeSparklinePath(series, chartW, chartHeight, 10);
  const endPt = spark.points[spark.points.length - 1];
  const pulse = 1 + 0.25 * Math.sin((frame / Math.max(1, fps)) * Math.PI * 3);
  const gradId = `spark-grad-${title.replace(/[^a-zA-Z0-9]/g, "")}`;

  return (
    <div
      style={{
        width,
        background: th.card,
        border: `2px solid ${th.border}`,
        borderRadius: 26,
        padding: "24px 28px",
        fontFamily: MOTION_THEME.font,
        boxShadow: "0 22px 48px rgba(0,0,0,0.34)",
        opacity: frame < delay ? 0 : Math.min(1, sp * 1.25),
        transform: `translateY(${interpolate(sp, [0, 1], [26, 0], CLAMP).toFixed(1)}px) scale(${interpolate(sp, [0, 1], [0.94, 1], CLAMP).toFixed(4)})`,
        ...style,
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
        <span style={{ fontSize: 20, fontWeight: 800, color: th.muted, textTransform: "uppercase", letterSpacing: 1 }}>{title}</span>
        {delta ? (
          <span
            style={{
              padding: "4px 12px",
              borderRadius: 999,
              fontSize: 18,
              fontWeight: 900,
              color: col,
              background: `${col}22`,
              border: `1.5px solid ${col}55`,
            }}
          >
            {delta}
          </span>
        ) : null}
      </div>
      <div style={{ fontSize: 52, fontWeight: 900, color: th.text, marginTop: 6, lineHeight: 1.05, fontVariantNumeric: "tabular-nums" }}>
        {value}
      </div>
      <svg width={chartW} height={chartHeight} style={{ display: "block", marginTop: 12 }}>
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={col} stopOpacity={0.34 * draw} />
            <stop offset="100%" stopColor={col} stopOpacity={0.0} />
          </linearGradient>
        </defs>
        {spark.areaPath ? <path d={spark.areaPath} fill={`url(#${gradId})`} /> : null}
        {spark.linePath ? (
          <path
            d={spark.linePath}
            fill="none"
            stroke={col}
            strokeWidth={4.5}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray={Math.max(1, spark.lengthApprox)}
            strokeDashoffset={(1 - draw) * Math.max(1, spark.lengthApprox)}
          />
        ) : null}
        {endPt && draw > 0.92 ? (
          <>
            <circle cx={endPt.x} cy={endPt.y} r={11 * pulse} fill={col} opacity={0.28} />
            <circle cx={endPt.x} cy={endPt.y} r={5.5} fill={col} stroke="#ffffff" strokeWidth={2} />
          </>
        ) : null}
      </svg>
    </div>
  );
};
