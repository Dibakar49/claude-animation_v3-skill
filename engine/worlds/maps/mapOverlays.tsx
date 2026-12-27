// Track 4 Ultra — Broadcast Geopolitics Map HUDs & Auto-Framing Helpers:
// GeopoliticsHud2D, RegionStatCallout2D, FlightArcHud2D, computeGeoClusterBounds().
// 100% deterministic, themed cleanly for Map2D / Globe3D / ReliefPlate.
import React from "react";
import { AbsoluteFill, interpolate, spring } from "remotion";
import { CLAMP, MOTION_THEME, useTiming } from "../../core/safeZones.ts";
import { formatDistanceKm } from "./mapDirector.ts";

const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));

// ─── 1. computeGeoClusterBounds ──────────────────────────────────────────────

export interface GeoClusterBounds {
  center: [number, number];
  spanLon: number;
  spanLat: number;
  suggestedZoom: number;
}

/** Pure deterministic bounding-box, centroid, and auto-zoom calculator for any set of [lon, lat] hubs. */
export function computeGeoClusterBounds(points: readonly [number, number][]): GeoClusterBounds {
  if (points.length === 0) {
    return { center: [0, 20], spanLon: 0, spanLat: 0, suggestedZoom: 1 };
  }
  let minLon = Infinity;
  let maxLon = -Infinity;
  let minLat = Infinity;
  let maxLat = -Infinity;
  for (const [lon, lat] of points) {
    if (lon < minLon) minLon = lon;
    if (lon > maxLon) maxLon = lon;
    if (lat < minLat) minLat = lat;
    if (lat > maxLat) maxLat = lat;
  }
  const spanLon = Math.max(0, maxLon - minLon);
  const spanLat = Math.max(0, maxLat - minLat);
  const center: [number, number] = [(minLon + maxLon) / 2, (minLat + maxLat) / 2];
  const dominantSpan = Math.max(spanLon, spanLat * 1.4, 4);
  const suggestedZoom = Math.max(1, Math.min(8, 120 / dominantSpan));
  return { center, spanLon, spanLat, suggestedZoom };
}

// ─── 2. GeopoliticsHud2D ─────────────────────────────────────────────────────

/** Broadcast editorial map telemetry overlay: live lat/lon, compass rose, and distance pill. */
export const GeopoliticsHud2D: React.FC<{
  center: [number, number];
  headingDeg?: number;
  distanceKm?: number;
  unit?: "km" | "mi";
  regionTitle?: string;
  accentColor?: string;
  position?: "topLeft" | "topRight" | "bottomLeft" | "bottomRight";
  compassPosition?: "topRight" | "topLeft" | "bottomRight" | "none";
}> = ({
  center,
  headingDeg = 0,
  distanceKm,
  unit = "km",
  regionTitle,
  accentColor = "#ffd23f",
  position = "topLeft",
  compassPosition = "topRight",
}) => {
  const [lon, lat] = center;
  const latStr = `${Math.abs(lat).toFixed(2)}°${lat >= 0 ? "N" : "S"}`;
  const lonStr = `${Math.abs(lon).toFixed(2)}°${lon >= 0 ? "E" : "W"}`;

  const cardPos: React.CSSProperties =
    position === "topRight"
      ? { top: 44, right: 44 }
      : position === "bottomLeft"
        ? { bottom: 44, left: 44 }
        : position === "bottomRight"
          ? { bottom: 44, right: 44 }
          : { top: 44, left: 44 };

  const compassPos: React.CSSProperties =
    compassPosition === "topLeft"
      ? { top: 44, left: 44 }
      : compassPosition === "bottomRight"
        ? { bottom: 44, right: 44 }
        : { top: 44, right: 44 };

  return (
    <AbsoluteFill style={{ pointerEvents: "none", fontFamily: "ui-monospace, Menlo, monospace" }}>
      {/* Coordinate & region pill */}
      <div
        style={{
          position: "absolute",
          ...cardPos,
          padding: "12px 20px",
          borderRadius: 16,
          background: "rgba(10, 15, 28, 0.88)",
          border: `1.5px solid ${accentColor}66`,
          boxShadow: "0 12px 30px rgba(0,0,0,0.45)",
        }}
      >
        {regionTitle ? (
          <div style={{ fontSize: 18, fontWeight: 900, color: accentColor, letterSpacing: 1.4, textTransform: "uppercase" }}>
            {regionTitle}
          </div>
        ) : null}
        <div style={{ fontSize: 20, fontWeight: 800, color: "#f8fafc", marginTop: regionTitle ? 3 : 0 }}>
          {latStr} · {lonStr}
        </div>
        {distanceKm !== undefined ? (
          <div style={{ fontSize: 17, fontWeight: 700, color: "#94a3b8", marginTop: 2 }}>
            DIST: {formatDistanceKm(distanceKm, unit)}
          </div>
        ) : null}
      </div>

      {/* Compass rose */}
      {compassPosition !== "none" && (
        <div
          style={{
            position: "absolute",
            ...compassPos,
            width: 78,
            height: 78,
            borderRadius: 999,
            background: "rgba(10, 15, 28, 0.88)",
            border: "2px solid rgba(255,255,255,0.22)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            boxShadow: "0 12px 28px rgba(0,0,0,0.45)",
          }}
        >
          <div style={{ position: "absolute", top: 6, fontSize: 13, fontWeight: 900, color: accentColor }}>N</div>
          <div
            style={{
              width: 4,
              height: 40,
              borderRadius: 4,
              background: `linear-gradient(180deg, #ef4444 0%, #ef4444 50%, #e2e8f0 50%, #e2e8f0 100%)`,
              transform: `rotate(${headingDeg.toFixed(1)}deg)`,
            }}
          />
        </div>
      )}
    </AbsoluteFill>
  );
};

