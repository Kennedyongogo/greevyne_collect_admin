import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Alert,
  Avatar,
  Box,
  Button,
  Skeleton,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from "@mui/material";
import CloudUploadRounded from "@mui/icons-material/CloudUploadRounded";
import TodayRounded from "@mui/icons-material/TodayRounded";
import GroupsRounded from "@mui/icons-material/GroupsRounded";
import AssignmentTurnedInRounded from "@mui/icons-material/AssignmentTurnedInRounded";
import TimerRounded from "@mui/icons-material/TimerRounded";
import HubRounded from "@mui/icons-material/HubRounded";
import ArrowForwardRounded from "@mui/icons-material/ArrowForwardRounded";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell as PieCell,
  ComposedChart,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { getPortalUser } from "../auth/portalAuth";
import { apiRequest } from "../lib/api";
import useLiveRefresh from "../lib/useLiveRefresh";
import { BRAND, initialsFromName } from "../components/brand";
import { formsPageSx } from "../components/Forms/formsUi";
import { fontBody } from "../components/Users/usersShared";
import {
  CHART,
  PIE_COLORS,
  Cell,
  ChartCard,
  ChartTooltip,
  EmptyChart,
  KpiCard,
  LegendDot,
  MiniProgress,
  TrendBadge,
  axisProps,
  cardShellSx,
} from "../components/Dashboard/dashboardUi";

const PERIODS = [
  { value: 7, label: "7 days" },
  { value: 30, label: "30 days" },
  { value: 90, label: "90 days" },
  { value: 365, label: "12 months" },
];

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

