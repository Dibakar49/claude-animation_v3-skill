// Orthographic animated globe reveal using d3-geo geoOrthographic + geoInterpolate + topojson-client.
import { geoGraticule10, geoInterpolate, geoOrthographic, geoPath } from "d3-geo";
import React, { useMemo } from "react";
import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import type { Topology } from "topojson-specification";
import { h1 } from "../../core/random.ts";
import { buildIndiaCrownFeature, buildIndiaCrownOuterLine, normalizeFeatures, useWorldTopology } from "./Map2D.tsx";

export type GlobeTheme = "deepOcean" | "earth" | "monochrome";

export interface GlobePin {
  lon: number;
  lat: number;
  label?: string;
  color?: string;
}

export interface GlobeDangerRing {
  lon: number;
  lat: number;
  radiusDeg?: number;
  color?: string;
}

export interface Globe3DProps {
  theme?: GlobeTheme;
  startLon?: number;
  endLon?: number;
  tilt?: number;
  radiusPct?: number;
  durationSec?: number;
  routeArc?: [number, number][]; // [[lon, lat], ...]
  routeColor?: string;
  routeStartAt?: number;
  routeDur?: number;
  dangerRings?: GlobeDangerRing[];
  pins?: GlobePin[];
  title?: string;
  width?: number;
  height?: number;
  topology?: Topology;
  topoUrl?: string;
  style?: React.CSSProperties;
}

const THEMES: Record<GlobeTheme, { bgTop: string; bgBot: string; oceanC: string; oceanE: string; land: string; border: string; grat: string; rim: string; spec: string }> = {
  deepOcean: { bgTop: "#04111a", bgBot: "#082434", oceanC: "#146e88", oceanE: "#062535", land: "#4e8a72", border: "rgba(162,226,204,0.48)", grat: "rgba(120,210,235,0.18)", rim: "#5de0ff", spec: "rgba(180,245,255,0.22)" },
  earth: { bgTop: "#060914", bgBot: "#0e172a", oceanC: "#2a84c8", oceanE: "#0b2e5e", land: "#78a65a", border: "rgba(232,244,216,0.45)", grat: "rgba(180,220,255,0.14)", rim: "#7fd2ff", spec: "rgba(220,242,255,0.26)" },
  monochrome: { bgTop: "#090b0d", bgBot: "#14181c", oceanC: "#282e34", oceanE: "#0e1114", land: "#6c767c", border: "rgba(210,228,224,0.45)", grat: "rgba(180,200,205,0.14)", rim: "#8ce1d2", spec: "rgba(220,248,242,0.18)" },
};

const easeInOut = (u: number) => {
  const x = Math.max(0, Math.min(1, u));
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};

function denseGreatCircle(pts: [number, number][], segSteps = 28): [number, number][] {
  if (pts.length < 2) return pts;
  const out: [number, number][] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const interp = geoInterpolate(pts[i], pts[i + 1]);
    for (let k = 0; k < segSteps; k++) out.push(interp(k / segSteps));
  }
  out.push(pts[pts.length - 1]);
  return out;
}

