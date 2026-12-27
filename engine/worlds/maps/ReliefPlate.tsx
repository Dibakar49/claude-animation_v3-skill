// Bathymetry / topographic relief plate with hypsometric isolines, depth legend, sonar sweep, compass rose, and coordinate frame.
import React, { useMemo } from "react";
import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { h1 } from "../../core/random.ts";

export interface ReliefPlateProps {
  title?: string;
  regionLabel?: string;
  latLabel?: string;
  lonLabel?: string;
  accent?: string;
  oceanTop?: string;
  oceanBottom?: string;
  contours?: number;
  sonar?: boolean;
  width?: number;
  height?: number;
  children?: React.ReactNode;
  style?: React.CSSProperties;
}

function contourPath(cx: number, cy: number, rx: number, ry: number, seed: number, wobble = 0.16, steps = 72): string {
  const p1 = h1(seed * 7 + 1) * Math.PI * 2;
  const p2 = h1(seed * 13 + 3) * Math.PI * 2;
  const p3 = h1(seed * 19 + 5) * Math.PI * 2;
  const pts: string[] = [];
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    const mod = 1 + wobble * (0.55 * Math.sin(2 * a + p1) + 0.3 * Math.cos(3 * a + p2) + 0.15 * Math.sin(5 * a + p3));
    const x = cx + Math.cos(a) * rx * mod;
    const y = cy + Math.sin(a) * ry * mod;
    pts.push(`${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`);
  }
  return pts.join(" ") + " Z";
}

const BAND_COLORS = ["#082336", "#0b324a", "#0f4361", "#145778", "#1b6d90", "#2484a6", "#319cbc", "#46b6d0", "#65cfe2"];