function timeAgo(value) {
  const time = value ? new Date(value).getTime() : NaN;
  if (Number.isNaN(time)) return "—";
  const diff = Date.now() - time;
  const minutes = Math.round(diff / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days} d ago`;
  return new Date(value).toLocaleDateString(undefined, { day: "numeric", month: "short" });
}

function formatMinutes(minutes) {
  if (minutes === null || minutes === undefined) return "—";
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  return m ? `${h} h ${m} min` : `${h} h`;
}

function shortLabel(text, max = 22) {
  if (!text) return "";
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

/** For long periods, label every Nth tick so the axis stays readable. */
function tickInterval(points) {
  if (points <= 10) return 0;
  if (points <= 31) return Math.ceil(points / 8) - 1;
  return Math.ceil(points / 10) - 1;
}

export default function Home() {
  const user = getPortalUser();
  const navigate = useNavigate();
  const [days, setDays] = useState(30);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(
    async ({ silent = false } = {}) => {
      if (!silent) {
        setLoading(true);
        setError("");
      }
      try {
        const res = await apiRequest("/dashboard", { query: { days, tz: new Date().getTimezoneOffset() } });
        setData(res.data);
        setError("");
      } catch (err) {
        // A failed background refresh keeps the last good numbers on screen.
        if (!silent) setError(err.message || "Could not load the dashboard.");
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [days]
  );

  useEffect(() => {
    load();
  }, [load]);

  useLiveRefresh(load);

  const k = data?.kpis;
  const first = loading && !data;
  const periodLabel = PERIODS.find((p) => p.value === days)?.label.toLowerCase();
  const hasPeriodData = (k?.periodSubmissions || 0) > 0;

  const formBars = useMemo(
    () =>
      (data?.byForm || [])
        .filter((f) => f.status !== "draft" || f.submissions > 0)
        .slice(0, 8)
        .map((f) => ({ ...f, name: shortLabel(f.code || f.title, 18) })),
    [data]
  );
  const coverage = useMemo(
    () =>
      (data?.byForm || [])
        .filter((f) => f.status === "published")
        .map((f) => ({ ...f, name: shortLabel(f.code || f.title, 18), idle: Math.max(f.assigned - f.active, 0) })),
    [data]
  );
  const enumeratorActivity = useMemo(
    () =>
      k
        ? [
            { label: "Active", value: k.activeEnumerators },
            { label: "No uploads", value: Math.max(k.enumerators - k.activeEnumerators, 0) },
          ]
        : [],
    [k]
  );
  const peakHour = useMemo(() => {
    const hours = data?.hourly || [];
    const top = hours.reduce((best, h) => (h.submissions > (best?.submissions || 0) ? h : best), null);
    return top ? top.label : null;
  }, [data]);

  return (
    <Box sx={{ ...formsPageSx, pt: 0 }}>
      <Box sx={{ width: "100%" }}>
        <Box
          sx={{
            mx: { xs: -1.5, sm: -2, md: -3 },
            px: { xs: 2, sm: 3, md: 4 },
            py: { xs: 1.25, sm: 1.5 },
            mb: 3,
            color: "#fff",
            bgcolor: BRAND.teal,
          }}
        >
          <Box
            sx={{
              display: "flex",
              flexDirection: { xs: "column", md: "row" },
              alignItems: { xs: "flex-start", md: "center" },
              gap: { xs: 1, md: 2 },
            }}
          >
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography sx={{ fontSize: { xs: "1.1rem", sm: "1.3rem" }, fontWeight: 800, lineHeight: 1.3 }}>
                {greeting()}, {user?.name?.split(" ")[0] || "Admin"}
              </Typography>
              <Typography sx={{ opacity: 0.82, mt: 0.25, fontSize: { xs: "0.82rem", sm: "0.9rem" } }}>
                Here is an overview of the Greevyne Collect team gathering field data.
              </Typography>
            </Box>
            <Box sx={{ display: "flex", alignItems: "center", gap: 1, flexWrap: "wrap" }}>
              <ToggleButtonGroup
                exclusive
                size="small"
                value={days}
                onChange={(_, v) => v && setDays(v)}
                sx={{
                  bgcolor: "rgba(255,255,255,0.08)",
                  borderRadius: 2.5,
                  p: 0.4,
                  "& .MuiToggleButton-root": {
                    border: 0,
                    borderRadius: "10px !important",
                    color: "rgba(255,255,255,0.78)",
                    fontFamily: fontBody,
                    fontWeight: 700,
                    textTransform: "none",
                    px: { xs: 1.1, sm: 1.5 },
                    py: 0.5,
                  },
                  "& .Mui-selected": { bgcolor: `${CHART.amber} !important`, color: `${CHART.teal} !important` },
                }}
              >
                {PERIODS.map((p) => (
                  <ToggleButton key={p.value} value={p.value}>
                    {p.label}
                  </ToggleButton>
                ))}
              </ToggleButtonGroup>
            </Box>
          </Box>
        </Box>

        {error ? (
          <Alert
            severity="error"
            sx={{ mb: 2, borderRadius: 3 }}
            action={
              <Button color="inherit" size="small" onClick={load}>
                Retry
              </Button>
            }
          >
            {error}
          </Alert>
        ) : null}

        {/* KPIs */}
        <Box
          sx={{
            display: "grid",
            gap: { xs: 1.5, sm: 2 },
            gridTemplateColumns: { xs: "repeat(2, minmax(0,1fr))", md: "repeat(3, minmax(0,1fr))", xl: "repeat(6, minmax(0,1fr))" },
            mb: 2,
          }}
        >
          <KpiCard
            loading={first}
            icon={<CloudUploadRounded />}
            label="Submissions"
            value={(k?.periodSubmissions ?? 0).toLocaleString()}
            badge={<TrendBadge value={k?.submissionsChange} />}
            hint={`${(k?.totalSubmissions ?? 0).toLocaleString()} all time · ${k?.avgPerDay ?? 0}/day`}
            footer={
              <Box sx={{ height: 34, mt: 0.5 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data?.timeline || []} margin={{ top: 2, right: 0, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="spark" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={CHART.green} stopOpacity={0.35} />
                        <stop offset="100%" stopColor={CHART.green} stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <Area type="monotone" dataKey="submissions" stroke={CHART.green} strokeWidth={2} fill="url(#spark)" />
                  </AreaChart>
                </ResponsiveContainer>
              </Box>
            }
          />
          <KpiCard
            loading={first}
            icon={<TodayRounded />}
            accent={CHART.amber}
            label="Today"
            value={(k?.today ?? 0).toLocaleString()}
            hint={peakHour && hasPeriodData ? `Busiest hour: ${peakHour}` : "Uploads received today"}
          />
          <KpiCard
            loading={first}
            icon={<GroupsRounded />}
            accent={CHART.mid}
            label="Active enumerators"
            value={`${k?.activeEnumerators ?? 0} / ${k?.enumerators ?? 0}`}
            hint={`${k?.newUsers ?? 0} new ${k?.newUsers === 1 ? "account" : "accounts"} this period`}
            footer={<MiniProgress value={k?.enumerators ? (k.activeEnumerators / k.enumerators) * 100 : 0} color={CHART.mid} />}
          />
          <KpiCard
            loading={first}
            icon={<AssignmentTurnedInRounded />}
            label="Live forms"
            value={`${k?.liveForms ?? 0}`}
            hint={`${k?.forms ?? 0} forms in total`}
            footer={<MiniProgress value={k?.forms ? (k.liveForms / k.forms) * 100 : 0} />}
          />
          <KpiCard
            loading={first}
            icon={<HubRounded />}
            accent={CHART.amber}
            label="Assignment coverage"
            value={k?.assignmentCoverage === null || k?.assignmentCoverage === undefined ? "—" : `${k.assignmentCoverage}%`}
            hint={`${k?.publishedAssigned ?? 0} of ${k?.liveForms ?? 0} live forms staffed · ${k?.assignments ?? 0} assignments`}
            footer={<MiniProgress value={k?.assignmentCoverage ?? 0} color={CHART.amber} />}
          />
          <KpiCard
            loading={first}
            icon={<TimerRounded />}
            accent={CHART.teal}
            label="Median fill time"
            value={formatMinutes(k?.medianMinutes)}
            hint={k?.timedSubmissions ? `From ${k.timedSubmissions} timed submissions` : "Recorded by the mobile app"}
          />
        </Box>

        {/* Charts */}
        <Box sx={{ display: "grid", gap: { xs: 1.5, sm: 2 }, gridTemplateColumns: "repeat(12, minmax(0,1fr))" }}>
          <Cell span={8} md={12}>
            <ChartCard
              loading={first}
              title="Submissions over time"
              subtitle="Daily uploads (bars) and the running total (line)"
              height={300}
            >
              {data?.timeline?.length && (hasPeriodData || k?.totalSubmissions) ? (
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={data.timeline} margin={{ top: 8, right: 4, left: -18, bottom: 0 }}>
                    <defs>
                      <linearGradient id="barFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={CHART.green} stopOpacity={0.95} />
                        <stop offset="100%" stopColor={CHART.mid} stopOpacity={0.55} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid vertical={false} stroke={CHART.grid} />
                    <XAxis dataKey="label" {...axisProps} interval={tickInterval(data.timeline.length)} />
                    <YAxis yAxisId="left" allowDecimals={false} {...axisProps} />
                    <YAxis yAxisId="right" orientation="right" allowDecimals={false} {...axisProps} width={36} />
                    <Tooltip content={<ChartTooltip />} cursor={{ fill: "rgba(31,107,92,0.06)" }} />
                    <Legend iconType="circle" wrapperStyle={{ fontFamily: fontBody, fontSize: 12 }} />
                    <Bar yAxisId="left" dataKey="submissions" name="Daily" fill="url(#barFill)" radius={[6, 6, 0, 0]} maxBarSize={28} />
                    <Line
                      yAxisId="right"
                      type="monotone"
                      dataKey="cumulative"
                      name="Running total"
                      stroke={CHART.amber}
                      strokeWidth={2.5}
                      dot={false}
                      activeDot={{ r: 5 }}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              ) : (
                <EmptyChart message="Submissions will appear here once enumerators start uploading." />
              )}
            </ChartCard>
          </Cell>

          <Cell span={4} md={6}>
            <ChartCard loading={first} title="Forms by status" subtitle="Draft, live and closed questionnaires" height={300}>
              <DonutWithLegend
                data={(data?.formStatus || []).map((s) => ({ name: s.label, value: s.value }))}
                colors={[CHART.green, CHART.sage, CHART.amber]}
                centerLabel="forms"
                empty="Create your first form to see it here."
              />
            </ChartCard>
          </Cell>

          <Cell span={7} md={6}>
            <ChartCard
              loading={first}
              title="Submissions by form"
              subtitle={`All time vs the last ${periodLabel}`}
              height={300}
              action={
                <Button
                  size="small"
                  endIcon={<ArrowForwardRounded />}
                  onClick={() => navigate("/forms")}
                  sx={{ textTransform: "none", fontWeight: 700, color: CHART.green, fontFamily: fontBody }}
                >
                  Forms
                </Button>
              }
            >
              {formBars.some((f) => f.submissions > 0) ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={formBars} layout="vertical" margin={{ top: 0, right: 12, left: 8, bottom: 0 }} barGap={3}>
                    <CartesianGrid horizontal={false} stroke={CHART.grid} />
                    <XAxis type="number" allowDecimals={false} {...axisProps} />
                    <YAxis type="category" dataKey="name" width={110} {...axisProps} />
                    <Tooltip
                      content={<ChartTooltip formatLabel={(_, p) => p?.[0]?.payload?.title} />}
                      cursor={{ fill: "rgba(31,107,92,0.06)" }}
                    />
                    <Legend iconType="circle" wrapperStyle={{ fontFamily: fontBody, fontSize: 12 }} />
                    <Bar
                      dataKey="submissions"
                      name="All time"
                      fill={CHART.green}
                      radius={[0, 6, 6, 0]}
                      maxBarSize={16}
                      cursor="pointer"
                      onClick={(d) => navigate(`/forms/${d.id}/data`)}
                    />
                    <Bar dataKey="period" name={`Last ${periodLabel}`} fill={CHART.amber} radius={[0, 6, 6, 0]} maxBarSize={16} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <EmptyChart message="No form has received submissions yet." />
              )}
            </ChartCard>
          </Cell>

          <Cell span={5} md={6}>
            <ChartCard loading={first} title="Top enumerators" subtitle={`Uploads in the last ${periodLabel}`} height={300}>
              {data?.enumerators?.some((e) => e.submissions > 0) ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={data.enumerators.filter((e) => e.submissions > 0).map((e) => ({ ...e, short: shortLabel(e.name, 16) }))}
                    layout="vertical"
                    margin={{ top: 0, right: 16, left: 8, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient id="enumFill" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%" stopColor={CHART.mid} />
                        <stop offset="100%" stopColor={CHART.green} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid horizontal={false} stroke={CHART.grid} />
                    <XAxis type="number" allowDecimals={false} {...axisProps} />
                    <YAxis type="category" dataKey="short" width={100} {...axisProps} />
                    <Tooltip
                      content={<ChartTooltip formatLabel={(_, p) => p?.[0]?.payload?.name} />}
                      cursor={{ fill: "rgba(31,107,92,0.06)" }}
                    />
                    <Bar
                      dataKey="submissions"
                      name="Submissions"
                      fill="url(#enumFill)"
                      radius={[0, 8, 8, 0]}
                      maxBarSize={18}
                      label={{ position: "right", fill: CHART.teal, fontSize: 11, fontWeight: 700 }}
                    />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <EmptyChart
                  message={
                    k?.enumerators
                      ? "No enumerator has uploaded in this period."
                      : "Create enumerator accounts in Users to start collecting."
                  }
                />
              )}
            </ChartCard>
          </Cell>

          <Cell span={4} md={6}>
            <ChartCard loading={first} title="Busiest days" subtitle="Uploads by day of the week" height={240}>
              {hasPeriodData ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.weekday} margin={{ top: 8, right: 4, left: -22, bottom: 0 }}>
                    <CartesianGrid vertical={false} stroke={CHART.grid} />
                    <XAxis dataKey="label" {...axisProps} />
                    <YAxis allowDecimals={false} {...axisProps} />
                    <Tooltip content={<ChartTooltip />} cursor={{ fill: "rgba(31,107,92,0.06)" }} />
                    <Bar dataKey="submissions" name="Submissions" radius={[6, 6, 0, 0]} maxBarSize={30}>
                      {data.weekday.map((d) => {
                        const max = Math.max(...data.weekday.map((w) => w.submissions));
                        return <PieCell key={d.label} fill={d.submissions === max && max > 0 ? CHART.amber : CHART.sage} />;
                      })}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <EmptyChart />
              )}
            </ChartCard>
          </Cell>

          <Cell span={5} md={6}>
            <ChartCard loading={first} title="Time of day" subtitle="When uploads arrive (your local time)" height={240}>
              {hasPeriodData ? (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={data.hourly} margin={{ top: 8, right: 8, left: -22, bottom: 0 }}>
                    <CartesianGrid vertical={false} stroke={CHART.grid} />
                    <XAxis dataKey="label" {...axisProps} interval={3} />
                    <YAxis allowDecimals={false} {...axisProps} />
                    <Tooltip content={<ChartTooltip />} />
                    <Line
                      type="monotone"
                      dataKey="submissions"
                      name="Submissions"
                      stroke={CHART.green}
                      strokeWidth={2.5}
                      dot={{ r: 2.5, fill: CHART.green }}
                      activeDot={{ r: 5, fill: CHART.amber }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <EmptyChart />
              )}
            </ChartCard>
          </Cell>

          <Cell span={3} md={6}>
            <ChartCard loading={first} title="Enumerator activity" subtitle={`Uploaded in the last ${periodLabel}`} height={240}>
              <DonutWithLegend
                data={enumeratorActivity.map((d) => ({ name: d.label, value: d.value }))}
                colors={[CHART.green, CHART.mint]}
                centerLabel="enumerators"
                compact
                empty="No enumerator accounts yet."
              />
            </ChartCard>
          </Cell>

          <Cell span={7} md={12}>
            <ChartCard
              loading={first}
              title="Live form staffing"
              subtitle={`Assigned enumerators who uploaded in the last ${periodLabel} vs those who have not`}
              height={260}
            >
              {coverage.length ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={coverage} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                    <CartesianGrid vertical={false} stroke={CHART.grid} />
                    <XAxis dataKey="name" {...axisProps} />
                    <YAxis allowDecimals={false} {...axisProps} />
                    <Tooltip
                      content={<ChartTooltip formatLabel={(_, p) => p?.[0]?.payload?.title} />}
                      cursor={{ fill: "rgba(31,107,92,0.06)" }}
                    />
                    <Legend iconType="circle" wrapperStyle={{ fontFamily: fontBody, fontSize: 12 }} />
                    <Bar dataKey="active" name="Uploading" stackId="a" fill={CHART.green} maxBarSize={44} />
                    <Bar dataKey="idle" name="Not yet uploading" stackId="a" fill={CHART.sand} radius={[6, 6, 0, 0]} maxBarSize={44} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <EmptyChart message="Publish a form and assign enumerators to see staffing." />
              )}
            </ChartCard>
          </Cell>

          <Cell span={5} md={12}>
            <RecentSubmissions loading={first} rows={data?.recent || []} onOpen={(r) => navigate(`/forms/${r.form_id}/data`)} />
          </Cell>
        </Box>
      </Box>
    </Box>
  );
}

function DonutWithLegend({ data, colors = PIE_COLORS, centerLabel, empty, compact }) {
  const total = data.reduce((sum, d) => sum + d.value, 0);
  if (!total) return <EmptyChart message={empty} />;
  return (
    <Box
      sx={{
        height: "100%",
        display: "flex",
        flexDirection: compact ? "column" : { xs: "column", sm: "row", md: "column" },
        alignItems: "stretch",
        gap: 1.5,
      }}
    >
      <Box sx={{ flex: 1, minHeight: compact ? 140 : 170, position: "relative" }}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Tooltip content={<ChartTooltip />} />
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              innerRadius="62%"
              outerRadius="92%"
              paddingAngle={data.filter((d) => d.value).length > 1 ? 3 : 0}
              stroke="none"
              cornerRadius={6}
            >
              {data.map((d, i) => (
                <PieCell key={d.name} fill={colors[i % colors.length]} />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <Box
          sx={{
            position: "absolute",
            inset: 0,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            pointerEvents: "none",
          }}
        >
          <Typography sx={{ fontFamily: fontBody, fontWeight: 800, fontSize: compact ? "1.4rem" : "1.7rem", color: CHART.teal, lineHeight: 1 }}>
            {total}
          </Typography>
          <Typography sx={{ fontFamily: fontBody, fontSize: "0.72rem", color: CHART.muted }}>{centerLabel}</Typography>
        </Box>
      </Box>
      <Box sx={{ display: "flex", flexDirection: "column", gap: 0.75, justifyContent: "center", minWidth: 140 }}>
        {data.map((d, i) => (
          <LegendDot key={d.name} color={colors[i % colors.length]} label={d.name} value={d.value} />
        ))}
      </Box>
    </Box>
  );
}

function RecentSubmissions({ rows, loading, onOpen }) {
  return (
    <Box sx={{ ...cardShellSx, flex: 1 }}>
      <Typography sx={{ fontFamily: fontBody, fontWeight: 800, fontSize: "0.98rem", color: CHART.teal }}>
        Latest uploads
      </Typography>
      <Typography sx={{ fontFamily: fontBody, fontSize: "0.78rem", color: CHART.muted, mt: 0.25, mb: 1.5 }}>
        The most recent submissions from the field
      </Typography>
      {loading ? (
        Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} height={46} />)
      ) : rows.length ? (
        <Box sx={{ display: "flex", flexDirection: "column", gap: 0.5 }}>
          {rows.map((r) => (
            <Box
              key={r.id}
              onClick={() => onOpen(r)}
              sx={{
                display: "flex",
                alignItems: "center",
                gap: 1.25,
                p: 1,
                borderRadius: 2.5,
                cursor: "pointer",
                transition: "background .15s",
                "&:hover": { bgcolor: "#F3F7F5" },
              }}
            >
              <Avatar sx={{ width: 34, height: 34, bgcolor: "rgba(31,107,92,0.12)", color: CHART.green, fontSize: "0.8rem", fontWeight: 800 }}>
                {initialsFromName(r.enumerator)}
              </Avatar>
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography noWrap sx={{ fontFamily: fontBody, fontWeight: 700, fontSize: "0.86rem", color: CHART.teal }}>
                  {r.enumerator}
                </Typography>
                <Typography noWrap sx={{ fontFamily: fontBody, fontSize: "0.76rem", color: CHART.muted }}>
                  {r.form_title}
                </Typography>
              </Box>
              <Typography sx={{ fontFamily: fontBody, fontSize: "0.74rem", color: CHART.muted, whiteSpace: "nowrap" }}>
                {timeAgo(r.created_at)}
              </Typography>
            </Box>
          ))}
        </Box>
      ) : (
        <Box sx={{ height: 200 }}>
          <EmptyChart message="Uploads from the mobile app will be listed here." />
        </Box>
      )}
    </Box>
  );
}
