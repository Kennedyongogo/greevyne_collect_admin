import React, { useCallback, useEffect, useMemo, useState } from "react";
import { MapContainer, TileLayer, Marker, Polyline, Popup, useMap, useMapEvents, CircleMarker } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { spiderfyDrivers } from "../utils/spiderfyDrivers";
import { motion, useReducedMotion } from "framer-motion";
import {
  Alert,
  Avatar,
  Box,
  Button,
  Card,
  Chip,
  Divider,
  LinearProgress,
  Skeleton,
  Stack,
  Typography,
} from "@mui/material";
import LocalShippingRoundedIcon from "@mui/icons-material/LocalShippingRounded";
import PeopleRoundedIcon from "@mui/icons-material/PeopleRounded";
import PaymentsRoundedIcon from "@mui/icons-material/PaymentsRounded";
import VerifiedUserRoundedIcon from "@mui/icons-material/VerifiedUserRounded";
import ReceiptLongRoundedIcon from "@mui/icons-material/ReceiptLongRounded";
import ReportProblemRoundedIcon from "@mui/icons-material/ReportProblemRounded";
import StarRoundedIcon from "@mui/icons-material/StarRounded";
import TrendingUpRoundedIcon from "@mui/icons-material/TrendingUpRounded";
import SensorsRoundedIcon from "@mui/icons-material/SensorsRounded";
import MapRoundedIcon from "@mui/icons-material/MapRounded";
import SatelliteAltRoundedIcon from "@mui/icons-material/SatelliteAltRounded";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  ComposedChart,
  Line,
  PieChart,
  Pie,
  Cell,
  RadarChart,
  Radar,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as ReTooltip,
  Legend,
} from "recharts";
import { getPortalToken, getPortalUser } from "../auth/portalAuth";

const BRAND = {
  navy: "#0B1F3A",
  navyDeep: "#071426",
  navyMid: "#16355F",
  gold: "#F15A22",
  green: "#16A34A",
  blue: "#2563EB",
  purple: "#7C3AED",
  cream: "#F4F7FB",
  inkMuted: "rgba(11, 31, 58, 0.68)",
  inkSoft: "rgba(11, 31, 58, 0.48)",
  border: "rgba(11, 31, 58, 0.08)",
  panel: "#FFFFFF",
  line: "rgba(11, 31, 58, 0.08)",
  lineStrong: "rgba(11, 31, 58, 0.14)",
  text: "#0B1F3A",
  muted: "rgba(11, 31, 58, 0.68)",
  soft: "rgba(11, 31, 58, 0.48)",
};

const CHART = {
  grid: "rgba(11, 31, 58, 0.08)",
  tick: "rgba(11, 31, 58, 0.55)",
  navy: "#0B1F3A",
  gold: "#F15A22",
  green: "#16A34A",
  blue: "#2563EB",
  purple: "#7C3AED",
  red: "#DC2626",
};

const PANEL_SX = {
  bgcolor: BRAND.panel,
  border: `1px solid ${BRAND.line}`,
  boxShadow: "0 10px 28px rgba(11, 31, 58, 0.06)",
  color: BRAND.text,
};

const KENYA_CENTER = [-1.2864, 36.8172];

const BASEMAPS = {
  osm: {
    label: "Street",
    url: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
    attribution: "&copy; OpenStreetMap",
  },
  sat: {
    label: "Satellite",
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    attribution: "&copy; Esri",
  },
};

function makeVehicleIcon(online) {
  const bg = online ? "#0B1F3A" : "#64748B";
  const ring = online ? "rgba(22, 163, 74, 0.28)" : "rgba(100, 116, 139, 0.22)";
  const dot = online ? "#16A34A" : "#CBD5E1";
  const glow = online ? "0 0 0 4px rgba(22,163,74,0.14), 0 8px 18px rgba(11,31,58,0.28)" : "0 6px 16px rgba(11,31,58,0.22)";
  return L.divIcon({
    className: "",
    iconSize: [40, 40],
    iconAnchor: [20, 20],
    html: `<div style="position:relative;width:40px;height:40px;border-radius:50%;background:${ring};display:grid;place-items:center;">
      <div style="width:30px;height:30px;border-radius:50%;background:${bg};border:2.5px solid #fff;box-shadow:${glow};display:grid;place-items:center;">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
          <rect x="1" y="3" width="15" height="13" rx="2"></rect>
          <polygon points="16 8 20 8 23 11 23 16 16 16 16 8"></polygon>
          <circle cx="5.5" cy="18.5" r="2.2" fill="#ffffff"></circle>
          <circle cx="18.5" cy="18.5" r="2.2" fill="#ffffff"></circle>
        </svg>
      </div>
      <span style="position:absolute;top:2px;right:2px;width:10px;height:10px;border-radius:50%;background:${dot};border:2px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,0.3);"></span>
    </div>`,
  });
}

function makeStopIcon(kind) {
  const bg = kind === "pickup" ? "#16A34A" : "#F15A22";
  const text = kind === "pickup" ? "P" : "D";
  return L.divIcon({
    className: "",
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    html: `<div style="width:28px;height:28px;border-radius:50%;background:${bg};color:#fff;font-weight:800;font-size:11px;display:grid;place-items:center;border:2.5px solid #fff;box-shadow:0 4px 12px rgba(7,20,38,0.32);font-family:Inter,sans-serif;">${text}</div>`,
  });
}

const pickupIcon = makeStopIcon("pickup");
const dropoffIcon = makeStopIcon("dropoff");
const onlineVehicleIcon = makeVehicleIcon(true);
const offlineVehicleIcon = makeVehicleIcon(false);

function FitOperationsBounds({ drivers, deliveries }) {
  const map = useMap();
  const [fitted, setFitted] = useState(false);

  useEffect(() => {
    if (fitted) return;
    const pts = [];
    drivers.forEach((d) => {
      if (d.latitude != null && d.longitude != null) pts.push([d.latitude, d.longitude]);
    });
    deliveries.forEach((del) => {
      if (del.pickup?.latitude != null && del.pickup?.longitude != null) {
        pts.push([del.pickup.latitude, del.pickup.longitude]);
      }
      if (del.dropoff?.latitude != null && del.dropoff?.longitude != null) {
        pts.push([del.dropoff.latitude, del.dropoff.longitude]);
      }
    });
    if (pts.length > 0) {
      map.fitBounds(L.latLngBounds(pts), { padding: [56, 56], maxZoom: 13 });
      setFitted(true);
    }
  }, [drivers, deliveries, fitted, map]);

  return null;
}

/** Fan out stacked drivers (Uber-style spiderfy) so each pin is selectable. */
function SpiderfiedDriverMarkers({ drivers }) {
  const map = useMap();
  const [layoutTick, setLayoutTick] = useState(0);

  useMapEvents({
    zoomend: () => setLayoutTick((n) => n + 1),
    moveend: () => setLayoutTick((n) => n + 1),
  });

  const items = useMemo(
    () => spiderfyDrivers(map, drivers),
    // layoutTick forces recompute when zoom/pan changes pixel→latlng offsets
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [map, drivers, layoutTick]
  );

  const hubs = useMemo(() => {
    const seen = new Set();
    const list = [];
    for (const item of items) {
      if (!item.spidered || !item.hub) continue;
      const key = `${item.hub[0].toFixed(6)},${item.hub[1].toFixed(6)}`;
      if (seen.has(key)) continue;
      seen.add(key);
      list.push({ key, position: item.hub, count: item.groupSize });
    }
    return list;
  }, [items]);

  return (
    <>
      {hubs.map((hub) => (
        <CircleMarker
          key={`hub-${hub.key}`}
          center={hub.position}
          radius={5}
          pathOptions={{
            color: "#fff",
            weight: 2,
            fillColor: BRAND.navy,
            fillOpacity: 0.85,
          }}
        >
          <Popup>
            <div className="lodit-popup-badge lodit-popup-badge--driver">Shared location</div>
            <div className="lodit-popup-title">{hub.count} vehicles here</div>
            <div className="lodit-popup-meta">Pins are fanned out so each driver can be selected.</div>
          </Popup>
        </CircleMarker>
      ))}

      {items.map((item) => {
        const { driver } = item;
        return (
          <React.Fragment key={driver.id}>
            {item.spidered ? (
              <Polyline
                positions={[item.hub, item.position]}
                pathOptions={{
                  color: BRAND.navyMid,
                  weight: 1.5,
                  opacity: 0.45,
                  dashArray: "3 5",
                }}
                interactive={false}
              />
            ) : null}
            <Marker
              position={item.position}
              icon={driver.online ? onlineVehicleIcon : offlineVehicleIcon}
              zIndexOffset={item.spidered ? 200 + (item.spiderIndex || 0) : 100}
            >
              <Popup>
                <div className="lodit-popup-badge lodit-popup-badge--driver">
                  {driver.online ? "Online vehicle" : "Last seen vehicle"}
                  {item.spidered ? ` · ${item.spiderIndex}/${item.groupSize}` : ""}
                </div>
                <div className="lodit-popup-title">{driver.full_name}</div>
                {driver.vehicle ? (
                  <div className="lodit-popup-meta">
                    {driver.vehicle.make || driver.vehicle.vehicle_type} {driver.vehicle.model || ""} ·{" "}
                    {driver.vehicle.registration_number}
                  </div>
                ) : null}
                <div className="lodit-popup-meta">
                  Status: {driver.verification_status}
                  {driver.rating_avg ? ` · ★ ${driver.rating_avg}` : ""}
                </div>
                {item.spidered ? (
                  <div className="lodit-popup-meta">
                    {item.groupSize} drivers at this GPS — fanned out for selection
                  </div>
                ) : null}
              </Popup>
            </Marker>
          </React.Fragment>
        );
      })}
    </>
  );
}