export const ReliefPlate: React.FC<ReliefPlateProps> = ({
  title,
  regionLabel,
  latLabel = "28°N",
  lonLabel = "77°E",
  accent = "#38bdf8",
  oceanTop = "#134d6b",
  oceanBottom = "#061b29",
  contours = 9,
  sonar = true,
  width = 1080,
  height = 960,
  children,
  style,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const fade = interpolate(t, [0, 0.32], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  const layers = useMemo(() => {
    const c1 = [width * 0.44, height * 0.49] as const;
    const c2 = [width * 0.69, height * 0.35] as const;
    const list: { d: string; color: string; fillOp: number; strokeOp: number; major: boolean; label?: string; lx?: number; ly?: number }[] = [];
    for (let i = contours; i >= 1; i--) {
      const idx = Math.max(0, Math.min(BAND_COLORS.length - 1, contours - i));
      const rx = 92 + i * 54;
      const ry = 68 + i * 40;
      const isMaj = i % 3 === 0;
      list.push({
        d: contourPath(c1[0], c1[1], rx, ry, 11 + i, 0.22),
        color: BAND_COLORS[idx],
        fillOp: 0.42,
        strokeOp: isMaj ? 0.5 : 0.22,
        major: isMaj,
        label: isMaj ? `-${(contours + 1 - i) * 1100}m` : undefined,
        lx: c1[0] - rx * 0.52,
        ly: c1[1] - ry * 0.52,
      });
    }
    for (let i = Math.max(3, Math.floor(contours * 0.55)); i >= 1; i--) {
      list.push({
        d: contourPath(c2[0], c2[1], 52 + i * 36, 40 + i * 26, 71 + i, 0.2),
        color: BAND_COLORS[Math.min(BAND_COLORS.length - 1, 5 - Math.min(4, i))],
        fillOp: 0.32,
        strokeOp: 0.24,
        major: false,
      });
    }
    return list;
  }, [contours, width, height]);

  const gridStep = 120;
  const cols = Math.ceil(width / gridStep);
  const rows = Math.ceil(height / gridStep);
  const sweepDeg = (t * 42) % 360;
  const cxR = width * 0.44;
  const cyR = height * 0.49;
  const pulse = (t * 0.7) % 1;

  return (
    <div style={{ position: "relative", width, height, overflow: "hidden", background: oceanBottom, ...style }}>
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={{ position: "absolute", inset: 0 }}>
        <defs>
          <radialGradient id="relief-bg" cx="46%" cy="46%" r="76%">
            <stop offset="0%" stopColor={oceanTop} />
            <stop offset="68%" stopColor={oceanBottom} />
            <stop offset="100%" stopColor="#030f18" />
          </radialGradient>
          <radialGradient id="relief-vig" cx="50%" cy="50%" r="74%">
            <stop offset="56%" stopColor="rgba(0,0,0,0)" />
            <stop offset="100%" stopColor="rgba(2,8,14,0.56)" />
          </radialGradient>
          <linearGradient id="relief-sweep" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor={accent} stopOpacity={0.34} />
            <stop offset="100%" stopColor={accent} stopOpacity={0} />
          </linearGradient>
        </defs>

        <rect width={width} height={height} fill="url(#relief-bg)" />

        {/* Graticule */}
        {Array.from({ length: cols }, (_, c) => (
          <line key={`v-${c}`} x1={c * gridStep} y1={0} x2={c * gridStep} y2={height} stroke="rgba(165,222,242,0.1)" strokeWidth={1} />
        ))}
        {Array.from({ length: rows }, (_, r) => (
          <line key={`h-${r}`} x1={0} y1={r * gridStep} x2={width} y2={r * gridStep} stroke="rgba(165,222,242,0.1)" strokeWidth={1} />
        ))}

        {/* Hypsometric organic bathymetry isolines */}
        {layers.map((ly, i) => (
          <g key={i}>
            <path
              d={ly.d}
              fill={ly.color}
              fillOpacity={ly.fillOp}
              stroke={ly.major ? "#a4ecff" : "#6bc8e2"}
              strokeOpacity={ly.strokeOp}
              strokeWidth={ly.major ? 2.2 : 1.1}
            />
            {ly.label && ly.lx !== undefined && ly.ly !== undefined && (
              <text x={ly.lx} y={ly.ly} fill="rgba(210,244,255,0.68)" fontSize={12} fontFamily="Space Mono, monospace" fontWeight={700}>
                {ly.label}
              </text>
            )}
          </g>
        ))}

        {/* Radar crosshairs, sonar sweep & ping marker */}
        {sonar && (
          <g>
            <line x1={cxR - 300} y1={cyR} x2={cxR + 300} y2={cyR} stroke="rgba(140,224,248,0.16)" strokeWidth={1} strokeDasharray="4 6" />
            <line x1={cxR} y1={cyR - 300} x2={cxR} y2={cyR + 300} stroke="rgba(140,224,248,0.16)" strokeWidth={1} strokeDasharray="4 6" />
            <circle cx={cxR} cy={cyR} r={140} fill="none" stroke="rgba(140,224,248,0.22)" strokeWidth={1.3} strokeDasharray="6 8" />
            <circle cx={cxR} cy={cyR} r={280} fill="none" stroke="rgba(140,224,248,0.16)" strokeWidth={1.3} strokeDasharray="6 8" />
            <circle cx={cxR} cy={cyR} r={52 + pulse * 240} fill="none" stroke={accent} strokeWidth={2.2} opacity={(1 - pulse) * 0.48} />
            <g transform={`translate(${cxR},${cyR}) rotate(${sweepDeg})`}>
              <path d="M 0 0 L 290 -44 A 294 294 0 0 1 290 44 Z" fill="url(#relief-sweep)" />
              <line x1={0} y1={0} x2={290} y2={0} stroke={accent} strokeOpacity={0.62} strokeWidth={1.8} />
            </g>
            <circle cx={cxR} cy={cyR} r={7} fill={accent} stroke="#061b29" strokeWidth={2.4} />
          </g>
        )}

        {/* Border frame & tick marks */}
        <rect x={18} y={18} width={width - 36} height={height - 36} fill="none" stroke="rgba(165,222,242,0.26)" strokeWidth={1.4} />
        {Array.from({ length: Math.floor((width - 72) / 80) }, (_, i) => (
          <line key={`tkx-${i}`} x1={48 + i * 80} y1={18} x2={48 + i * 80} y2={28} stroke="rgba(165,222,242,0.38)" strokeWidth={1.4} />
        ))}
        {Array.from({ length: Math.floor((height - 72) / 80) }, (_, i) => (
          <line key={`tky-${i}`} x1={18} y1={48 + i * 80} x2={28} y2={48 + i * 80} stroke="rgba(165,222,242,0.38)" strokeWidth={1.4} />
        ))}

        {/* Compass rose */}
        <g transform={`translate(${width - 88}, 92)`} opacity={0.92}>
          <circle r={40} fill="rgba(6,24,38,0.84)" stroke="rgba(190,234,250,0.4)" strokeWidth={1.6} />
          <line x1={-34} y1={0} x2={34} y2={0} stroke="rgba(255,255,255,0.22)" strokeWidth={1.2} />
          <line x1={0} y1={-34} x2={0} y2={34} stroke="rgba(255,255,255,0.22)" strokeWidth={1.2} />
          <g transform={`rotate(${Math.sin(t * 0.45) * 4})`}>
            <polygon points="0,-28 7,0 0,-5 -7,0" fill={accent} />
            <polygon points="0,28 7,0 0,5 -7,0" fill="rgba(255,255,255,0.52)" />
          </g>
          <text x={0} y={-46} textAnchor="middle" fill="#f8fafc" fontSize={13} fontWeight={700} fontFamily="Space Mono, monospace">N</text>
          <text x={48} y={4} textAnchor="middle" fill="rgba(220,240,250,0.72)" fontSize={11} fontFamily="Space Mono, monospace">E</text>
          <text x={0} y={55} textAnchor="middle" fill="rgba(220,240,250,0.72)" fontSize={11} fontFamily="Space Mono, monospace">S</text>
          <text x={-48} y={4} textAnchor="middle" fill="rgba(220,240,250,0.72)" fontSize={11} fontFamily="Space Mono, monospace">W</text>
        </g>

        <rect width={width} height={height} fill="url(#relief-vig)" />
      </svg>

      {children}

      {/* Depth elevation legend bar */}
      <div
        style={{
          position: "absolute",
          right: 34,
          bottom: 30,
          padding: "10px 14px",
          borderRadius: 12,
          background: "rgba(6, 20, 32, 0.84)",
          border: "1px solid rgba(165,222,242,0.24)",
          fontFamily: "Space Mono, monospace",
          fontSize: 12,
          color: "rgba(226, 242, 255, 0.85)",
          opacity: fade,
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", width: 170, marginBottom: 5 }}>
          <span>0m</span>
          <span>-5.5km</span>
          <span>-11km</span>
        </div>
        <div style={{ width: 170, height: 10, borderRadius: 99, background: `linear-gradient(90deg, ${BAND_COLORS[8]}, ${BAND_COLORS[4]}, ${BAND_COLORS[0]})` }} />
      </div>

      {/* Coordinate pill readout */}
      <div
        style={{
          position: "absolute",
          left: 34,
          bottom: 30,
          display: "flex",
          gap: 14,
          padding: "10px 18px",
          borderRadius: 12,
          background: "rgba(6, 20, 32, 0.84)",
          border: "1px solid rgba(165,222,242,0.24)",
          fontFamily: "Space Mono, monospace",
          fontSize: 16,
          color: "rgba(226, 242, 255, 0.88)",
          opacity: fade,
        }}
      >
        <span>{latLabel}</span>
        <span>{lonLabel}</span>
        {regionLabel && <span style={{ color: accent, fontWeight: 700 }}>{regionLabel}</span>}
      </div>

      {title && (
        <div
          style={{
            position: "absolute",
            left: 34,
            top: 32,
            padding: "12px 22px",
            borderRadius: 12,
            background: "rgba(6, 20, 32, 0.86)",
            border: "1px solid rgba(255,255,255,0.18)",
            borderLeft: `4px solid ${accent}`,
            fontFamily: "Poppins, sans-serif",
            fontWeight: 800,
            fontSize: 28,
            color: "#f8fafc",
            opacity: fade,
          }}
        >
          {title}
        </div>
      )}
    </div>
  );
};
