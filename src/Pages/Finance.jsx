import React, { useCallback, useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import Swal from "sweetalert2";
import {
  Alert,
  Box,
  Button,
  Chip,
  MenuItem,
  Skeleton,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import AccountBalanceWalletRoundedIcon from "@mui/icons-material/AccountBalanceWalletRounded";
import PercentRoundedIcon from "@mui/icons-material/PercentRounded";
import PaymentsRoundedIcon from "@mui/icons-material/PaymentsRounded";
import HourglassTopRoundedIcon from "@mui/icons-material/HourglassTopRounded";
import LocalShippingRoundedIcon from "@mui/icons-material/LocalShippingRounded";
import ReportProblemRoundedIcon from "@mui/icons-material/ReportProblemRounded";
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import InputAdornment from "@mui/material/InputAdornment";
import { getPortalToken } from "../auth/portalAuth";
import { pageShellSx } from "../components/Users/usersShared";

const LIVE_POLL_MS = 8000;

const BRAND = {
  navy: "#0B1F3A",
  navyDeep: "#071426",
  navyMid: "#16355F",
  gold: "#F15A22",
  green: "#15803d",
  canvas: "#F4F7FB",
  border: "rgba(11, 31, 58, 0.08)",
  line: "rgba(11, 31, 58, 0.12)",
  ink: "#0B1F3A",
  inkMuted: "rgba(11, 31, 58, 0.62)",
  inkSoft: "rgba(11, 31, 58, 0.46)",
};

const fontBody = '"Plus Jakarta Sans", system-ui, sans-serif';

const STAGE_META = {
  unpaid: { label: "Unpaid", color: "#b45309", bg: "rgba(180,83,9,0.12)" },
  held: { label: "Held", color: "#1d4ed8", bg: "rgba(29,78,216,0.12)" },
  ready_for_payout: { label: "Ready for payout", color: "#7c3aed", bg: "rgba(124,58,237,0.12)" },
  payout_processing: { label: "Payout processing", color: "#0369a1", bg: "rgba(3,105,161,0.12)" },
  driver_paid: { label: "Driver paid", color: "#15803d", bg: "rgba(21,128,61,0.12)" },
  payout_failed: { label: "Payout failed", color: "#b91c1c", bg: "rgba(185,28,28,0.12)" },
  cancelled: { label: "Cancelled", color: "#64748b", bg: "rgba(100,116,139,0.12)" },
};

const kes = (v) =>
  `KES ${Number(v || 0).toLocaleString(undefined, { maximumFractionDigits: 0 })}`;

const fieldSx = {
  "& .MuiOutlinedInput-root": {
    borderRadius: "12px",
    bgcolor: "#fff",
    fontFamily: fontBody,
    fontWeight: 700,
    "& fieldset": { borderColor: BRAND.line },
    "&:hover fieldset": { borderColor: "rgba(11,31,58,0.28)" },
    "&.Mui-focused fieldset": { borderColor: BRAND.gold, borderWidth: "1.5px" },
  },
  "& .MuiInputLabel-root": { fontFamily: fontBody, fontWeight: 700 },
  "& .MuiInputBase-input": { fontFamily: fontBody },
};

async function financeFetch(path, { method = "GET", body } = {}) {
  const token = getPortalToken();
  const res = await fetch(`/api/admin${path}`, {
    method,
    headers: {
      Accept: "application/json",
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.success === false) {
    throw new Error(json.message || "Request failed");
  }
  return json.data;
}

function KpiTile({ icon, label, value, hint, accent = BRAND.navy, loading }) {
  return (
    <Box
      sx={{
        position: "relative",
        overflow: "hidden",
        p: 1.75,
        borderRadius: "16px",
        bgcolor: "#fff",
        border: `1px solid ${BRAND.border}`,
        minWidth: 0,
        height: "100%",
        boxSizing: "border-box",
        boxShadow: "0 14px 28px -22px rgba(7,20,38,0.55)",
        "&::before": {
          content: '""',
          position: "absolute",
          left: 0,
          top: 0,
          bottom: 0,
          width: 3,
          bgcolor: accent,
        },
      }}
    >
      <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={1}>
        <Box sx={{ minWidth: 0 }}>
          <Typography
            sx={{
              fontFamily: fontBody,
              fontSize: "0.68rem",
              fontWeight: 800,
              letterSpacing: "0.08em",
              color: BRAND.inkSoft,
              textTransform: "uppercase",
            }}
          >
            {label}
          </Typography>
          {loading ? (
            <Skeleton variant="text" width={108} height={34} sx={{ mt: 0.4 }} />
          ) : (
            <Typography
              sx={{
                fontFamily: fontBody,
                fontWeight: 800,
                fontSize: { xs: "1.2rem", md: "1.32rem" },
                color: BRAND.navyDeep,
                letterSpacing: "-0.03em",
                mt: 0.35,
                lineHeight: 1.15,
              }}
            >
              {value}
            </Typography>
          )}
        </Box>
        <Box
          sx={{
            width: 36,
            height: 36,
            borderRadius: "11px",
            display: "grid",
            placeItems: "center",
            bgcolor: `${accent}16`,
            color: accent,
            flexShrink: 0,
          }}
        >
          {icon}
        </Box>
      </Stack>
      {loading ? (
        <Skeleton variant="text" width="72%" height={16} sx={{ mt: 0.6 }} />
      ) : hint ? (
        <Typography sx={{ fontFamily: fontBody, fontSize: "0.74rem", color: BRAND.inkMuted, mt: 0.7 }}>
          {hint}
        </Typography>
      ) : null}
    </Box>
  );
}

function FlowSkeleton() {
  return (
    <Stack spacing={1.15}>
      {[0, 1, 2].map((item) => (
        <Box
          key={item}
          sx={{
            p: 1.5,
            borderRadius: "14px",
            border: `1px solid ${BRAND.border}`,
            bgcolor: BRAND.canvas,
          }}
        >
          <Stack direction="row" justifyContent="space-between" sx={{ mb: 1 }}>
            <Skeleton variant="text" width="42%" height={22} />
            <Skeleton variant="text" width={84} height={22} />
          </Stack>
          <Skeleton variant="rounded" height={46} sx={{ borderRadius: "10px" }} />
        </Box>
      ))}
    </Stack>
  );
}

export default function Finance() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [overview, setOverview] = useState(null);
  const [rows, setRows] = useState([]);
  const [stage, setStage] = useState("");
  const [q, setQ] = useState("");
  const [commissionPct, setCommissionPct] = useState("8");
  const inFlightRef = React.useRef(false);

  const loadAll = useCallback(async ({ silent = false, syncForm = false } = {}) => {
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    if (!silent) {
      setLoading(true);
      setError("");
    }
    try {
      const params = new URLSearchParams();
      if (stage) params.set("stage", stage);
      if (q.trim()) params.set("q", q.trim());
      params.set("limit", "80");

      const [ov, flow] = await Promise.all([
        financeFetch("/finance/overview"),
        financeFetch(`/finance/revenue-flow?${params.toString()}`),
      ]);

      setOverview(ov);
      setRows(flow.rows || []);
      const rule = ov?.rule || flow.rule;
      if (syncForm && rule) {
        setCommissionPct(String(rule.commission_pct ?? 8));
      }
      if (silent) setError("");
    } catch (err) {
      if (!silent) setError(err.message || "Could not load finance data");
    } finally {
      inFlightRef.current = false;
      if (!silent) setLoading(false);
    }
  }, [stage, q]);

  useEffect(() => {
    loadAll({ syncForm: true });
  }, [loadAll]);

  useEffect(() => {
    const timer = setInterval(() => {
      if (document.visibilityState === "hidden") return;
      loadAll({ silent: true, syncForm: false });
    }, LIVE_POLL_MS);
    return () => clearInterval(timer);
  }, [loadAll]);

  const example = useMemo(() => {
    const pct = Number(commissionPct);
    const trip = 5000;
    if (!Number.isFinite(pct)) return null;
    const lodit = Math.round(((trip * pct) / 100) * 100) / 100;
    return {
      trip,
      pct,
      driverPct: Math.round((100 - pct) * 10) / 10,
      lodit,
      driver: Math.round((trip - lodit) * 100) / 100,
    };
  }, [commissionPct]);

  const saveCommission = async () => {
    setSaving(true);
    try {
      const data = await financeFetch("/finance/commission", {
        method: "PUT",
        body: {
          commission_pct: Number(commissionPct),
        },
      });
      setOverview((prev) => ({ ...(prev || {}), rule: data.rule }));
      await Swal.fire({
        icon: "success",
        title: "Split updated",
        text: "New quotes will use this commission rate. Existing paid bookings keep their stored quote commission.",
        confirmButtonColor: BRAND.gold,
        timer: 1800,
        showConfirmButton: false,
      });
      await loadAll({ syncForm: true });
    } catch (err) {
      await Swal.fire({
        icon: "error",
        title: "Could not save",
        text: err.message,
        confirmButtonColor: BRAND.gold,
      });
    } finally {
      setSaving(false);
    }
  };

  const kpis = overview?.kpis || {};
  const kpiLoading = loading && !overview;
  const splitPct = Math.min(100, Math.max(0, Number(example?.pct) || 0));

  return (
    <Box
      sx={{
        ...pageShellSx,
        width: "100%",
        maxWidth: "100%",
        mx: 0,
        px: { xs: 1.5, sm: 2, md: 2.5 },
        pt: { xs: 1.25, md: 1.5 },
        pb: { xs: 2.5, md: 3 },
        overflowY: "auto",
        WebkitOverflowScrolling: "touch",
        boxSizing: "border-box",
        background: `
          radial-gradient(ellipse 70% 42% at 100% 0%, rgba(241,90,34,0.1) 0%, transparent 55%),
          linear-gradient(180deg, #F7F9FC 0%, #EEF3F8 100%)
        `,
      }}
    >
      {error ? (
        <Alert severity="error" sx={{ mb: 2, borderRadius: 2, fontFamily: fontBody }}>
          {error}
        </Alert>
      ) : null}

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "1fr",
            sm: "repeat(2, minmax(0, 1fr))",
            lg: "repeat(3, minmax(0, 1fr))",
            xl: "repeat(6, minmax(0, 1fr))",
          },
          gap: 1.25,
          mb: 1.5,
        }}
      >
        <KpiTile
          icon={<PaymentsRoundedIcon fontSize="small" />}
          label="Collected"
          value={kes(kpis.collected_kes)}
          hint={`${kpis.paid_payments_count || 0} paid payments`}
          accent={BRAND.green}
          loading={kpiLoading}
        />
        <KpiTile
          icon={<HourglassTopRoundedIcon fontSize="small" />}
          label="Held"
          value={kes(kpis.held_kes)}
          hint="Paid, not yet delivered"
          accent="#1d4ed8"
          loading={kpiLoading}
        />
        <KpiTile
          icon={<LocalShippingRoundedIcon fontSize="small" />}
          label="Ready for payout"
          value={kes(kpis.ready_for_payout_kes)}
          hint="Delivered, awaiting transfer"
          accent="#7c3aed"
          loading={kpiLoading}
        />
        <KpiTile
          icon={<PercentRoundedIcon fontSize="small" />}
          label="Commission earned"
          value={kes(kpis.commission_earned_kes)}
          hint="LODIT share on paid-out trips"
          accent={BRAND.gold}
          loading={kpiLoading}
        />
        <KpiTile
          icon={<AccountBalanceWalletRoundedIcon fontSize="small" />}
          label="Driver paid"
          value={kes(kpis.driver_paid_kes)}
          hint={`${kpis.payout_pending_count || 0} pending · ${kpis.payout_failed_count || 0} failed`}
          accent={BRAND.navy}
          loading={kpiLoading}
        />
        <KpiTile
          icon={<ReportProblemRoundedIcon fontSize="small" />}
          label="Unpaid bookings"
          value={String(kpis.unpaid_bookings || 0)}
          hint="Awaiting customer payment"
          accent="#b45309"
          loading={kpiLoading}
        />
      </Box>

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr", lg: "minmax(0, 0.92fr) minmax(0, 1.4fr)" },
          gap: 1.5,
          alignItems: "stretch",
        }}
      >
        <Box
          component={motion.div}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          sx={{
            p: { xs: 1.75, md: 2 },
            borderRadius: "18px",
            bgcolor: "#fff",
            border: `1px solid ${BRAND.border}`,
            boxShadow: "0 16px 32px -24px rgba(7,20,38,0.5)",
            boxSizing: "border-box",
            minWidth: 0,
            height: "100%",
            display: "flex",
            flexDirection: "column",
            position: "relative",
            overflow: "hidden",
            "&::before": {
              content: '""',
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              height: 3,
              background: `linear-gradient(90deg, ${BRAND.gold}, ${BRAND.navy})`,
            },
          }}
        >
          <Stack direction="row" spacing={1.15} alignItems="center" sx={{ mb: 1.75, pt: 0.4 }}>
            <Box
              sx={{
                width: 40,
                height: 40,
                borderRadius: "12px",
                display: "grid",
                placeItems: "center",
                bgcolor: BRAND.navy,
                color: "#fff",
                flexShrink: 0,
              }}
            >
              <PercentRoundedIcon fontSize="small" />
            </Box>
            <Box sx={{ minWidth: 0 }}>
              <Typography sx={{ fontFamily: fontBody, fontWeight: 800, fontSize: "1.02rem", color: BRAND.navyDeep }}>
                Split setup
              </Typography>
              <Typography sx={{ fontFamily: fontBody, fontSize: "0.76rem", color: BRAND.inkMuted }}>
                Commission kept from each trip. Drivers receive the rest after payout.
              </Typography>
            </Box>
          </Stack>

          <Box
            sx={{
              p: 1.5,
              borderRadius: "14px",
              bgcolor: BRAND.navy,
              color: "#fff",
              mb: 1.5,
            }}
          >
            <Typography sx={{ fontFamily: fontBody, fontSize: "0.68rem", fontWeight: 800, letterSpacing: "0.1em", opacity: 0.72 }}>
              CURRENT SPLIT
            </Typography>
            <Stack direction="row" justifyContent="space-between" alignItems="flex-end" sx={{ mt: 0.4, mb: 1.1 }}>
              <Typography sx={{ fontFamily: fontBody, fontWeight: 800, fontSize: "1.7rem", letterSpacing: "-0.04em", lineHeight: 1 }}>
                {Number.isFinite(Number(commissionPct)) ? `${commissionPct}%` : "—"}
              </Typography>
              <Typography sx={{ fontFamily: fontBody, fontSize: "0.78rem", fontWeight: 700, opacity: 0.82 }}>
                Driver {example ? `${example.driverPct}%` : "—"}
              </Typography>
            </Stack>
            <Box sx={{ display: "flex", height: 8, borderRadius: 99, overflow: "hidden", bgcolor: "rgba(255,255,255,0.16)" }}>
              <Box sx={{ width: `${splitPct}%`, bgcolor: BRAND.gold }} />
              <Box sx={{ flex: 1, bgcolor: "rgba(255,255,255,0.42)" }} />
            </Box>
            <Stack direction="row" justifyContent="space-between" sx={{ mt: 0.7 }}>
              <Typography sx={{ fontFamily: fontBody, fontSize: "0.7rem", fontWeight: 700, color: "#FFB089" }}>
                LODIT
              </Typography>
              <Typography sx={{ fontFamily: fontBody, fontSize: "0.7rem", fontWeight: 700, opacity: 0.8 }}>
                Driver
              </Typography>
            </Stack>
          </Box>

          <TextField
            label="Commission %"
            type="number"
            value={commissionPct}
            onChange={(e) => setCommissionPct(e.target.value)}
            fullWidth
            size="small"
            inputProps={{ min: 0, max: 100, step: 0.1 }}
            helperText="10 means LODIT keeps 10% and the driver receives 90%."
            sx={{
              ...fieldSx,
              mb: 1.5,
              "& .MuiFormHelperText-root": { fontFamily: fontBody, mx: 0.2 },
            }}
          />

          {example ? (
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: 1,
              }}
            >
              <Box sx={{ p: 1.25, borderRadius: "12px", bgcolor: "rgba(241,90,34,0.08)", border: "1px solid rgba(241,90,34,0.16)" }}>
                <Typography sx={{ fontFamily: fontBody, fontSize: "0.68rem", fontWeight: 800, color: BRAND.gold }}>
                  LODIT ON KES 5,000
                </Typography>
                <Typography sx={{ fontFamily: fontBody, fontWeight: 800, color: BRAND.navyDeep, mt: 0.3 }}>
                  {kes(example.lodit)}
                </Typography>
              </Box>
              <Box sx={{ p: 1.25, borderRadius: "12px", bgcolor: "rgba(21,128,61,0.08)", border: "1px solid rgba(21,128,61,0.16)" }}>
                <Typography sx={{ fontFamily: fontBody, fontSize: "0.68rem", fontWeight: 800, color: BRAND.green }}>
                  DRIVER ON KES 5,000
                </Typography>
                <Typography sx={{ fontFamily: fontBody, fontWeight: 800, color: BRAND.navyDeep, mt: 0.3 }}>
                  {kes(example.driver)}
                </Typography>
              </Box>
            </Box>
          ) : null}

          <Box sx={{ mt: "auto", pt: 1.75 }}>
            <Button
              variant="contained"
              disabled={saving || loading}
              onClick={saveCommission}
              fullWidth
              sx={{
                textTransform: "none",
                fontFamily: fontBody,
                fontWeight: 800,
                bgcolor: BRAND.gold,
                color: "#fff",
                borderRadius: "12px",
                py: 1.15,
                boxShadow: "none",
                "&:hover": { bgcolor: "#d94c18", boxShadow: "none" },
              }}
            >
              {saving ? "Saving…" : "Save split"}
            </Button>
          </Box>
        </Box>

        <Box
          component={motion.div}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          sx={{
            p: { xs: 1.75, md: 2 },
            borderRadius: "18px",
            bgcolor: "#fff",
            border: `1px solid ${BRAND.border}`,
            boxShadow: "0 16px 32px -24px rgba(7,20,38,0.5)",
            boxSizing: "border-box",
            minWidth: 0,
            height: "100%",
            display: "flex",
            flexDirection: "column",
            position: "relative",
            overflow: "hidden",
            "&::before": {
              content: '""',
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              height: 3,
              background: `linear-gradient(90deg, ${BRAND.navy}, ${BRAND.gold})`,
            },
          }}
        >
          <Stack
            direction={{ xs: "column", md: "row" }}
            justifyContent="space-between"
            spacing={1.25}
            sx={{ mb: 1.5, width: "100%", flexShrink: 0, pt: 0.4 }}
          >
            <Box sx={{ minWidth: 0 }}>
              <Typography sx={{ fontFamily: fontBody, fontWeight: 800, fontSize: "1.02rem", color: BRAND.navyDeep }}>
                Revenue flow
              </Typography>
              <Typography sx={{ fontFamily: fontBody, fontSize: "0.76rem", color: BRAND.inkMuted }}>
                Collection, hold, and payout for each booking.
              </Typography>
            </Box>
            <Stack
              direction={{ xs: "column", sm: "row" }}
              spacing={1}
              useFlexGap
              sx={{ width: { xs: "100%", md: "auto" }, minWidth: 0 }}
            >
              <TextField
                size="small"
                placeholder="Search booking"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                fullWidth
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchRoundedIcon sx={{ fontSize: 18, color: BRAND.inkSoft }} />
                    </InputAdornment>
                  ),
                }}
                sx={{ ...fieldSx, width: { xs: "100%", sm: 190 }, minWidth: 0 }}
              />
              <TextField
                select
                size="small"
                value={stage}
                onChange={(e) => setStage(e.target.value)}
                fullWidth
                SelectProps={{
                  displayEmpty: true,
                  renderValue: (value) => (value ? STAGE_META[value]?.label || "All stages" : "All stages"),
                }}
                sx={{ ...fieldSx, width: { xs: "100%", sm: 168 }, minWidth: 0 }}
              >
                <MenuItem value="">All stages</MenuItem>
                {Object.entries(STAGE_META).map(([key, meta]) => (
                  <MenuItem key={key} value={key}>
                    {meta.label}
                  </MenuItem>
                ))}
              </TextField>
            </Stack>
          </Stack>

          {loading ? (
            <FlowSkeleton />
          ) : rows.length === 0 ? (
            <Box
              sx={{
                py: 5,
                textAlign: "center",
                borderRadius: "14px",
                border: `1px dashed ${BRAND.line}`,
                color: BRAND.inkMuted,
                fontFamily: fontBody,
                bgcolor: BRAND.canvas,
              }}
            >
              No bookings match this filter yet.
            </Box>
          ) : (
            <Stack spacing={1.1} sx={{ flex: 1, minHeight: 0, maxHeight: { lg: "62vh" }, overflowY: "auto", pr: 0.4 }}>
              {rows.map((row) => {
                const meta = STAGE_META[row.stage] || STAGE_META.held;
                return (
                  <Box
                    key={row.booking_id}
                    sx={{
                      p: 1.35,
                      borderRadius: "14px",
                      border: `1px solid ${BRAND.border}`,
                      bgcolor: "#fff",
                      boxSizing: "border-box",
                      borderLeft: `3px solid ${meta.color}`,
                    }}
                  >
                    <Stack
                      direction={{ xs: "column", sm: "row" }}
                      justifyContent="space-between"
                      spacing={0.75}
                      alignItems={{ sm: "center" }}
                    >
                      <Box sx={{ minWidth: 0 }}>
                        <Stack direction="row" spacing={0.8} alignItems="center" useFlexGap flexWrap="wrap">
                          <Typography sx={{ fontFamily: fontBody, fontWeight: 800, color: BRAND.navyDeep, fontSize: "0.9rem" }}>
                            {row.booking_number}
                          </Typography>
                          <Chip
                            size="small"
                            label={meta.label}
                            sx={{
                              fontFamily: fontBody,
                              fontWeight: 800,
                              bgcolor: meta.bg,
                              color: meta.color,
                              height: 22,
                              fontSize: "0.68rem",
                            }}
                          />
                        </Stack>
                        <Typography sx={{ fontFamily: fontBody, fontSize: "0.74rem", color: BRAND.inkMuted, mt: 0.25 }}>
                          {row.customer?.full_name || "Customer"}
                          {row.driver?.full_name ? ` → ${row.driver.full_name}` : ""}
                          {row.delivery_status ? ` · ${row.delivery_status}` : ""}
                        </Typography>
                      </Box>
                      <Typography sx={{ fontFamily: fontBody, fontWeight: 800, color: BRAND.navyDeep, flexShrink: 0 }}>
                        {kes(row.total_amount)}
                      </Typography>
                    </Stack>

                    <Box
                      sx={{
                        mt: 1,
                        display: "grid",
                        gridTemplateColumns: {
                          xs: "repeat(2, minmax(0, 1fr))",
                          md: "repeat(4, minmax(0, 1fr))",
                        },
                        gap: 0.75,
                        p: 0.9,
                        borderRadius: "10px",
                        bgcolor: BRAND.canvas,
                      }}
                    >
                      {[
                        ["Collected", kes(row.collected_amount)],
                        ["LODIT cut", kes(row.commission_amount)],
                        ["Driver share", kes(row.driver_share_amount)],
                        ["Payout", row.payout?.status || "—"],
                      ].map(([label, value]) => (
                        <Box key={label} sx={{ minWidth: 0 }}>
                          <Typography sx={{ fontFamily: fontBody, fontSize: "0.64rem", fontWeight: 800, color: BRAND.inkSoft, letterSpacing: "0.04em" }}>
                            {label}
                          </Typography>
                          <Typography sx={{ fontFamily: fontBody, fontSize: "0.8rem", fontWeight: 800, color: BRAND.ink }}>
                            {value}
                          </Typography>
                        </Box>
                      ))}
                    </Box>
                  </Box>
                );
              })}
            </Stack>
          )}
        </Box>
      </Box>
    </Box>
  );
}