const kes = (v) =>
  `KES ${Number(v || 0).toLocaleString(undefined, { maximumFractionDigits: 0 })}`;

const cardMotion = (idx = 0) => ({
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.35, delay: Math.min(idx * 0.04, 0.32), ease: "easeOut" },
});

function KpiCard({ icon, label, value, sub, accent = BRAND.gold, index = 0 }) {
  return (
    <motion.div {...cardMotion(index)} style={{ minWidth: 0 }}>
      <Card
        elevation={0}
        sx={{
          p: 2.25,
          boxSizing: "border-box",
          borderRadius: 3.5,
          ...PANEL_SX,
          position: "relative",
          overflow: "hidden",
          transition: "transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease",
          "&:hover": {
            transform: "translateY(-2px)",
            boxShadow: "0 16px 32px rgba(11, 31, 58, 0.1)",
            borderColor: `${accent}55`,
          },
          "&::before": {
            content: '""',
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            height: 3,
            background: `linear-gradient(90deg, ${accent}, ${BRAND.navy})`,
          },
        }}
      >
        <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={1}>
          <Typography
            sx={{
              fontSize: "0.7rem",
              fontWeight: 800,
              textTransform: "uppercase",
              letterSpacing: "0.08em",
              color: BRAND.soft,
            }}
          >
            {label}
          </Typography>
          <Box
            sx={{
              width: 36,
              height: 36,
              borderRadius: 2.5,
              bgcolor: `${accent}14`,
              color: accent,
              border: `1px solid ${accent}33`,
              display: "grid",
              placeItems: "center",
              flexShrink: 0,
            }}
          >
            {icon}
          </Box>
        </Stack>
        <Box sx={{ mt: 1.5, position: "relative" }}>
          <Typography
            sx={{
              fontWeight: 800,
              fontSize: "1.5rem",
              color: BRAND.navy,
              lineHeight: 1.12,
              letterSpacing: "-0.03em",
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {value}
          </Typography>
          {sub ? (
            <Typography sx={{ fontSize: "0.76rem", color: BRAND.muted, mt: 0.6, lineHeight: 1.4 }}>
              {sub}
            </Typography>
          ) : null}
        </Box>
      </Card>
    </motion.div>
  );
}

function SectionCard({ title, subtitle, badge, children, index = 0 }) {
  return (
    <motion.div {...cardMotion(index)} style={{ minWidth: 0 }}>
      <Card
        elevation={0}
        sx={{
          p: 2.5,
          boxSizing: "border-box",
          borderRadius: 3.5,
          ...PANEL_SX,
          transition: "box-shadow 0.2s ease, border-color 0.2s ease",
          "&:hover": {
            boxShadow: "0 14px 30px rgba(11, 31, 58, 0.08)",
            borderColor: "rgba(241, 90, 34, 0.28)",
          },
        }}
      >
        <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={1} sx={{ mb: 2 }}>
          <Box>
            <Typography sx={{ fontWeight: 800, color: BRAND.text, fontSize: "0.98rem", letterSpacing: "-0.01em" }}>
              {title}
            </Typography>
            {subtitle ? (
              <Typography sx={{ fontSize: "0.78rem", color: BRAND.muted, mt: 0.2 }}>
                {subtitle}
              </Typography>
            ) : null}
          </Box>
          {badge ? (
            <Chip
              size="small"
              label={badge}
              sx={{
                height: 22,
                fontSize: "0.68rem",
                fontWeight: 800,
                letterSpacing: "0.06em",
                bgcolor: "rgba(241, 90, 34, 0.1)",
                color: BRAND.gold,
                border: "1px solid rgba(241, 90, 34, 0.22)",
              }}
            />
          ) : null}
        </Stack>
        {children}
      </Card>
    </motion.div>
  );
}

function ProgressRow({ label, valuePct, detail, color = BRAND.navy }) {
  return (
    <Box>
      <Stack direction="row" justifyContent="space-between" alignItems="baseline" sx={{ mb: 0.6 }}>
        <Typography sx={{ fontSize: "0.82rem", fontWeight: 700, color: BRAND.text }}>
          {label}
        </Typography>
        <Typography sx={{ fontSize: "0.76rem", fontWeight: 700, color: BRAND.muted, fontVariantNumeric: "tabular-nums" }}>
          {detail} · <Box component="span" sx={{ color }}>{valuePct}%</Box>
        </Typography>
      </Stack>
      <LinearProgress
        variant="determinate"
        value={Math.min(100, Math.max(0, valuePct))}
        sx={{
          height: 8,
          borderRadius: 999,
          bgcolor: "rgba(11, 31, 58, 0.06)",
          "& .MuiLinearProgress-bar": {
            bgcolor: color,
            borderRadius: 999,
            transition: "transform 0.6s cubic-bezier(0.22, 1, 0.36, 1)",
          },
        }}
      />
    </Box>
  );
}

const STATUS_STYLE = {
  completed: { label: "Completed", color: "#15803D" },
  in_transit: { label: "In transit", color: "#1D4ED8" },
  confirmed: { label: "Confirmed", color: "#0369A1" },
  pending_payment: { label: "Awaiting payment", color: "#C2410C" },
  cancelled: { label: "Cancelled", color: "#B91C1C" },
};

const STAGE_LABEL = {
  assigned: "Assigned",
  picked_up: "Picked up",
  in_transit: "In transit",
  delivered: "Delivered",
  failed: "Failed",
};

const TOOLTIP_STYLE = {
  borderRadius: 12,
  border: "1px solid rgba(11, 31, 58, 0.1)",
  background: "#fff",
  color: "#0B1F3A",
  boxShadow: "0 12px 28px rgba(11,31,58,0.12)",
  fontSize: "0.78rem",
  fontWeight: 600,
};

const LEGEND_STYLE = { fontSize: "0.78rem", color: "rgba(11, 31, 58, 0.72)" };

const AXIS_TICK = { fontSize: 11, fill: CHART.tick };

const SKELETON_SX = { bgcolor: "rgba(11, 31, 58, 0.08)" };

function deltaText(pct, prior, current) {
  if (!Number(prior) && Number(current)) return "Up from zero last week";
  const n = Number(pct || 0);
  if (n > 0) return `+${n}% vs prior week`;
  if (n < 0) return `${n}% vs prior week`;
  return "Flat vs prior week";
}

function HomeDashboardSkeleton() {
  return (
    <Stack spacing={3}>
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr", sm: "repeat(2, minmax(0, 1fr))" },
          gap: 2.25,
        }}
      >
        {Array.from({ length: 8 }).map((_, i) => (
          <Card
            key={i}
            elevation={0}
            sx={{
              p: 2.25,
              borderRadius: 3.5,
              ...PANEL_SX,
              position: "relative",
              overflow: "hidden",
              "&::before": {
                content: '""',
                position: "absolute",
                top: 0,
                left: 0,
                right: 0,
                height: 2,
                bgcolor: "rgba(241, 90, 34, 0.35)",
              },
            }}
          >
            <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
              <Skeleton variant="text" width="48%" height={14} sx={SKELETON_SX} />
              <Skeleton variant="rounded" width={36} height={36} sx={{ borderRadius: 2.5, ...SKELETON_SX }} />
            </Stack>
            <Skeleton variant="text" width="58%" height={32} sx={{ mt: 1.5, ...SKELETON_SX }} />
            <Skeleton variant="text" width="78%" height={16} sx={{ mt: 0.5, ...SKELETON_SX }} />
          </Card>
        ))}
      </Box>

      <Card elevation={0} sx={{ p: 2.5, borderRadius: 3.5, ...PANEL_SX }}>
        <Stack direction="row" justifyContent="space-between" sx={{ mb: 2 }}>
          <Box sx={{ flex: 1 }}>
            <Skeleton variant="text" width="42%" height={22} sx={SKELETON_SX} />
            <Skeleton variant="text" width="62%" height={16} sx={SKELETON_SX} />
          </Box>
          <Skeleton variant="rounded" width={64} height={22} sx={{ borderRadius: 999, ...SKELETON_SX }} />
        </Stack>
        <Skeleton variant="rounded" height={220} sx={{ borderRadius: 3, ...SKELETON_SX }} />
      </Card>

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" },
          gap: 2.25,
        }}
      >
        {[0, 1].map((i) => (
          <Card key={i} elevation={0} sx={{ p: 2.5, borderRadius: 3.5, ...PANEL_SX }}>
            <Skeleton variant="text" width="40%" height={20} sx={SKELETON_SX} />
            <Skeleton variant="text" width="55%" height={16} sx={{ mb: 2, ...SKELETON_SX }} />
            <Stack spacing={1.25}>
              {[0, 1, 2].map((r) => (
                <Box key={r}>
                  <Stack direction="row" justifyContent="space-between">
                    <Skeleton variant="text" width="36%" height={14} sx={SKELETON_SX} />
                    <Skeleton variant="text" width="18%" height={14} sx={SKELETON_SX} />
                  </Stack>
                  <Skeleton variant="rounded" height={8} sx={{ borderRadius: 999, mt: 0.5, ...SKELETON_SX }} />
                </Box>
              ))}
            </Stack>
          </Card>
        ))}
      </Box>

      <Card elevation={0} sx={{ p: 2.5, borderRadius: 3.5, ...PANEL_SX }}>
        <Skeleton variant="text" width="38%" height={20} sx={SKELETON_SX} />
        <Skeleton variant="text" width="52%" height={16} sx={{ mb: 2, ...SKELETON_SX }} />
        <Skeleton variant="rounded" height={200} sx={{ borderRadius: 3, ...SKELETON_SX }} />
      </Card>

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" },
          gap: 2.25,
        }}
      >
        {[0, 1].map((i) => (
          <Card key={i} elevation={0} sx={{ p: 2.5, borderRadius: 3.5, ...PANEL_SX }}>
            <Skeleton variant="text" width="44%" height={20} sx={{ mb: 1.5, ...SKELETON_SX }} />
            <Stack spacing={1.25}>
              {[0, 1, 2, 3].map((r) => (
                <Box
                  key={r}
                  sx={{
                    p: 1.4,
                    borderRadius: 2.5,
                    bgcolor: "#F7F9FC",
                    border: `1px solid ${BRAND.line}`,
                  }}
                >
                  <Stack direction="row" spacing={1.1} alignItems="center">
                    <Skeleton variant="circular" width={32} height={32} sx={SKELETON_SX} />
                    <Box sx={{ flex: 1 }}>
                      <Skeleton variant="text" width="52%" height={16} sx={SKELETON_SX} />
                      <Skeleton variant="text" width="70%" height={14} sx={SKELETON_SX} />
                    </Box>
                    <Skeleton variant="rounded" width={56} height={22} sx={{ borderRadius: 999, ...SKELETON_SX }} />
                  </Stack>
                </Box>
              ))}
            </Stack>
          </Card>
        ))}
      </Box>
    </Stack>
  );
}