// ─── 3. RegionStatCallout2D ──────────────────────────────────────────────────

/** Anchored map country/city stat popup card with accent bar and spring entrance. */
export const RegionStatCallout2D: React.FC<{
  region: string;
  stat: string;
  detail?: string;
  xPct?: number;
  yPct?: number;
  accentColor?: string;
  delay?: number;
  frame?: number;
  fps?: number;
}> = ({ region, stat, detail, xPct = 0.5, yPct = 0.38, accentColor = "#38bdf8", delay = 0, frame: frameIn, fps: fpsIn }) => {
  const { frame, fps } = useTiming(frameIn, fpsIn);
  const sp = spring({ frame: Math.max(0, frame - delay), fps, config: { damping: 16, stiffness: 170, mass: 0.7 } });

  return (
    <div
      style={{
        position: "absolute",
        left: `${(xPct * 100).toFixed(1)}%`,
        top: `${(yPct * 100).toFixed(1)}%`,
        transform: `translate(-50%, -50%) translateY(${interpolate(sp, [0, 1], [24, 0], CLAMP).toFixed(1)}px) scale(${interpolate(sp, [0, 1], [0.9, 1], CLAMP).toFixed(4)})`,
        opacity: frame < delay ? 0 : clamp01(sp * 1.25),
        padding: "18px 24px",
        borderRadius: 20,
        background: "rgba(10, 15, 28, 0.92)",
        border: `2px solid ${accentColor}`,
        boxShadow: `0 18px 42px rgba(0,0,0,0.55), 0 0 22px ${accentColor}33`,
        fontFamily: MOTION_THEME.font,
        minWidth: 240,
        pointerEvents: "none",
      }}
    >
      <div style={{ fontSize: 17, fontWeight: 900, color: accentColor, textTransform: "uppercase", letterSpacing: 1.2 }}>{region}</div>
      <div style={{ fontSize: 42, fontWeight: 900, color: "#ffffff", lineHeight: 1.05, marginTop: 4, fontVariantNumeric: "tabular-nums" }}>{stat}</div>
      {detail ? <div style={{ fontSize: 17, fontWeight: 600, color: "#cbd5e1", marginTop: 4 }}>{detail}</div> : null}
    </div>
  );
};

// ─── 4. FlightArcHud2D ───────────────────────────────────────────────────────

/** Live animated flight / maritime route progress strip synced to evaluateRouteTravel(). */
export const FlightArcHud2D: React.FC<{
  fromLabel: string;
  toLabel: string;
  progress: number; // 0..1
  distanceKm: number;
  unit?: "km" | "mi";
  icon?: string;
  accentColor?: string;
  style?: React.CSSProperties;
}> = ({ fromLabel, toLabel, progress, distanceKm, unit = "km", icon = "✈", accentColor = "#38bdf8", style }) => {
  const p = clamp01(progress);
  const coveredKm = distanceKm * p;

  return (
    <div
      style={{
        background: "rgba(10, 15, 28, 0.92)",
        border: "2px solid rgba(255,255,255,0.16)",
        borderRadius: 22,
        padding: "18px 26px",
        fontFamily: MOTION_THEME.font,
        boxShadow: "0 18px 42px rgba(0,0,0,0.5)",
        ...style,
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
        <span style={{ fontSize: 24, fontWeight: 900, color: "#ffffff" }}>{fromLabel}</span>
        <span style={{ fontSize: 18, fontWeight: 800, color: accentColor, fontVariantNumeric: "tabular-nums" }}>
          {formatDistanceKm(coveredKm, unit)} / {formatDistanceKm(distanceKm, unit)}
        </span>
        <span style={{ fontSize: 24, fontWeight: 900, color: "#ffffff" }}>{toLabel}</span>
      </div>
      <div style={{ position: "relative", marginTop: 14, height: 8, borderRadius: 999, background: "rgba(255,255,255,0.12)" }}>
        <div style={{ height: "100%", width: `${(p * 100).toFixed(1)}%`, borderRadius: 999, background: accentColor, boxShadow: `0 0 12px ${accentColor}` }} />
        <div
          style={{
            position: "absolute",
            left: `${(p * 100).toFixed(1)}%`,
            top: "50%",
            transform: "translate(-50%, -50%)",
            fontSize: 24,
            color: "#ffffff",
            textShadow: `0 0 14px ${accentColor}`,
          }}
        >
          {icon}
        </div>
      </div>
    </div>
  );
};
