import React from "react";
import { Box, Skeleton, Typography } from "@mui/material";
import TrendingUpRounded from "@mui/icons-material/TrendingUpRounded";
import TrendingDownRounded from "@mui/icons-material/TrendingDownRounded";
import TrendingFlatRounded from "@mui/icons-material/TrendingFlatRounded";
import InsightsRounded from "@mui/icons-material/InsightsRounded";
import { fontBody } from "../Users/usersShared";

export const CHART = {
  green: "#1F6B5C",
  teal: "#0F3D3E",
  mid: "#2F6F6A",
  amber: "#E0A106",
  sage: "#8FC1B5",
  mint: "#CFE6DF",
  sand: "#F2D68A",
  grid: "rgba(15,61,62,0.08)",
  axis: "rgba(15,61,62,0.55)",
  muted: "rgba(15,61,62,0.62)",
};

export const PIE_COLORS = [CHART.green, CHART.amber, CHART.sage, CHART.teal, CHART.sand];

export const axisProps = {
  tick: { fill: CHART.axis, fontSize: 11, fontFamily: fontBody },
  tickLine: false,
  axisLine: false,
};

export const cardShellSx = {
  bgcolor: "#fff",
  borderRadius: "18px",
  border: "1px solid rgba(15,61,62,0.09)",
  boxShadow: "0 18px 36px -28px rgba(10,44,45,0.5)",
  p: { xs: 1.75, sm: 2.25 },
  minWidth: 0,
  display: "flex",
  flexDirection: "column",
};

/** Grid cell spanning `span` of 12 columns on desktop, `md` of 12 on tablets, full width on phones. */
export function Cell({ span = 12, md, children, sx }) {
  return (
    <Box
      sx={{
        gridColumn: { xs: "1 / -1", md: `span ${md ?? Math.max(span, 6)}`, lg: `span ${span}` },
        minWidth: 0,
        display: "flex",
        ...sx,
      }}
    >
      {children}
    </Box>
  );
}

export function ChartCard({ title, subtitle, action, children, height = 280, loading }) {
  return (
    <Box sx={{ ...cardShellSx, flex: 1 }}>
      <Box sx={{ display: "flex", alignItems: "flex-start", gap: 1, mb: 1.5 }}>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography sx={{ fontFamily: fontBody, fontWeight: 800, fontSize: "0.98rem", color: CHART.teal }}>
            {title}
          </Typography>
          {subtitle ? (
            <Typography sx={{ fontFamily: fontBody, fontSize: "0.78rem", color: CHART.muted, mt: 0.25 }}>
              {subtitle}
            </Typography>
          ) : null}
        </Box>
        {action}
      </Box>
      <Box sx={{ height, minWidth: 0, position: "relative" }}>
        {loading ? <Skeleton variant="rounded" height="100%" sx={{ borderRadius: 3 }} /> : children}
      </Box>
    </Box>
  );
}

export function EmptyChart({ message = "No data for this period yet." }) {
  return (
    <Box
      sx={{
        height: "100%",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 1,
        borderRadius: 3,
        border: "1px dashed rgba(15,61,62,0.18)",
        bgcolor: "#F8FBF9",
        textAlign: "center",
        px: 2,
      }}
    >
      <InsightsRounded sx={{ color: CHART.sage, fontSize: 36 }} />
      <Typography sx={{ fontFamily: fontBody, color: CHART.muted, fontSize: "0.85rem" }}>{message}</Typography>
    </Box>
  );
}

export function ChartTooltip({ active, payload, label, formatLabel }) {
  if (!active || !payload?.length) return null;
  return (
    <Box
      sx={{
        bgcolor: CHART.teal,
        color: "#fff",
        borderRadius: 2,
        px: 1.5,
        py: 1,
        boxShadow: "0 10px 24px rgba(10,44,45,0.3)",
        fontFamily: fontBody,
        minWidth: 120,
      }}
    >
      {label !== undefined && label !== "" ? (
        <Typography sx={{ fontFamily: fontBody, fontWeight: 800, fontSize: "0.8rem", mb: 0.5 }}>
          {formatLabel ? formatLabel(label, payload) : label}
        </Typography>
      ) : null}
      {payload.map((p) => (
        <Box key={p.dataKey ?? p.name} sx={{ display: "flex", alignItems: "center", gap: 1, fontSize: "0.78rem" }}>
          <Box sx={{ width: 8, height: 8, borderRadius: "50%", bgcolor: p.color || p.payload?.fill }} />
          <Box sx={{ flex: 1, opacity: 0.85 }}>{p.name}</Box>
          <Box sx={{ fontWeight: 800 }}>{Number(p.value).toLocaleString()}</Box>
        </Box>
      ))}
    </Box>
  );
}