export default function Home() {
  const reduceMotion = useReducedMotion();
  const user = getPortalUser();
  const firstName = String(user?.full_name || "Admin").trim().split(/\s+/)[0] || "Admin";
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [basemap, setBasemap] = useState("osm");
  const [lastUpdated, setLastUpdated] = useState(null);

  const loadOverview = useCallback(async () => {
    try {
      const token = getPortalToken();
      const res = await fetch("/api/admin/operations-overview?no_cache=true", {
        headers: {
          Accept: "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Could not load LODIT operations overview");
      }
      setData(json.data);
      setLastUpdated(new Date());
      setError("");
    } catch (err) {
      setError(err.message || "Network error");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOverview();
    const timer = setInterval(() => loadOverview(), 15000);
    return () => clearInterval(timer);
  }, [loadOverview]);

  const drivers = useMemo(() => data?.map?.drivers || [], [data]);
  const activeDeliveries = useMemo(() => data?.map?.active_deliveries || [], [data]);
  const kpis = data?.kpis || {};
  const charts = data?.charts || {};
  const topDrivers = data?.top_drivers || [];
  const recentBookings = data?.recent_bookings || [];
  const analysis = data?.analysis || {};
  const week = analysis.week || {};
  const today = analysis.today || {};
  const attention = analysis.attention || {};
  const fleet = analysis.fleet || {};
  const fulfillment = analysis.fulfillment || {};
  const serviceMix = analysis.service_mix || [];
  const paymentOutcomes = analysis.payment_outcomes || [];
  const unpaidAging = analysis.unpaid_aging || [];

  const dailyBookingsSeries = useMemo(
    () =>
      (charts.daily_trend || []).map((d) => ({
        ...d,
        collection_pct: d.revenue > 0 ? Math.round((d.paid / d.revenue) * 100) : 0,
      })),
    [charts.daily_trend]
  );

  const deliveryStageSeries = useMemo(
    () =>
      (charts.by_delivery_status || []).map((st, idx) => ({
        stage: STAGE_LABEL[st.stage] || st.stage,
        count: Number(st.count || 0),
        color: [CHART.navy, CHART.blue, CHART.gold, CHART.purple, CHART.green, CHART.red][idx % 6],
      })),
    [charts.by_delivery_status]
  );

  const revenueSplitSeries = useMemo(() => {
    const items = [
      { name: "Paid Revenue", value: Number(kpis.paid_revenue_kes || 0), color: BRAND.green },
      { name: "Unpaid Revenue", value: Number(kpis.unpaid_revenue_kes || 0), color: "#dc2626" },
      { name: "VAT (16%)", value: Number(kpis.total_vat_kes || 0), color: CHART.navy },
      { name: "Insurance Premiums", value: Number(kpis.total_insurance_premium_kes || 0), color: BRAND.purple },
    ];
    return items.filter((item) => item.value > 0);
  }, [kpis.paid_revenue_kes, kpis.unpaid_revenue_kes, kpis.total_vat_kes, kpis.total_insurance_premium_kes]);

  const healthRadarSeries = useMemo(() => {
    const verifiedPct = kpis.total_drivers ? Math.round((kpis.verified_drivers / kpis.total_drivers) * 100) : 0;
    const onlinePct = kpis.total_drivers ? Math.round((kpis.online_drivers / kpis.total_drivers) * 100) : 0;
    return [
      { metric: "Collection", value: Number(kpis.collection_rate_pct || 0) },
      { metric: "Completion", value: Number(kpis.completion_rate_pct || 0) },
      { metric: "Verified", value: verifiedPct },
      { metric: "Online Fleet", value: onlinePct },
      { metric: "Insured", value: Number(kpis.insurance_adoption_pct || 0) },
    ];
  }, [kpis]);

  const activeTile = BASEMAPS[basemap] || BASEMAPS.osm;

  return (
    <Box
      sx={{
        flex: 1,
        width: "100%",
        height: "100%",
        minHeight: 0,
        bgcolor: BRAND.cream,
        backgroundImage: `
          radial-gradient(900px 420px at 8% -8%, rgba(241,90,34,0.1), transparent 56%),
          radial-gradient(720px 380px at 96% 4%, rgba(11,31,58,0.08), transparent 52%),
          linear-gradient(rgba(11,31,58,0.035) 1px, transparent 1px),
          linear-gradient(90deg, rgba(11,31,58,0.035) 1px, transparent 1px)
        `,
        backgroundSize: "auto, auto, 28px 28px, 28px 28px",
        display: "grid",
        gridTemplateColumns: { xs: "1fr", lg: "1fr 1fr" },
        gridTemplateRows: { xs: "auto 1fr", lg: "1fr" },
        overflow: { xs: "auto", lg: "hidden" },
      }}
    >
      {/* LEFT HALF (lg+): Live General Operations Map */}
      <Box
        sx={{
          position: "relative",
          width: "100%",
          height: { xs: "52vh", lg: "100%" },
          minHeight: { xs: 380, lg: 0 },
          p: { xs: 1.5, lg: 2.5 },
          pt: { xs: 0.75, lg: 1 },
          pb: { xs: 1.5, lg: 3 },
          boxSizing: "border-box",
          bgcolor: "transparent",
        }}
      >
        <Box
          sx={{
            position: "relative",
            width: "100%",
            height: "100%",
            borderRadius: 4,
            overflow: "hidden",
            border: `1px solid ${BRAND.lineStrong}`,
            boxShadow: "0 16px 36px rgba(11, 31, 58, 0.12)",
            bgcolor: "#E8EEF5",
          }}
        >
          <MapContainer
            center={KENYA_CENTER}
            zoom={11}
            zoomControl={false}
            style={{ width: "100%", height: "100%" }}
            scrollWheelZoom
          >
            <TileLayer url={activeTile.url} attribution={activeTile.attribution} />
            <FitOperationsBounds drivers={drivers} deliveries={activeDeliveries} />

            {/* Active delivery routes + pickup/dropoff pins */}
            {activeDeliveries.map((del) => {
              const positions =
                del.geometry?.type === "LineString"
                  ? del.geometry.coordinates.map(([lng, lat]) => [lat, lng])
                  : [];
              return (
                <React.Fragment key={del.delivery_id}>
                  {positions.length >= 2 ? (
                    <>
                      <Polyline
                        positions={positions}
                        pathOptions={{ color: "#ffffff", weight: 7.5, opacity: 0.7 }}
                      />
                      <Polyline
                        positions={positions}
                        pathOptions={{ color: BRAND.gold, weight: 4.2, opacity: 0.95 }}
                      />
                    </>
                  ) : null}
                  {del.pickup?.latitude != null && del.pickup?.longitude != null ? (
                    <Marker position={[del.pickup.latitude, del.pickup.longitude]} icon={pickupIcon}>
                      <Popup>
                        <div className="lodit-popup-badge lodit-popup-badge--pickup">
                          Pickup · {del.booking_number}
                        </div>
                        <div className="lodit-popup-title">{del.pickup.address}</div>
                        <div className="lodit-popup-meta">
                          Customer: {del.customer_name} · Driver: {del.driver?.full_name || "Unassigned"}
                        </div>
                        <div className="lodit-popup-meta">
                          Status: {STAGE_LABEL[del.status] || del.status} · {kes(del.total_amount)}
                        </div>
                      </Popup>
                    </Marker>
                  ) : null}
                  {del.dropoff?.latitude != null && del.dropoff?.longitude != null ? (
                    <Marker position={[del.dropoff.latitude, del.dropoff.longitude]} icon={dropoffIcon}>
                      <Popup>
                        <div className="lodit-popup-badge lodit-popup-badge--dropoff">
                          Drop-off · {del.booking_number}
                        </div>
                        <div className="lodit-popup-title">{del.dropoff.address}</div>
                        <div className="lodit-popup-meta">
                          Driver: {del.driver?.full_name || "Unassigned"}{" "}
                          {del.vehicle_reg ? `(${del.vehicle_reg})` : ""}
                        </div>
                      </Popup>
                    </Marker>
                  ) : null}
                </React.Fragment>
              );
            })}

            {/* Vehicle markers — spiderfy when GPS coincides (Uber-style) */}
            <SpiderfiedDriverMarkers drivers={drivers} />
          </MapContainer>

          {/* Floating top-left HUD */}
          <Box
            sx={{
              position: "absolute",
              top: 14,
              left: 14,
              zIndex: 500,
              maxWidth: { xs: "calc(100% - 28px)", md: "calc(100% - 172px)" },
              px: { xs: 1.25, sm: 1.5 },
              py: { xs: 0.7, sm: 0.9 },
              borderRadius: 999,
              bgcolor: "rgba(255, 255, 255, 0.94)",
              backdropFilter: "blur(14px)",
              border: `1px solid ${BRAND.lineStrong}`,
              boxShadow: "0 10px 24px rgba(11,31,58,0.12)",
              overflowX: "auto",
              scrollbarWidth: "none",
              "&::-webkit-scrollbar": { display: "none" },
            }}
          >
            <Stack direction="row" alignItems="center" spacing={{ xs: 0.75, sm: 1 }} flexWrap="nowrap">
              <Stack direction="row" alignItems="center" spacing={0.55} sx={{ flexShrink: 0 }}>
                <Box
                  sx={{
                    width: 7,
                    height: 7,
                    borderRadius: "50%",
                    bgcolor: BRAND.green,
                    boxShadow: "0 0 0 3px rgba(22,163,74,0.16)",
                    animation: reduceMotion ? "none" : "loditLivePulse 1.8s ease-out infinite",
                    "@keyframes loditLivePulse": {
                      "0%": { boxShadow: "0 0 0 0 rgba(22,163,74,0.45)" },
                      "70%": { boxShadow: "0 0 0 8px rgba(22,163,74,0)" },
                      "100%": { boxShadow: "0 0 0 0 rgba(22,163,74,0)" },
                    },
                  }}
                />
                <SensorsRoundedIcon sx={{ color: BRAND.green, fontSize: { xs: 16, sm: 18 } }} />
                <Typography sx={{ fontWeight: 800, fontSize: { xs: "0.78rem", sm: "0.84rem" }, color: BRAND.text, whiteSpace: "nowrap" }}>
                  Live Fleet
                  <Box component="span" sx={{ display: { xs: "none", sm: "inline" } }}> Map</Box>
                </Typography>
              </Stack>
              <Chip
                size="small"
                label={`${kpis.online_drivers ?? 0} online`}
                sx={{
                  flexShrink: 0,
                  bgcolor: "rgba(22,163,74,0.12)",
                  color: "#15803D",
                  fontWeight: 800,
                  height: 22,
                  fontSize: { xs: "0.68rem", sm: "0.7rem" },
                }}
              />
              <Chip
                size="small"
                label={`${activeDeliveries.length} routes`}
                sx={{
                  flexShrink: 0,
                  bgcolor: "rgba(241,90,34,0.12)",
                  color: BRAND.gold,
                  fontWeight: 800,
                  height: 22,
                  fontSize: { xs: "0.68rem", sm: "0.7rem" },
                }}
              />
            </Stack>
          </Box>

          {/* Floating basemap switcher (bottom-right vertical on small screens, top-right horizontal on md+) */}
          <Stack
            direction={{ xs: "column", md: "row" }}
            spacing={0.5}
            sx={{
              position: "absolute",
              top: { xs: "auto", md: 14 },
              bottom: { xs: 14, md: "auto" },
              right: 14,
              zIndex: 500,
              p: 0.5,
              borderRadius: { xs: 3, md: 999 },
              bgcolor: "rgba(255, 255, 255, 0.94)",
              backdropFilter: "blur(14px)",
              boxShadow: "0 10px 24px rgba(11,31,58,0.12)",
              border: `1px solid ${BRAND.lineStrong}`,
            }}
          >
            {Object.entries(BASEMAPS).map(([key, item]) => (
              <Button
                key={key}
                size="small"
                aria-label={item.label}
                onClick={() => setBasemap(key)}
                sx={{
                  minWidth: { xs: 34, md: 0 },
                  width: { xs: 34, md: "auto" },
                  height: { xs: 34, md: "auto" },
                  px: { xs: 0, md: 1.4 },
                  py: { xs: 0, md: 0.4 },
                  borderRadius: 999,
                  textTransform: "none",
                  fontWeight: 700,
                  fontSize: "0.73rem",
                  transition: "all 0.18s ease",
                  bgcolor: basemap === key ? BRAND.gold : "transparent",
                  color: basemap === key ? "#fff" : BRAND.text,
                  "&:hover": { bgcolor: basemap === key ? "#d94e1c" : "rgba(11,31,58,0.06)" },
                }}
              >
                <Box component="span" sx={{ display: { xs: "inline-flex", md: "none" }, alignItems: "center" }}>
                  {key === "osm" ? (
                    <MapRoundedIcon sx={{ fontSize: 18 }} />
                  ) : (
                    <SatelliteAltRoundedIcon sx={{ fontSize: 18 }} />
                  )}
                </Box>
                <Box component="span" sx={{ display: { xs: "none", md: "inline" } }}>
                  {item.label}
                </Box>
              </Button>
            ))}
          </Stack>

          {/* Floating bottom-left legend */}
          <Stack
            direction="row"
            spacing={1.5}
            alignItems="center"
            sx={{
              position: "absolute",
              bottom: 14,
              left: 14,
              zIndex: 500,
              px: 1.5,
              py: 0.75,
              borderRadius: 999,
              bgcolor: "rgba(255, 255, 255, 0.94)",
              backdropFilter: "blur(14px)",
              border: `1px solid ${BRAND.lineStrong}`,
              boxShadow: "0 10px 24px rgba(11,31,58,0.12)",
            }}
          >
            <Stack direction="row" spacing={0.6} alignItems="center">
              <Box sx={{ width: 9, height: 9, borderRadius: "50%", bgcolor: BRAND.green }} />
              <Typography sx={{ fontSize: "0.72rem", fontWeight: 700, color: BRAND.text }}>Online</Typography>
            </Stack>
            <Stack direction="row" spacing={0.6} alignItems="center">
              <Box sx={{ width: 9, height: 9, borderRadius: "50%", bgcolor: "#94A3B8" }} />
              <Typography sx={{ fontSize: "0.72rem", fontWeight: 700, color: BRAND.text }}>Last seen</Typography>
            </Stack>
            <Stack direction="row" spacing={0.6} alignItems="center">
              <Box sx={{ width: 14, height: 3, borderRadius: 999, bgcolor: BRAND.gold }} />
              <Typography sx={{ fontSize: "0.72rem", fontWeight: 700, color: BRAND.text }}>Active route</Typography>
            </Stack>
          </Stack>
        </Box>
      </Box>

      {/* RIGHT HALF (lg+): Scrollable Operations Statistics & Analytics */}
      <Box
        sx={{
          width: "100%",
          minWidth: 0,
          height: { lg: "100%" },
          minHeight: 0,
          overflowY: { lg: "auto" },
          px: { xs: 2, sm: 3 },
          pt: { xs: 0.75, lg: 1 },
          pb: 4,
          boxSizing: "border-box",
          color: BRAND.text,
        }}
      >
        {/* Executive Hero Banner */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
          <Box
            sx={{
              mb: 3,
              p: { xs: 2.25, sm: 2.75 },
              borderRadius: 4,
              color: "#fff",
              background: "linear-gradient(135deg, #071426 0%, #0B1F3A 52%, #16355F 100%)",
              border: "1px solid rgba(241, 90, 34, 0.28)",
              boxShadow: "0 16px 34px rgba(11, 31, 58, 0.18)",
              position: "relative",
              overflow: "hidden",
              "&::before": {
                content: '""',
                position: "absolute",
                inset: 0,
                backgroundImage:
                  "linear-gradient(rgba(255,255,255,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.05) 1px, transparent 1px)",
                backgroundSize: "22px 22px",
                pointerEvents: "none",
                opacity: 0.7,
              },
              "&::after": {
                content: '""',
                position: "absolute",
                top: -60,
                right: -40,
                width: 220,
                height: 220,
                borderRadius: "50%",
                background: "radial-gradient(circle, rgba(241,90,34,0.38) 0%, rgba(241,90,34,0) 70%)",
                pointerEvents: "none",
              },
            }}
          >
            <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1} sx={{ mb: 1, position: "relative" }}>
              <Chip
                size="small"
                label="LIVE OPERATIONS CENTER"
                sx={{
                  height: 22,
                  fontSize: "0.66rem",
                  fontWeight: 800,
                  letterSpacing: "0.08em",
                  bgcolor: "rgba(34, 197, 94, 0.18)",
                  color: "#86efac",
                  border: "1px solid rgba(34, 197, 94, 0.3)",
                  boxShadow: reduceMotion ? "none" : "0 0 16px rgba(52, 211, 153, 0.18)",
                }}
              />
              {lastUpdated ? (
                <Typography sx={{ fontSize: "0.72rem", color: "rgba(255,255,255,0.68)", fontWeight: 600 }}>
                  Updated {lastUpdated.toLocaleTimeString()}
                </Typography>
              ) : null}
            </Stack>
            <Typography sx={{ position: "relative", fontWeight: 800, fontSize: { xs: "1.3rem", sm: "1.55rem" }, letterSpacing: "-0.02em" }}>
              Welcome back, {firstName}
            </Typography>
            <Typography sx={{ position: "relative", color: "rgba(255,255,255,0.74)", fontSize: "0.84rem", mt: 0.4 }}>
              Real-time fleet telemetry, M-Pesa collections, VAT invoicing, and cargo insurance across LODIT.
            </Typography>
            <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap" sx={{ mt: 2, position: "relative" }}>
              {loading && !data ? (
                <>
                  <Skeleton variant="rounded" width={110} height={24} sx={{ borderRadius: 999, bgcolor: "rgba(255,255,255,0.18)" }} />
                  <Skeleton variant="rounded" width={118} height={24} sx={{ borderRadius: 999, bgcolor: "rgba(255,255,255,0.18)" }} />
                  <Skeleton variant="rounded" width={96} height={24} sx={{ borderRadius: 999, bgcolor: "rgba(255,255,255,0.18)" }} />
                </>
              ) : (
                <>
                  <Chip
                    size="small"
                    label={`Collection: ${kpis.collection_rate_pct ?? 0}%`}
                    sx={{ bgcolor: "rgba(255,255,255,0.12)", color: "#fff", fontWeight: 700, fontSize: "0.72rem" }}
                  />
                  <Chip
                    size="small"
                    label={`Completion: ${kpis.completion_rate_pct ?? 0}%`}
                    sx={{ bgcolor: "rgba(255,255,255,0.12)", color: "#fff", fontWeight: 700, fontSize: "0.72rem" }}
                  />
                  <Chip
                    size="small"
                    label={`Insured: ${kpis.insurance_adoption_pct ?? 0}%`}
                    sx={{ bgcolor: "rgba(241,90,34,0.28)", color: "#fed7aa", fontWeight: 700, fontSize: "0.72rem" }}
                  />
                </>
              )}
            </Stack>
          </Box>
        </motion.div>

        {error ? (
          <Alert severity="error" sx={{ mb: 3, borderRadius: 3 }}>
            {error}
          </Alert>
        ) : null}

        {loading && !data ? (
          <HomeDashboardSkeleton />
        ) : (
          <Stack spacing={3}>
            {/* 1. KPI Cards Grid */}
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: { xs: "1fr", sm: "repeat(2, minmax(0, 1fr))" },
                gap: 2.25,
              }}
            >
              <KpiCard
                index={0}
                icon={<PaymentsRoundedIcon fontSize="small" />}
                label="Total Revenue (GMV)"
                value={kes(kpis.total_revenue_kes)}
                sub={`Paid: ${kes(kpis.paid_revenue_kes)} · Unpaid: ${kes(kpis.unpaid_revenue_kes)}`}
                accent={CHART.green}
              />
              <KpiCard
                index={1}
                icon={<LocalShippingRoundedIcon fontSize="small" />}
                label="Total Bookings"
                value={kpis.total_bookings ?? 0}
                sub={`${kpis.completed_bookings ?? 0} completed · ${kpis.in_transit_bookings ?? 0} in transit`}
                accent={BRAND.navy}
              />
              <KpiCard
                index={2}
                icon={<PeopleRoundedIcon fontSize="small" />}
                label="Fleet & Drivers"
                value={`${kpis.verified_drivers ?? 0} / ${kpis.total_drivers ?? 0}`}
                sub={`${kpis.online_drivers ?? 0} online · ${kpis.total_vehicles ?? 0} vehicles · ${kpis.total_customers ?? 0} customers`}
                accent={CHART.blue}
              />
              <KpiCard
                index={3}
                icon={<VerifiedUserRoundedIcon fontSize="small" />}
                label="Cargo Insurance"
                value={`${kpis.insured_bookings ?? 0} bookings`}
                sub={`Covered: ${kes(kpis.total_insured_value_kes)} · Premiums: ${kes(kpis.total_insurance_premium_kes)}`}
                accent={CHART.purple}
              />
              <KpiCard
                index={4}
                icon={<TrendingUpRoundedIcon fontSize="small" />}
                label="Avg Booking Value"
                value={kes(kpis.avg_booking_value_kes)}
                sub={`Completion rate: ${kpis.completion_rate_pct ?? 0}%`}
                accent={BRAND.gold}
              />
              <KpiCard
                index={5}
                icon={<ReceiptLongRoundedIcon fontSize="small" />}
                label="VAT Collected (16%)"
                value={kes(kpis.total_vat_kes)}
                sub="From issued eTIMS invoices"
                accent={BRAND.navyMid}
              />
              <KpiCard
                index={6}
                icon={<ReportProblemRoundedIcon fontSize="small" />}
                label="Disputes & Claims"
                value={`${kpis.open_disputes ?? 0} open`}
                sub={`${kpis.total_disputes ?? 0} total reports filed`}
                accent={CHART.red}
              />
              <KpiCard
                index={7}
                icon={<StarRoundedIcon fontSize="small" />}
                label="Avg Driver Rating"
                value={kpis.avg_driver_rating ? `${kpis.avg_driver_rating} / 5` : "—"}
                sub={`${kpis.total_reviews ?? 0} customer reviews`}
                accent={BRAND.gold}
              />
            </Box>

            <SectionCard
              index={4}
              title="This week against last week"
              subtitle="Bookings, booked value, and M-Pesa collections for the last 7 days"
              badge="MOMENTUM"
            >
              <Box
                sx={{
                  display: "grid",
                  gridTemplateColumns: { xs: "1fr", sm: "repeat(3, minmax(0, 1fr))" },
                  gap: 1.5,
                }}
              >
                {[
                  { label: "Bookings", value: week.bookings ?? 0, priorLabel: week.prev_bookings ?? 0, prior: week.prev_bookings ?? 0, current: week.bookings ?? 0, delta: week.bookings_delta_pct },
                  { label: "Booked value", value: kes(week.revenue_kes), priorLabel: kes(week.prev_revenue_kes), prior: week.prev_revenue_kes ?? 0, current: week.revenue_kes ?? 0, delta: week.revenue_delta_pct },
                  { label: "Collected", value: kes(week.paid_kes), priorLabel: kes(week.prev_paid_kes), prior: week.prev_paid_kes ?? 0, current: week.paid_kes ?? 0, delta: week.paid_delta_pct },
                ].map((item) => (
                  <Box
                    key={item.label}
                    sx={{
                      p: 1.6,
                      borderRadius: 2.5,
                      bgcolor: "#F7F9FC",
                      border: `1px solid ${BRAND.line}`,
                      minWidth: 0,
                    }}
                  >
                    <Typography sx={{ fontSize: "0.7rem", fontWeight: 800, letterSpacing: "0.06em", textTransform: "uppercase", color: BRAND.soft }}>
                      {item.label}
                    </Typography>
                    <Typography sx={{ mt: 0.6, fontWeight: 800, fontSize: "1.2rem", color: BRAND.navy, fontVariantNumeric: "tabular-nums" }}>
                      {item.value}
                    </Typography>
                    <Typography sx={{ mt: 0.35, fontSize: "0.74rem", color: BRAND.muted }}>
                      Prior week {item.priorLabel}
                    </Typography>
                    <Typography sx={{ mt: 0.2, fontSize: "0.74rem", fontWeight: 800, color: Number(item.delta) < 0 ? "#B91C1C" : BRAND.gold }}>
                      {deltaText(item.delta, item.prior, item.current)}
                    </Typography>
                  </Box>
                ))}
              </Box>
              <Typography sx={{ mt: 1.5, fontSize: "0.78rem", color: BRAND.muted }}>
                Today: {today.bookings ?? 0} bookings · {kes(today.revenue_kes)} booked · {kes(today.paid_kes)} collected
              </Typography>
            </SectionCard>

            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: { xs: "1fr", xl: "minmax(0, 1.05fr) minmax(0, 1fr)" },
                gap: 2.5,
              }}
            >
              <SectionCard index={5} title="Needs attention" subtitle="Cash, cancellations, failures, and open reports" badge="WATCH">
                <Stack spacing={1.1}>
                  {[
                    {
                      label: "Awaiting payment",
                      detail: `${attention.awaiting_payment_bookings ?? 0} bookings`,
                      value: kes(attention.awaiting_payment_value_kes),
                    },
                    {
                      label: "Unpaid bookings",
                      detail: `${attention.unpaid_bookings ?? 0} without a paid M-Pesa record`,
                      value: kes(attention.unpaid_value_kes),
                    },
                    {
                      label: "Failed M-Pesa",
                      detail: `${attention.failed_payments ?? 0} payment attempts`,
                      value: kes(attention.failed_payment_value_kes),
                    },
                    {
                      label: "Failed deliveries",
                      detail: "Deliveries marked failed",
                      value: String(attention.failed_deliveries ?? 0),
                    },
                    {
                      label: "Cancellations",
                      detail: `${attention.cancelled_bookings ?? 0} cancelled bookings`,
                      value: `${attention.cancellation_rate_pct ?? 0}%`,
                    },
                    {
                      label: "Open disputes",
                      detail: "Open or under review",
                      value: String(attention.open_disputes ?? 0),
                    },
                  ].map((row) => (
                    <Stack
                      key={row.label}
                      direction="row"
                      justifyContent="space-between"
                      alignItems="center"
                      spacing={1}
                      sx={{ py: 0.85, borderBottom: `1px solid ${BRAND.line}` }}
                    >
                      <Box sx={{ minWidth: 0 }}>
                        <Typography sx={{ fontWeight: 800, fontSize: "0.84rem", color: BRAND.navy }}>{row.label}</Typography>
                        <Typography sx={{ fontSize: "0.74rem", color: BRAND.muted }}>{row.detail}</Typography>
                      </Box>
                      <Typography sx={{ fontWeight: 800, fontSize: "0.86rem", color: BRAND.gold, whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}>
                        {row.value}
                      </Typography>
                    </Stack>
                  ))}
                </Stack>
              </SectionCard>

              <SectionCard index={6} title="Fleet use and trip time" subtitle="Who is working now, and how long deliveries take" badge="CAPACITY">
                <Stack spacing={1.75}>
                  <ProgressRow
                    label="Online drivers on a job"
                    valuePct={fleet.utilization_pct ?? 0}
                    detail={`${fleet.on_job ?? 0} on a job · ${fleet.idle_online ?? 0} online and idle`}
                    color={BRAND.navy}
                  />
                  <ProgressRow
                    label="Fleet offline"
                    valuePct={
                      kpis.total_drivers ? Math.round(((fleet.offline ?? 0) / kpis.total_drivers) * 100) : 0
                    }
                    detail={`${fleet.offline ?? 0} of ${kpis.total_drivers ?? 0} drivers`}
                    color={BRAND.gold}
                  />
                  <Box
                    sx={{
                      display: "grid",
                      gridTemplateColumns: { xs: "1fr", sm: "repeat(3, minmax(0, 1fr))" },
                      gap: 1.25,
                      pt: 0.5,
                    }}
                  >
                    {[
                      {
                        label: "Avg delivery time",
                        value: fulfillment.avg_delivery_hours == null ? "—" : `${fulfillment.avg_delivery_hours} h`,
                        detail: `${fulfillment.timed_deliveries ?? 0} timed deliveries`,
                      },
                      {
                        label: "Avg trip distance",
                        value: fulfillment.avg_distance_km == null ? "—" : `${fulfillment.avg_distance_km} km`,
                        detail: `${fulfillment.distance_bookings ?? 0} routed bookings`,
                      },
                      {
                        label: "Booked per km",
                        value: fulfillment.revenue_per_km_kes == null ? "—" : kes(fulfillment.revenue_per_km_kes),
                        detail: "Across routed bookings",
                      },
                    ].map((item) => (
                      <Box key={item.label} sx={{ p: 1.25, borderRadius: 2.5, bgcolor: "#F7F9FC", border: `1px solid ${BRAND.line}` }}>
                        <Typography sx={{ fontSize: "0.68rem", fontWeight: 800, letterSpacing: "0.05em", textTransform: "uppercase", color: BRAND.soft }}>
                          {item.label}
                        </Typography>
                        <Typography sx={{ mt: 0.45, fontWeight: 800, color: BRAND.navy, fontVariantNumeric: "tabular-nums" }}>
                          {item.value}
                        </Typography>
                        <Typography sx={{ mt: 0.2, fontSize: "0.72rem", color: BRAND.muted }}>{item.detail}</Typography>
                      </Box>
                    ))}
                  </Box>
                </Stack>
              </SectionCard>
            </Box>

            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: "1fr",
                gap: 2.25,
              }}
            >
              <SectionCard index={7} title="Demand by service" subtitle="Bookings and booked value by requested service" badge="MIX">
                <Box sx={{ width: "100%", height: 250 }}>
                  {serviceMix.length === 0 ? (
                    <Box sx={{ height: "100%", display: "grid", placeItems: "center" }}>
                      <Typography sx={{ color: BRAND.soft, fontSize: "0.86rem" }}>No service demand yet</Typography>
                    </Box>
                  ) : (
                    <ResponsiveContainer>
                      <BarChart data={serviceMix} margin={{ top: 8, right: 8, left: 0, bottom: 8 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke={CHART.grid} />
                        <XAxis dataKey="name" tick={{ ...AXIS_TICK, fontSize: 10 }} axisLine={false} tickLine={false} interval={0} />
                        <YAxis allowDecimals={false} tick={AXIS_TICK} axisLine={false} tickLine={false} />
                        <ReTooltip
                          contentStyle={TOOLTIP_STYLE}
                          formatter={(val, name, item) => [
                            `${val} bookings · ${kes(item?.payload?.revenue)}`,
                            name,
                          ]}
                        />
                        <Bar dataKey="bookings" name="Bookings" fill={CHART.navy} radius={[8, 8, 0, 0]} maxBarSize={36} />
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </Box>
                {serviceMix.length > 0 ? (
                  <Stack spacing={0.7} sx={{ mt: 1.25 }}>
                    {serviceMix.map((row) => (
                      <Stack key={row.key || row.name} direction="row" justifyContent="space-between" spacing={1}>
                        <Typography sx={{ fontSize: "0.76rem", fontWeight: 700, color: BRAND.navy }}>{row.name}</Typography>
                        <Typography sx={{ fontSize: "0.76rem", fontWeight: 700, color: BRAND.gold, fontVariantNumeric: "tabular-nums" }}>
                          {kes(row.revenue)}
                        </Typography>
                      </Stack>
                    ))}
                  </Stack>
                ) : null}
              </SectionCard>

              <SectionCard index={8} title="Unpaid aging" subtitle="Unpaid booking value by how long it has been open" badge="CASH">
                <Box sx={{ width: "100%", height: 240 }}>
                  <ResponsiveContainer>
                    <BarChart data={unpaidAging} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke={CHART.grid} />
                      <XAxis dataKey="bucket" tick={AXIS_TICK} axisLine={false} tickLine={false} interval={0} />
                      <YAxis tick={AXIS_TICK} axisLine={false} tickLine={false} />
                      <ReTooltip contentStyle={TOOLTIP_STYLE} formatter={(val) => kes(val)} />
                      <Bar dataKey="amount" name="Unpaid value" fill={CHART.gold} radius={[8, 8, 0, 0]} maxBarSize={36} />
                    </BarChart>
                  </ResponsiveContainer>
                </Box>
              </SectionCard>
            </Box>

            <SectionCard index={9} title="M-Pesa payment outcomes" subtitle="Paid, pending, failed, and refunded payment attempts" badge="PAYMENTS">
              <Box sx={{ width: "100%", height: 240 }}>
                {paymentOutcomes.length === 0 ? (
                  <Box sx={{ height: "100%", display: "grid", placeItems: "center" }}>
                    <Typography sx={{ color: BRAND.soft, fontSize: "0.86rem" }}>No payment attempts yet</Typography>
                  </Box>
                ) : (
                  <ResponsiveContainer>
                    <PieChart>
                      <Pie
                        data={paymentOutcomes}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={52}
                        outerRadius={82}
                        paddingAngle={paymentOutcomes.length > 1 ? 4 : 0}
                      >
                        {paymentOutcomes.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                      </Pie>
                      <ReTooltip
                        contentStyle={TOOLTIP_STYLE}
                        formatter={(val, name, item) => [`${val} · ${kes(item?.payload?.amount)}`, name]}
                      />
                      <Legend wrapperStyle={{ ...LEGEND_STYLE, fontSize: "0.76rem" }} />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </Box>
            </SectionCard>

            {/* 2. 14-Day Revenue & Bookings Trend */}
            <SectionCard
              index={4}
              title="14-Day Revenue & Collections Trend"
              subtitle="Daily booked value vs M-Pesa paid collections (KES)"
              badge="14 DAYS"
            >
              <Box sx={{ width: "100%", height: 260 }}>
                <ResponsiveContainer>
                  <AreaChart data={charts.daily_trend || []} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={CHART.navy} stopOpacity={0.28} />
                        <stop offset="95%" stopColor={CHART.navy} stopOpacity={0.02} />
                      </linearGradient>
                      <linearGradient id="paidGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={CHART.green} stopOpacity={0.36} />
                        <stop offset="95%" stopColor={CHART.green} stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke={CHART.grid} />
                    <XAxis dataKey="label" tick={AXIS_TICK} axisLine={false} tickLine={false} />
                    <YAxis tick={AXIS_TICK} axisLine={false} tickLine={false} />
                    <ReTooltip contentStyle={TOOLTIP_STYLE} formatter={(val) => kes(val)} />
                    <Legend wrapperStyle={LEGEND_STYLE} />
                    <Area type="monotone" dataKey="revenue" name="Booked (KES)" stroke={CHART.navy} fill="url(#revGrad)" strokeWidth={2.5} />
                    <Area type="monotone" dataKey="paid" name="Paid (KES)" stroke={CHART.green} fill="url(#paidGrad)" strokeWidth={2.5} />
                  </AreaChart>
                </ResponsiveContainer>
              </Box>
            </SectionCard>

            {/* 3. Booking Status Mix + Operational Health */}
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: { xs: "1fr", xl: "minmax(0, 1fr) minmax(0, 1.15fr)" },
                gap: 2.5,
              }}
            >
              <SectionCard index={5} title="Booking Status Mix" subtitle="All bookings by current status">
                <Box sx={{ width: "100%", height: 240 }}>
                  {(charts.by_booking_status || []).length === 0 ? (
                    <Box sx={{ height: "100%", display: "grid", placeItems: "center" }}>
                      <Typography sx={{ color: BRAND.soft, fontSize: "0.86rem" }}>No bookings yet</Typography>
                    </Box>
                  ) : (
                    <ResponsiveContainer>
                      <PieChart>
                        <Pie
                          data={charts.by_booking_status}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          innerRadius={52}
                          outerRadius={82}
                          paddingAngle={4}
                        >
                          {charts.by_booking_status.map((entry) => (
                            <Cell key={entry.name} fill={entry.color} />
                          ))}
                        </Pie>
                        <ReTooltip contentStyle={TOOLTIP_STYLE} />
                        <Legend wrapperStyle={{ ...LEGEND_STYLE, fontSize: "0.76rem" }} />
                      </PieChart>
                    </ResponsiveContainer>
                  )}
                </Box>
              </SectionCard>

              <SectionCard index={6} title="Operational Health" subtitle="Conversion, verification & lifecycle rates">
                <Stack spacing={1.75}>
                  <ProgressRow
                    label="Payment collection"
                    valuePct={kpis.collection_rate_pct ?? 0}
                    detail={`${kes(kpis.paid_revenue_kes)} / ${kes(kpis.total_revenue_kes)}`}
                    color={CHART.green}
                  />
                  <ProgressRow
                    label="Booking completion"
                    valuePct={kpis.completion_rate_pct ?? 0}
                    detail={`${kpis.completed_bookings ?? 0} / ${kpis.total_bookings ?? 0}`}
                    color={CHART.blue}
                  />
                  <ProgressRow
                    label="Driver verification"
                    valuePct={
                      kpis.total_drivers ? Math.round((kpis.verified_drivers / kpis.total_drivers) * 100) : 0
                    }
                    detail={`${kpis.verified_drivers ?? 0} / ${kpis.total_drivers ?? 0} verified`}
                    color={BRAND.navy}
                  />
                  <ProgressRow
                    label="Cargo insurance"
                    valuePct={kpis.insurance_adoption_pct ?? 0}
                    detail={`${kpis.insured_bookings ?? 0} / ${kpis.total_bookings ?? 0} insured`}
                    color={CHART.purple}
                  />
                  <Divider sx={{ borderColor: BRAND.line }} />
                  <Stack direction="row" spacing={0.75} useFlexGap flexWrap="wrap">
                    {(charts.by_delivery_status || []).map((st) => (
                      <Chip
                        key={st.stage}
                        size="small"
                        label={`${STAGE_LABEL[st.stage] || st.stage}: ${st.count}`}
                        sx={{
                          fontWeight: 700,
                          fontSize: "0.72rem",
                          bgcolor: "rgba(11, 31, 58, 0.05)",
                          color: BRAND.text,
                          border: `1px solid ${BRAND.line}`,
                        }}
                      />
                    ))}
                  </Stack>
                </Stack>
              </SectionCard>
            </Box>

            {/* 4. Fleet & Bookings by Vehicle Type */}
            <SectionCard
              index={7}
              title="Fleet & Bookings by Vehicle Type"
              subtitle="Registered vehicles vs bookings completed per category"
              badge="FLEET MIX"
            >
              <Box sx={{ width: "100%", height: 240 }}>
                {(charts.by_vehicle_type || []).length === 0 ? (
                  <Box sx={{ height: "100%", display: "grid", placeItems: "center" }}>
                    <Typography sx={{ color: BRAND.soft, fontSize: "0.86rem" }}>No vehicle data yet</Typography>
                  </Box>
                ) : (
                  <ResponsiveContainer>
                    <BarChart data={charts.by_vehicle_type} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke={CHART.grid} />
                      <XAxis dataKey="name" tick={AXIS_TICK} axisLine={false} tickLine={false} />
                      <YAxis allowDecimals={false} tick={AXIS_TICK} axisLine={false} tickLine={false} />
                      <ReTooltip contentStyle={TOOLTIP_STYLE} />
                      <Legend wrapperStyle={LEGEND_STYLE} />
                      <Bar dataKey="vehicles" name="Vehicles" fill={CHART.navy} radius={[8, 8, 0, 0]} maxBarSize={38} />
                      <Bar dataKey="bookings" name="Bookings" fill={CHART.gold} radius={[8, 8, 0, 0]} maxBarSize={38} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </Box>
            </SectionCard>

            {/* 4b. Daily Bookings Volume & Collection Rate */}
            <SectionCard
              index={8}
              title="14-Day Bookings Volume & Collection Rate"
              subtitle="Daily order count alongside M-Pesa collection percentage"
              badge="ORDER VELOCITY"
            >
              <Box sx={{ width: "100%", height: 250 }}>
                <ResponsiveContainer>
                  <ComposedChart data={dailyBookingsSeries} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={CHART.grid} />
                    <XAxis dataKey="label" tick={AXIS_TICK} axisLine={false} tickLine={false} />
                    <YAxis yAxisId="left" allowDecimals={false} tick={AXIS_TICK} axisLine={false} tickLine={false} />
                    <YAxis yAxisId="right" orientation="right" domain={[0, 100]} unit="%" tick={AXIS_TICK} axisLine={false} tickLine={false} />
                    <ReTooltip
                      contentStyle={TOOLTIP_STYLE}
                      formatter={(val, name) => (name === "Collection %" ? `${val}%` : val)}
                    />
                    <Legend wrapperStyle={LEGEND_STYLE} />
                    <Bar yAxisId="left" dataKey="bookings" name="Bookings" fill={CHART.blue} radius={[6, 6, 0, 0]} maxBarSize={28} />
                    <Line yAxisId="right" type="monotone" dataKey="collection_pct" name="Collection %" stroke={CHART.gold} strokeWidth={2.5} dot={{ r: 3, fill: CHART.gold }} />
                  </ComposedChart>
                </ResponsiveContainer>
              </Box>
            </SectionCard>

            {/* 4c. Revenue Breakdown & Operations Health Radar */}
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: { xs: "1fr", xl: "repeat(2, minmax(0, 1fr))" },
                gap: 2.5,
              }}
            >
              <SectionCard
                index={9}
                title="Revenue & Collections Split"
                subtitle="Paid vs unpaid GMV, VAT, and insurance premiums (KES)"
                badge="FINANCE"
              >
                <Box sx={{ width: "100%", height: 250 }}>
                  {revenueSplitSeries.length === 0 ? (
                    <Box sx={{ height: "100%", display: "grid", placeItems: "center" }}>
                      <Typography sx={{ color: BRAND.soft, fontSize: "0.86rem" }}>No financial data yet</Typography>
                    </Box>
                  ) : (
                    <ResponsiveContainer>
                      <PieChart>
                        <Pie
                          data={revenueSplitSeries}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          innerRadius={50}
                          outerRadius={82}
                          paddingAngle={3}
                        >
                          {revenueSplitSeries.map((entry) => (
                            <Cell key={entry.name} fill={entry.color} />
                          ))}
                        </Pie>
                        <ReTooltip contentStyle={TOOLTIP_STYLE} formatter={(val) => kes(val)} />
                        <Legend wrapperStyle={{ ...LEGEND_STYLE, fontSize: "0.75rem" }} />
                      </PieChart>
                    </ResponsiveContainer>
                  )}
                </Box>
              </SectionCard>

              <SectionCard
                index={10}
                title="Operations Health Radar"
                subtitle="Key platform performance rates (%)"
                badge="SCOREBOARD"
              >
                <Box sx={{ width: "100%", height: 250 }}>
                  <ResponsiveContainer>
                    <RadarChart data={healthRadarSeries} outerRadius="72%">
                      <PolarGrid stroke="rgba(11, 31, 58, 0.12)" />
                      <PolarAngleAxis dataKey="metric" tick={{ fontSize: 11, fill: BRAND.muted, fontWeight: 700 }} />
                      <PolarRadiusAxis angle={90} domain={[0, 100]} tick={{ fontSize: 10, fill: CHART.tick }} />
                      <Radar
                        name="Performance %"
                        dataKey="value"
                        stroke={CHART.gold}
                        fill={CHART.gold}
                        fillOpacity={0.28}
                        strokeWidth={2}
                      />
                      <ReTooltip contentStyle={TOOLTIP_STYLE} formatter={(val) => `${val}%`} />
                    </RadarChart>
                  </ResponsiveContainer>
                </Box>
              </SectionCard>
            </Box>

            {/* 4d. Delivery Lifecycle Pipeline */}
            <SectionCard
              index={11}
              title="Delivery Lifecycle Pipeline"
              subtitle="Distribution of deliveries across dispatch stages"
              badge="FULFILLMENT"
            >
              <Box sx={{ width: "100%", height: Math.max(200, deliveryStageSeries.length * 42) }}>
                {deliveryStageSeries.length === 0 ? (
                  <Box sx={{ height: "100%", display: "grid", placeItems: "center" }}>
                    <Typography sx={{ color: BRAND.soft, fontSize: "0.86rem" }}>No deliveries recorded yet</Typography>
                  </Box>
                ) : (
                  <ResponsiveContainer>
                    <BarChart data={deliveryStageSeries} layout="vertical" margin={{ top: 6, right: 20, left: 12, bottom: 6 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke={CHART.grid} horizontal={false} />
                      <XAxis type="number" allowDecimals={false} tick={AXIS_TICK} axisLine={false} tickLine={false} />
                      <YAxis type="category" dataKey="stage" width={110} tick={{ fontSize: 11, fill: BRAND.text, fontWeight: 600 }} axisLine={false} tickLine={false} />
                      <ReTooltip contentStyle={TOOLTIP_STYLE} />
                      <Bar dataKey="count" name="Deliveries" radius={[0, 8, 8, 0]} maxBarSize={24}>
                        {deliveryStageSeries.map((entry) => (
                          <Cell key={entry.stage} fill={entry.color} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </Box>
            </SectionCard>

            {/* 5. Top Drivers & Recent Bookings */}
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: { xs: "1fr", xl: "minmax(0, 1fr) minmax(0, 1.25fr)" },
                gap: 2.5,
              }}
            >
              <SectionCard index={8} title="Top Drivers" subtitle="Ranked by completed deliveries & rating">
                {topDrivers.length === 0 ? (
                  <Typography sx={{ color: BRAND.soft, fontSize: "0.86rem" }}>No drivers registered yet.</Typography>
                ) : (
                  <Stack spacing={1.25}>
                    {topDrivers.map((d) => (
                      <Stack
                        key={d.id}
                        direction="row"
                        alignItems="center"
                        justifyContent="space-between"
                        spacing={1.25}
                        sx={{
                          p: 1.35,
                          borderRadius: 2.5,
                          bgcolor: "#F7F9FC",
                          border: `1px solid ${BRAND.line}`,
                          transition: "background-color 0.15s ease, border-color 0.15s ease",
                          "&:hover": { bgcolor: "rgba(241,90,34,0.06)", borderColor: "rgba(241,90,34,0.28)" },
                        }}
                      >
                        <Stack direction="row" spacing={1.25} alignItems="center" sx={{ minWidth: 0 }}>
                          <Avatar
                            sx={{
                              width: 34,
                              height: 34,
                              fontSize: "0.8rem",
                              fontWeight: 800,
                              bgcolor: d.online ? BRAND.navy : "#94a3b8",
                            }}
                          >
                            {(d.full_name || "D").slice(0, 2).toUpperCase()}
                          </Avatar>
                          <Box sx={{ minWidth: 0 }}>
                            <Stack direction="row" spacing={0.75} alignItems="center">
                              <Box
                                sx={{
                                  width: 8,
                                  height: 8,
                                  borderRadius: "50%",
                                  bgcolor: d.online ? BRAND.green : "#94a3b8",
                                  flexShrink: 0,
                                }}
                              />
                              <Typography sx={{ fontWeight: 700, fontSize: "0.86rem", color: BRAND.text }} noWrap>
                                {d.full_name}
                              </Typography>
                            </Stack>
                            <Typography sx={{ fontSize: "0.74rem", color: BRAND.muted }}>
                              {d.completed_deliveries} delivered · {d.verification_status}
                            </Typography>
                          </Box>
                        </Stack>
                        <Chip
                          size="small"
                          label={d.rating_avg ? `★ ${d.rating_avg}` : "New"}
                          sx={{ fontWeight: 800, fontSize: "0.72rem", bgcolor: "rgba(241,90,34,0.1)", color: BRAND.gold }}
                        />
                      </Stack>
                    ))}
                  </Stack>
                )}
              </SectionCard>

              <SectionCard index={9} title="Recent Bookings" subtitle="Latest customer shipments">
                {recentBookings.length === 0 ? (
                  <Typography sx={{ color: BRAND.soft, fontSize: "0.86rem" }}>No bookings yet.</Typography>
                ) : (
                  <Stack spacing={1.25}>
                    {recentBookings.map((b) => {
                      const st = STATUS_STYLE[b.status] || { label: b.status, color: BRAND.navy };
                      return (
                        <Box
                          key={b.id}
                          sx={{
                            p: 1.4,
                            borderRadius: 2.5,
                            bgcolor: "#F7F9FC",
                            border: `1px solid ${BRAND.line}`,
                            transition: "background-color 0.15s ease, border-color 0.15s ease",
                            "&:hover": { bgcolor: "rgba(241,90,34,0.06)", borderColor: "rgba(241,90,34,0.28)" },
                          }}
                        >
                          <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1}>
                            <Typography sx={{ fontWeight: 800, fontSize: "0.84rem", color: BRAND.text }} noWrap>
                              {b.booking_number} · {b.customer_name}
                            </Typography>
                            <Typography
                              sx={{
                                fontWeight: 800,
                                fontSize: "0.86rem",
                                color: BRAND.gold,
                                whiteSpace: "nowrap",
                                fontVariantNumeric: "tabular-nums",
                              }}
                            >
                              {kes(b.total_amount)}
                            </Typography>
                          </Stack>
                          <Typography sx={{ fontSize: "0.76rem", color: BRAND.muted, mt: 0.3 }} noWrap>
                            {b.pickup} → {b.dropoff}
                          </Typography>
                          <Stack direction="row" spacing={0.75} sx={{ mt: 0.85 }} flexWrap="wrap" useFlexGap>
                            <Chip
                              size="small"
                              label={st.label}
                              sx={{ height: 22, fontSize: "0.68rem", fontWeight: 800, bgcolor: `${st.color}18`, color: st.color }}
                            />
                            <Chip
                              size="small"
                              label={b.paid ? "Paid" : "Unpaid"}
                              sx={{
                                height: 22,
                                fontSize: "0.68rem",
                                fontWeight: 800,
                                bgcolor: b.paid ? "rgba(22,163,74,0.12)" : "rgba(220,38,38,0.1)",
                                color: b.paid ? "#15803D" : "#B91C1C",
                              }}
                            />
                            {b.insured ? (
                              <Chip
                                size="small"
                                label="Insured"
                                sx={{ height: 22, fontSize: "0.68rem", fontWeight: 800, bgcolor: "rgba(124,58,237,0.12)", color: BRAND.purple }}
                              />
                            ) : null}
                          </Stack>
                        </Box>
                      );
                    })}
                  </Stack>
                )}
              </SectionCard>
            </Box>
          </Stack>
        )}
      </Box>
    </Box>
  );
}