export const Globe3D: React.FC<Globe3DProps> = ({
  theme = "deepOcean",
  startLon = -120,
  endLon = 72,
  tilt = -16,
  radiusPct = 0.4,
  durationSec = 3.0,
  routeArc = [],
  routeColor = "#ffd447",
  routeStartAt = 0.1,
  routeDur = 2.0,
  dangerRings = [],
  pins = [],
  title,
  width = 1080,
  height = 960,
  topology,
  topoUrl,
  style,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const th = THEMES[theme];
  const topo = useWorldTopology(topology, topoUrl);

  const countries = useMemo(() => (topo ? normalizeFeatures(topo) : []), [topo]);
  const indiaCrown = useMemo(() => buildIndiaCrownFeature(), []);
  const indiaCrownOuter = useMemo(() => buildIndiaCrownOuterLine(), []);
  const grat = useMemo(() => geoGraticule10(), []);
  const stars = useMemo(
    () =>
      Array.from({ length: 58 }, (_, i) => ({
        x: h1(i * 13 + 2) * width,
        y: h1(i * 19 + 5) * height,
        r: 1.0 + h1(i * 23 + 7) * 1.9,
        phase: h1(i * 29) * Math.PI * 2,
      })),
    [width, height],
  );
  const denseRoute = useMemo(() => denseGreatCircle(routeArc, 28), [routeArc]);

  const u = easeInOut(t / Math.max(0.01, durationSec));
  const lon = startLon + (endLon - startLon) * u;
  const r = Math.min(width, height) * radiusPct;
  const cx = width / 2;
  const cy = height / 2;

  const proj = geoOrthographic().scale(r).translate([cx, cy]).rotate([-lon, tilt, 0]).clipAngle(90);
  const path = geoPath(proj);

  const uRoute = routeArc.length >= 2 ? easeInOut((t - routeStartAt) / Math.max(0.1, routeDur)) : 0;
  const drawnCount = denseRoute.length >= 2 ? Math.max(2, Math.round(denseRoute.length * Math.max(0.08, uRoute))) : 0;
  const drawnCoords = drawnCount >= 2 ? denseRoute.slice(0, drawnCount) : [];
  const routeD = drawnCoords.length >= 2 ? path({ type: "LineString", coordinates: drawnCoords }) : null;
  const guideD = denseRoute.length >= 2 ? path({ type: "LineString", coordinates: denseRoute }) : null;
  const headCoord = drawnCoords.length > 0 ? drawnCoords[drawnCoords.length - 1] : null;
  const headPt = headCoord ? proj(headCoord) : null;
  const pulse = (t * 1.35) % 1;

  return (
    <div style={{ position: "relative", width, height, overflow: "hidden", background: `linear-gradient(180deg, ${th.bgTop} 0%, ${th.bgBot} 100%)`, ...style }}>
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
        <defs>
          <radialGradient id={`g3d-ocean-${theme}`} cx="36%" cy="32%" r="74%">
            <stop offset="0%" stopColor={th.oceanC} />
            <stop offset="72%" stopColor={th.oceanE} />
            <stop offset="100%" stopColor="#020b12" />
          </radialGradient>
          <radialGradient id={`g3d-halo-${theme}`} cx="50%" cy="50%" r="50%">
            <stop offset="80%" stopColor={th.rim} stopOpacity={0} />
            <stop offset="92%" stopColor={th.rim} stopOpacity={0.38} />
            <stop offset="100%" stopColor={th.rim} stopOpacity={0} />
          </radialGradient>
          <radialGradient id={`g3d-term-${theme}`} cx="30%" cy="28%" r="78%">
            <stop offset="0%" stopColor={th.spec} stopOpacity={0.9} />
            <stop offset="46%" stopColor="rgba(0,0,0,0)" />
            <stop offset="84%" stopColor="rgba(2,6,16,0.48)" />
            <stop offset="100%" stopColor="rgba(1,4,12,0.72)" />
          </radialGradient>
          <filter id="g3d-glow" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="5" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Subtle deep-space stars */}
        {stars.map((s, i) => (
          <circle key={`st-${i}`} cx={s.x} cy={s.y} r={s.r} fill="#dceeff" opacity={0.22 + 0.35 * (0.5 + 0.5 * Math.sin(t * 1.8 + s.phase))} />
        ))}

        {/* Atmosphere halo */}
        <circle cx={cx} cy={cy} r={r * 1.16} fill={`url(#g3d-halo-${theme})`} />
        {/* Ocean sphere */}
        <circle cx={cx} cy={cy} r={r} fill={`url(#g3d-ocean-${theme})`} stroke={th.rim} strokeOpacity={0.55} strokeWidth={2.2} />
        {/* Graticule */}
        <path d={path(grat) ?? ""} fill="none" stroke={th.grat} strokeWidth={1.0} />

        {/* Countries */}
        {countries.map((f, i) => {
          const d = path(f);
          if (!d) return null;
          return <path key={i} d={d} fill={th.land} stroke={th.border} strokeWidth={0.95} strokeLinejoin="round" />;
        })}
        {/* Seamless India Jammu & Kashmir + Ladakh crown */}
        {(() => {
          const cp = path(indiaCrown);
          const co = path(indiaCrownOuter);
          if (!cp) return null;
          return (
            <g>
              <path d={cp} fill={th.land} stroke="none" />
              {co && <path d={co} fill="none" stroke={th.border} strokeWidth={0.95} strokeLinecap="round" strokeLinejoin="round" />}
            </g>
          );
        })()}

        {/* 3D directional terminator shadow + specular glint */}
        <circle cx={cx} cy={cy} r={r} fill={`url(#g3d-term-${theme})`} style={{ pointerEvents: "none" }} />

        {/* Danger rings */}
        {dangerRings.map((dr, i) => {
          const pt = proj([dr.lon, dr.lat]);
          if (!pt) return null;
          const baseR = ((dr.radiusDeg ?? 8) / 90) * r;
          const col = dr.color ?? "#ff5a4d";
          return (
            <g key={`dr-${i}`}>
              <circle cx={pt[0]} cy={pt[1]} r={baseR * (0.55 + pulse * 0.9)} fill="none" stroke={col} strokeWidth={3} opacity={(1 - pulse) * 0.85} />
              <circle cx={pt[0]} cy={pt[1]} r={baseR * 0.34} fill={col} fillOpacity={0.32} stroke={col} strokeWidth={2} />
            </g>
          );
        })}

        {/* Full faint great-circle corridor guide */}
        {guideD && (
          <path d={guideD} fill="none" stroke={routeColor} strokeOpacity={0.28} strokeWidth={2.4} strokeDasharray="6 9" strokeLinecap="round" />
        )}

        {/* Active great-circle route arc */}
        {routeD && (
          <g>
            <path
              d={routeD}
              fill="none"
              stroke={routeColor}
              strokeWidth={4.8}
              strokeLinecap="round"
              filter="url(#g3d-glow)"
            />
            <path
              d={routeD}
              fill="none"
              stroke="#fff8db"
              strokeWidth={1.8}
              strokeDasharray="10 10"
              strokeDashoffset={-t * 42}
              strokeLinecap="round"
            />
          </g>
        )}
        {headPt && (
          <g>
            <circle cx={headPt[0]} cy={headPt[1]} r={12} fill={routeColor} opacity={0.38} />
            <circle cx={headPt[0]} cy={headPt[1]} r={6} fill="#ffffff" stroke={routeColor} strokeWidth={2.5} />
          </g>
        )}

        {/* Crisp pill-labeled pins */}
        {pins.map((p, i) => {
          const pt = proj([p.lon, p.lat]);
          if (!pt) return null;
          const col = p.color ?? "#ffd447";
          const pillW = p.label ? p.label.length * 12.5 + 26 : 0;
          return (
            <g key={`gp-${i}`} transform={`translate(${pt[0]},${pt[1]})`}>
              <circle r={11} fill={col} opacity={0.26} />
              <circle r={6.5} fill={col} stroke="#07101d" strokeWidth={2.4} />
              {p.label && (
                <g transform="translate(14, -18)">
                  <rect x={0} y={0} width={pillW} height={34} rx={10} fill="rgba(6,14,24,0.88)" stroke={col} strokeWidth={1.8} />
                  <text x={13} y={23} fill="#f8fafc" fontFamily="Poppins, sans-serif" fontSize={18} fontWeight={700}>
                    {p.label}
                  </text>
                </g>
              )}
            </g>
          );
        })}
      </svg>

      {title && (
        <div
          style={{
            position: "absolute",
            left: 34,
            top: 28,
            padding: "10px 20px",
            borderRadius: 14,
            background: "rgba(6, 16, 28, 0.78)",
            border: "1px solid rgba(255,255,255,0.16)",
            borderLeft: `4px solid ${th.rim}`,
            fontFamily: "Poppins, sans-serif",
            fontWeight: 800,
            fontSize: 28,
            color: "#f8fafc",
            opacity: interpolate(t, [0, 0.3], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
          }}
        >
          {title}
        </div>
      )}
    </div>
  );
};