export function TrendBadge({ value }) {
  if (value === null || value === undefined) {
    return <BadgeShell color={CHART.green} bg="rgba(31,107,92,0.1)" icon={<TrendingUpRounded sx={{ fontSize: 15 }} />} label="New" />;
  }
  if (value === 0) {
    return <BadgeShell color={CHART.muted} bg="rgba(15,61,62,0.06)" icon={<TrendingFlatRounded sx={{ fontSize: 15 }} />} label="0%" />;
  }
  const up = value > 0;
  return (
    <BadgeShell
      color={up ? CHART.green : "#B3261E"}
      bg={up ? "rgba(31,107,92,0.1)" : "rgba(179,38,30,0.08)"}
      icon={up ? <TrendingUpRounded sx={{ fontSize: 15 }} /> : <TrendingDownRounded sx={{ fontSize: 15 }} />}
      label={`${up ? "+" : ""}${value}%`}
    />
  );
}

function BadgeShell({ color, bg, icon, label }) {
  return (
    <Box
      sx={{
        display: "inline-flex",
        alignItems: "center",
        gap: 0.4,
        px: 0.9,
        py: 0.25,
        borderRadius: 99,
        bgcolor: bg,
        color,
        fontFamily: fontBody,
        fontWeight: 800,
        fontSize: "0.72rem",
      }}
    >
      {icon}
      {label}
    </Box>
  );
}

export function KpiCard({ icon, label, value, hint, accent = CHART.green, badge, footer, loading }) {
  return (
    <Box sx={{ ...cardShellSx, position: "relative", overflow: "hidden", flex: 1, gap: 1 }}>
      <Box
        sx={{
          position: "absolute",
          top: -40,
          right: -40,
          width: 120,
          height: 120,
          borderRadius: "50%",
          background: `radial-gradient(circle, ${accent}22 0%, transparent 70%)`,
        }}
      />
      <Box sx={{ display: "flex", alignItems: "center", gap: 1.25 }}>
        <Box
          sx={{
            width: 40,
            height: 40,
            borderRadius: "12px",
            display: "grid",
            placeItems: "center",
            bgcolor: `${accent}1A`,
            color: accent,
            flexShrink: 0,
          }}
        >
          {icon}
        </Box>
        <Typography
          sx={{ fontFamily: fontBody, fontWeight: 700, fontSize: "0.8rem", color: CHART.muted, flex: 1, minWidth: 0 }}
          noWrap
        >
          {label}
        </Typography>
        {!loading && badge}
      </Box>
      {loading ? (
        <Skeleton width="60%" height={44} />
      ) : (
        <Typography
          sx={{ fontFamily: fontBody, fontWeight: 800, fontSize: { xs: "1.6rem", sm: "1.85rem" }, color: CHART.teal, lineHeight: 1.1 }}
        >
          {value}
        </Typography>
      )}
      {hint ? (
        <Typography sx={{ fontFamily: fontBody, fontSize: "0.76rem", color: CHART.muted }}>{loading ? " " : hint}</Typography>
      ) : null}
      {!loading && footer}
    </Box>
  );
}

/** Thin progress bar used inside KPI cards. */
export function MiniProgress({ value, color = CHART.green }) {
  const pct = Math.max(0, Math.min(100, value || 0));
  return (
    <Box sx={{ height: 6, borderRadius: 99, bgcolor: "rgba(15,61,62,0.08)", overflow: "hidden" }}>
      <Box sx={{ width: `${pct}%`, height: "100%", borderRadius: 99, bgcolor: color, transition: "width .6s ease" }} />
    </Box>
  );
}

export function LegendDot({ color, label, value }) {
  return (
    <Box sx={{ display: "flex", alignItems: "center", gap: 1, fontFamily: fontBody, fontSize: "0.8rem" }}>
      <Box sx={{ width: 10, height: 10, borderRadius: "3px", bgcolor: color, flexShrink: 0 }} />
      <Box sx={{ flex: 1, color: CHART.muted }}>{label}</Box>
      <Box sx={{ fontWeight: 800, color: CHART.teal }}>{Number(value).toLocaleString()}</Box>
    </Box>
  );
}
