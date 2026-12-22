import React, { useCallback, useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import Swal from "sweetalert2";
import {
  Alert,
  Avatar,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogContent,
  IconButton,
  InputAdornment,
  MenuItem,
  Skeleton,
  Stack,
  TextField,
  Typography,
  useMediaQuery,
  useTheme,
} from "@mui/material";
import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import DeleteForeverRoundedIcon from "@mui/icons-material/DeleteForeverRounded";
import DeleteOutlineRoundedIcon from "@mui/icons-material/DeleteOutlineRounded";
import LocalShippingRoundedIcon from "@mui/icons-material/LocalShippingRounded";
import ReplayRoundedIcon from "@mui/icons-material/ReplayRounded";
import PlaceRoundedIcon from "@mui/icons-material/PlaceRounded";
import ReportProblemRoundedIcon from "@mui/icons-material/ReportProblemRounded";
import WarningAmberRoundedIcon from "@mui/icons-material/WarningAmberRounded";
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import SensorsRoundedIcon from "@mui/icons-material/SensorsRounded";
import TripOriginRoundedIcon from "@mui/icons-material/TripOriginRounded";
import { getPortalToken } from "../auth/portalAuth";
import { pageShellSx, profileImageSrc, getInitials } from "../components/Users/usersShared";

const BRAND = {
  navy: "#0B1F3A",
  navyDeep: "#071426",
  gold: "#F15A22",
  green: "#16A34A",
  border: "rgba(11, 31, 58, 0.08)",
  inkMuted: "rgba(11, 31, 58, 0.68)",
  soft: "rgba(11, 31, 58, 0.48)",
  canvas: "#F7F9FC",
};

const FILTERS = [
  { key: "all", label: "All trips" },
  { key: "attention", label: "Needs attention" },
  { key: "active", label: "Active" },
  { key: "completed", label: "Completed" },
];

const BOOKING_STATUS = {
  pending_payment: { label: "Awaiting payment", color: "#b45309", bg: "rgba(180,83,9,0.12)" },
  confirmed: { label: "Confirmed", color: "#1d4ed8", bg: "rgba(29,78,216,0.12)" },
  in_transit: { label: "In transit", color: "#7c3aed", bg: "rgba(124,58,237,0.12)" },
  completed: { label: "Completed", color: "#15803d", bg: "rgba(21,128,61,0.12)" },
  cancelled: { label: "Cancelled", color: "#64748b", bg: "rgba(100,116,139,0.12)" },
};

const DELIVERY_STATUS = {
  assigned: { label: "Assigned", color: "#1d4ed8" },
  picked_up: { label: "Picked up", color: "#7c3aed" },
  in_transit: { label: "In transit", color: "#c2410c" },
  delivered: { label: "Delivered", color: "#15803d" },
  failed: { label: "Failed", color: "#b91c1c" },
};

const DISPUTE_STATUS = {
  open: { label: "Open", color: "#b45309", bg: "rgba(180,83,9,0.12)" },
  under_review: { label: "Under review", color: "#1d4ed8", bg: "rgba(29,78,216,0.12)" },
  resolved: { label: "Resolved", color: "#15803d", bg: "rgba(21,128,61,0.12)" },
  rejected: { label: "Rejected", color: "#b91c1c", bg: "rgba(185,28,28,0.12)" },
  approved: { label: "Approved", color: "#15803d", bg: "rgba(21,128,61,0.12)" },
};

const kes = (v, currency = "KES") =>
  `${currency} ${Number(v || 0).toLocaleString(undefined, { maximumFractionDigits: 0 })}`;

const fmtWhen = (value) => {
  if (!value) return "—";
  try {
    return new Date(value).toLocaleString(undefined, {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "—";
  }
};

async function opsFetch(path, { method = "GET", body } = {}) {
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

function StatusChip({ map, value }) {
  const meta = map[value] || { label: value || "—", color: BRAND.soft, bg: "rgba(11,31,58,0.06)" };
  return (
    <Chip
      size="small"
      label={meta.label}
      sx={{
        height: 24,
        fontWeight: 700,
        fontSize: "0.7rem",
        color: meta.color,
        bgcolor: meta.bg || `${meta.color}14`,
        border: `1px solid ${meta.color}33`,
      }}
    />
  );
}

function DeliveryListSkeleton({ count = 6 }) {
  return (
    <Stack spacing={1}>
      {Array.from({ length: count }).map((_, i) => (
        <Box
          key={i}
          sx={{
            p: 1.35,
            borderRadius: 2.5,
            bgcolor: "#fff",
            border: `1px solid ${BRAND.border}`,
          }}
        >
          <Stack direction="row" justifyContent="space-between" spacing={1}>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Skeleton variant="text" width="42%" height={20} />
              <Skeleton variant="text" width="58%" height={16} sx={{ mt: 0.25 }} />
            </Box>
            <Skeleton variant="rounded" width={72} height={24} sx={{ borderRadius: 999 }} />
          </Stack>
          <Skeleton variant="text" width="88%" height={16} sx={{ mt: 1 }} />
          <Stack direction="row" spacing={0.75} sx={{ mt: 1 }}>
            <Skeleton variant="rounded" width={64} height={22} sx={{ borderRadius: 999 }} />
            <Skeleton variant="rounded" width={54} height={22} sx={{ borderRadius: 999 }} />
          </Stack>
        </Box>
      ))}
    </Stack>
  );
}

function DeliveryDetailSkeleton({ compact }) {
  return (
    <Stack spacing={1.5}>
      <Stack direction="row" alignItems="center" spacing={1}>
        {compact ? <Skeleton variant="circular" width={32} height={32} /> : null}
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Skeleton variant="text" width="46%" height={28} />
          <Skeleton variant="text" width="32%" height={16} />
        </Box>
        <Skeleton variant="rounded" width={88} height={24} sx={{ borderRadius: 999 }} />
      </Stack>
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
          gap: 1.25,
        }}
      >
        {[0, 1].map((i) => (
          <Box
            key={i}
            sx={{
              p: 1.35,
              borderRadius: 2.5,
              bgcolor: BRAND.canvas,
              border: `1px solid ${BRAND.border}`,
            }}
          >
            <Skeleton variant="text" width="28%" height={14} />
            <Stack direction="row" spacing={1.1} alignItems="center" sx={{ mt: 0.75 }}>
              <Skeleton variant="circular" width={36} height={36} />
              <Box sx={{ flex: 1 }}>
                <Skeleton variant="text" width="55%" height={18} />
                <Skeleton variant="text" width="70%" height={14} />
              </Box>
            </Stack>
          </Box>
        ))}
      </Box>
      {[0, 1, 2].map((i) => (
        <Box
          key={i}
          sx={{
            borderRadius: 3,
            bgcolor: "#fff",
            border: `1px solid ${BRAND.border}`,
            overflow: "hidden",
          }}
        >
          <Box sx={{ px: 2, py: 1.25, borderBottom: `1px solid ${BRAND.border}`, bgcolor: "rgba(247,249,252,0.9)" }}>
            <Skeleton variant="text" width="30%" height={18} />
            <Skeleton variant="text" width="48%" height={14} />
          </Box>
          <Box sx={{ p: 2 }}>
            <Skeleton variant="rounded" height={56} sx={{ borderRadius: 2, mb: 1 }} />
            <Skeleton variant="rounded" height={56} sx={{ borderRadius: 2 }} />
          </Box>
        </Box>
      ))}
    </Stack>
  );
}

function DeletionListSkeleton({ count = 4 }) {
  return (
    <Stack spacing={1.5}>
      {Array.from({ length: count }).map((_, i) => (
        <Box
          key={i}
          sx={{
            p: { xs: 1.5, sm: 2 },
            borderRadius: 3,
            bgcolor: "#fff",
            border: `1px solid ${BRAND.border}`,
          }}
        >
          <Stack
            direction={{ xs: "column", sm: "row" }}
            spacing={1.5}
            alignItems={{ xs: "stretch", sm: "center" }}
          >
            <Stack direction="row" spacing={1.25} alignItems="center" sx={{ flex: 1 }}>
              <Skeleton variant="circular" width={44} height={44} />
              <Box sx={{ flex: 1 }}>
                <Skeleton variant="text" width="40%" height={20} />
                <Skeleton variant="text" width="55%" height={16} />
                <Skeleton variant="text" width="48%" height={14} />
              </Box>
            </Stack>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
              <Skeleton variant="rounded" height={36} sx={{ borderRadius: 2, width: { xs: "100%", sm: 96 } }} />
              <Skeleton variant="rounded" height={36} sx={{ borderRadius: 2, width: { xs: "100%", sm: 140 } }} />
            </Stack>
          </Stack>
        </Box>
      ))}
    </Stack>
  );
}

function SectionCard({ title, subtitle, children, action }) {
  return (
    <Box
      sx={{
        borderRadius: { xs: 2.5, sm: 3 },
        bgcolor: "#fff",
        border: `1px solid ${BRAND.border}`,
        overflow: "hidden",
        minWidth: 0,
      }}
    >
      <Stack
        direction="row"
        alignItems="center"
        justifyContent="space-between"
        spacing={1}
        sx={{
          px: { xs: 1.5, sm: 2 },
          py: 1.25,
          borderBottom: `1px solid ${BRAND.border}`,
          bgcolor: "rgba(247,249,252,0.9)",
        }}
      >
        <Box sx={{ minWidth: 0 }}>
          <Typography sx={{ fontWeight: 800, fontSize: "0.92rem", color: BRAND.navyDeep }}>
            {title}
          </Typography>
          {subtitle ? (
            <Typography sx={{ fontSize: "0.75rem", color: BRAND.inkMuted, mt: 0.15 }}>
              {subtitle}
            </Typography>
          ) : null}
        </Box>
        {action || null}
      </Stack>
      <Box sx={{ p: { xs: 1.5, sm: 2 } }}>{children}</Box>
    </Box>
  );
}

function PersonBlock({ title, user, fallback = "Not assigned" }) {
  if (!user) {
    return (
      <Box
        sx={{
          p: 1.35,
          borderRadius: 2.5,
          bgcolor: BRAND.canvas,
          border: `1px solid ${BRAND.border}`,
          minWidth: 0,
        }}
      >
        <Typography sx={{ fontSize: "0.72rem", fontWeight: 700, color: BRAND.soft, textTransform: "uppercase" }}>
          {title}
        </Typography>
        <Typography sx={{ mt: 0.5, color: BRAND.inkMuted, fontSize: "0.85rem" }}>{fallback}</Typography>
      </Box>
    );
  }
  return (
    <Box
      sx={{
        p: 1.35,
        borderRadius: 2.5,
        bgcolor: BRAND.canvas,
        border: `1px solid ${BRAND.border}`,
        minWidth: 0,
      }}
    >
      <Typography sx={{ fontSize: "0.72rem", fontWeight: 700, color: BRAND.soft, textTransform: "uppercase" }}>
        {title}
      </Typography>
      <Stack direction="row" spacing={1.1} alignItems="center" sx={{ mt: 0.75 }}>
        <Avatar
          src={profileImageSrc(user) || undefined}
          sx={{ width: 36, height: 36, bgcolor: BRAND.navyDeep, fontSize: "0.8rem", fontWeight: 800 }}
        >
          {getInitials(user.full_name)}
        </Avatar>
        <Box sx={{ minWidth: 0 }}>
          <Typography sx={{ fontWeight: 750, fontSize: "0.88rem", color: BRAND.navyDeep }} noWrap>
            {user.full_name || "—"}
          </Typography>
          <Typography sx={{ fontSize: "0.75rem", color: BRAND.inkMuted }} noWrap>
            {[user.phone, user.email].filter(Boolean).join(" · ") || "No contact"}
          </Typography>
        </Box>
      </Stack>
    </Box>
  );
}

function DeliveryListItem({ item, selected, onSelect }) {
  const status = BOOKING_STATUS[item.status] || BOOKING_STATUS.confirmed;
  return (
    <Box
      component="button"
      type="button"
      onClick={() => onSelect(item.id)}
      sx={{
        width: "100%",
        textAlign: "left",
        border: `1px solid ${selected ? "rgba(241,90,34,0.35)" : BRAND.border}`,
        bgcolor: selected ? "rgba(241,90,34,0.06)" : "#fff",
        borderRadius: 2.5,
        p: 1.35,
        cursor: "pointer",
        transition: "all 0.18s ease",
        "&:hover": {
          borderColor: "rgba(241,90,34,0.28)",
          bgcolor: selected ? "rgba(241,90,34,0.08)" : "rgba(11,31,58,0.02)",
        },
      }}
    >
      <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={1}>
        <Box sx={{ minWidth: 0 }}>
          <Typography sx={{ fontWeight: 800, fontSize: "0.88rem", color: BRAND.navyDeep }} noWrap>
            {item.booking_number}
          </Typography>
          <Typography sx={{ fontSize: "0.75rem", color: BRAND.inkMuted, mt: 0.2 }} noWrap>
            {item.customer?.full_name || "Customer"} · {fmtWhen(item.created_at)}
          </Typography>
        </Box>
        <StatusChip map={BOOKING_STATUS} value={item.status} />
      </Stack>
      <Typography
        sx={{
          mt: 0.85,
          fontSize: "0.78rem",
          color: BRAND.soft,
          display: "-webkit-box",
          WebkitLineClamp: 2,
          WebkitBoxOrient: "vertical",
          overflow: "hidden",
        }}
      >
        {item.pickup_address || "Pickup"} → {item.delivery_address || "Drop-off"}
      </Typography>
      <Stack direction="row" spacing={0.75} alignItems="center" sx={{ mt: 1, flexWrap: "wrap", gap: 0.5 }}>
        <Typography sx={{ fontSize: "0.75rem", fontWeight: 750, color: BRAND.navyDeep }}>
          {kes(item.total_amount, item.currency)}
        </Typography>
        {item.delivery_status ? (
          <Chip
            size="small"
            label={DELIVERY_STATUS[item.delivery_status]?.label || item.delivery_status}
            sx={{ height: 22, fontSize: "0.68rem", fontWeight: 700 }}
          />
        ) : null}
        {item.has_attention ? (
          <Chip
            size="small"
            icon={<ReportProblemRoundedIcon sx={{ fontSize: "14px !important" }} />}
            label="Problem"
            sx={{
              height: 22,
              fontSize: "0.68rem",
              fontWeight: 750,
              color: "#b45309",
              bgcolor: "rgba(180,83,9,0.12)",
              "& .MuiChip-icon": { color: "#b45309" },
            }}
          />
        ) : null}
        {!item.payment_paid && item.status === "pending_payment" ? (
          <Chip size="small" label="Unpaid" sx={{ height: 22, fontSize: "0.68rem", fontWeight: 700 }} />
        ) : null}
        <Box sx={{ flex: 1 }} />
        <Typography sx={{ fontSize: "0.7rem", color: status.color, fontWeight: 700 }}>
          {item.driver?.full_name ? item.driver.full_name.split(" ")[0] : "No driver"}
        </Typography>
      </Stack>
    </Box>
  );
}

function DeliveryDetail({ detail, loading, onBack, onResolved, compact }) {
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState("");
  const [lightbox, setLightbox] = useState("");

  const booking = detail?.booking;
  const delivery = detail?.delivery;
  const openDispute = detail?.open_dispute;
  const proofs = detail?.proofs || [];
  const disputeEvidence = detail?.dispute_evidence || [];
  const allImages = useMemo(() => {
    const urls = [
      ...proofs.map((p) => p.proof_url).filter(Boolean),
      ...disputeEvidence.map((e) => e.url).filter(Boolean),
    ];
    return [...new Set(urls)];
  }, [proofs, disputeEvidence]);

  useEffect(() => {
    setNotes(openDispute?.resolution_notes || "");
  }, [openDispute?.id, openDispute?.resolution_notes]);

  const patchDispute = async (status) => {
    if (!openDispute?.id) return;
    if (
      (status === "resolved" || status === "rejected" || status === "approved") &&
      !String(notes).trim()
    ) {
      Swal.fire({
        icon: "warning",
        title: "Add a message for the customer",
        text: "This message is saved on the report and emailed to the customer.",
        confirmButtonColor: BRAND.navyDeep,
      });
      return;
    }
    setBusy(status);
    try {
      const token = getPortalToken();
      const res = await fetch(`/api/disputes/${openDispute.id}`, {
        method: "PATCH",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          status,
          resolution_notes: String(notes).trim(),
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || json.success === false) {
        throw new Error(json.message || "Could not update report");
      }
      Swal.fire({
        icon: "success",
        title: "Updated",
        text: `Report marked as ${status.replace(/_/g, " ")}.`,
        confirmButtonColor: BRAND.navyDeep,
        timer: 1600,
        showConfirmButton: false,
      });
      onResolved?.();
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Update failed",
        text: err.message,
        confirmButtonColor: BRAND.navyDeep,
      });
    } finally {
      setBusy("");
    }
  };

  if (loading) {
    return <DeliveryDetailSkeleton compact={compact} />;
  }

  if (!booking) {
    return (
      <Box sx={{ p: 3, textAlign: "center" }}>
        <LocalShippingRoundedIcon sx={{ fontSize: 40, color: BRAND.soft, mb: 1 }} />
        <Typography sx={{ fontWeight: 750, color: BRAND.navyDeep }}>Select a delivery</Typography>
        <Typography sx={{ color: BRAND.inkMuted, fontSize: "0.85rem", mt: 0.5 }}>
          Browse all trips, or open one that needs attention.
        </Typography>
      </Box>
    );
  }

  const tr = booking.quote?.transport_request;

  return (
    <Stack spacing={1.5} sx={{ minWidth: 0 }}>
      <Stack direction="row" alignItems="center" spacing={1}>
        {compact ? (
          <IconButton onClick={onBack} size="small" sx={{ color: BRAND.navyDeep }}>
            <ArrowBackRoundedIcon />
          </IconButton>
        ) : null}
        <Box sx={{ minWidth: 0, flex: 1 }}>
          <Typography
            sx={{
              fontFamily: '"Fraunces", Georgia, serif',
              fontWeight: 800,
              fontSize: { xs: "1.15rem", sm: "1.3rem" },
              color: BRAND.navyDeep,
              letterSpacing: "-0.02em",
            }}
            noWrap
          >
            {booking.booking_number}
          </Typography>
          <Typography sx={{ fontSize: "0.78rem", color: BRAND.inkMuted }}>
            Booked {fmtWhen(booking.created_at)}
          </Typography>
        </Box>
        <StatusChip map={BOOKING_STATUS} value={booking.status} />
      </Stack>

      {openDispute ? (
        <Box
          sx={{
            p: { xs: 1.5, sm: 1.75 },
            borderRadius: 3,
            border: "1px solid rgba(180,83,9,0.28)",
            bgcolor: "rgba(180,83,9,0.06)",
          }}
        >
          <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }}>
            <ReportProblemRoundedIcon sx={{ color: "#b45309", fontSize: 20 }} />
            <Typography sx={{ fontWeight: 800, color: BRAND.navyDeep, flex: 1 }}>
              Customer problem
            </Typography>
            <StatusChip map={DISPUTE_STATUS} value={openDispute.status} />
          </Stack>
          <Typography sx={{ fontSize: "0.88rem", color: BRAND.navyDeep, lineHeight: 1.5, whiteSpace: "pre-wrap" }}>
            {openDispute.description}
          </Typography>
          <Typography sx={{ fontSize: "0.72rem", color: BRAND.inkMuted, mt: 0.75 }}>
            Reported {fmtWhen(openDispute.created_at)}
          </Typography>
          <TextField
            label="Message for the customer"
            helperText="Saved on the report and emailed from support@"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            fullWidth
            multiline
            minRows={2}
            size="small"
            sx={{ mt: 1.5, bgcolor: "#fff", borderRadius: 2 }}
          />
          <Stack
            direction={{ xs: "column", sm: "row" }}
            spacing={1}
            sx={{ mt: 1.25 }}
          >
            <Button
              variant="outlined"
              disabled={Boolean(busy)}
              onClick={() => patchDispute("under_review")}
              sx={{ textTransform: "none", fontWeight: 750, borderRadius: 2 }}
            >
              {busy === "under_review" ? "Saving…" : "Mark under review"}
            </Button>
            <Button
              variant="contained"
              disabled={Boolean(busy)}
              onClick={() => patchDispute("resolved")}
              sx={{
                textTransform: "none",
                fontWeight: 750,
                borderRadius: 2,
                bgcolor: BRAND.green,
                "&:hover": { bgcolor: "#15803d" },
              }}
            >
              {busy === "resolved" ? "Saving…" : "Resolve"}
            </Button>
            <Button
              color="error"
              variant="outlined"
              disabled={Boolean(busy)}
              onClick={() => patchDispute("rejected")}
              sx={{ textTransform: "none", fontWeight: 750, borderRadius: 2 }}
            >
              {busy === "rejected" ? "Saving…" : "Reject"}
            </Button>
          </Stack>
        </Box>
      ) : null}

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
          gap: 1.25,
        }}
      >
        <PersonBlock title="Customer" user={booking.customer} />
        <PersonBlock title="Driver" user={delivery?.driver} />
      </Box>

      <SectionCard title="Route" subtitle="Pickup and drop-off">
        <Stack spacing={1.1}>
          <Stack direction="row" spacing={1} alignItems="flex-start">
            <TripOriginRoundedIcon sx={{ fontSize: 18, color: BRAND.gold, mt: 0.2 }} />
            <Box sx={{ minWidth: 0 }}>
              <Typography sx={{ fontSize: "0.72rem", fontWeight: 700, color: BRAND.soft }}>Pickup</Typography>
              <Typography sx={{ fontSize: "0.86rem", color: BRAND.navyDeep, fontWeight: 650 }}>
                {tr?.pickup_address_text || "—"}
              </Typography>
              {tr?.pickup_landmark ? (
                <Typography sx={{ fontSize: "0.75rem", color: BRAND.inkMuted }}>
                  Landmark: {tr.pickup_landmark}
                </Typography>
              ) : null}
            </Box>
          </Stack>
          <Stack direction="row" spacing={1} alignItems="flex-start">
            <PlaceRoundedIcon sx={{ fontSize: 18, color: BRAND.navy, mt: 0.2 }} />
            <Box sx={{ minWidth: 0 }}>
              <Typography sx={{ fontSize: "0.72rem", fontWeight: 700, color: BRAND.soft }}>Drop-off</Typography>
              <Typography sx={{ fontSize: "0.86rem", color: BRAND.navyDeep, fontWeight: 650 }}>
                {tr?.delivery_address_text || "—"}
              </Typography>
              {tr?.delivery_landmark ? (
                <Typography sx={{ fontSize: "0.75rem", color: BRAND.inkMuted }}>
                  Landmark: {tr.delivery_landmark}
                </Typography>
              ) : null}
            </Box>
          </Stack>
        </Stack>
      </SectionCard>

      <SectionCard title="Money & stage" subtitle="Payment, payout, delivery status">
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "1fr 1fr", md: "repeat(4, 1fr)" },
            gap: 1,
          }}
        >
          {[
            { label: "Total", value: kes(booking.total_amount, booking.currency) },
            {
              label: "Commission",
              value: kes(booking.quote?.commission_amount, booking.currency),
            },
            {
              label: "Payment",
              value: (booking.payments || []).some((p) => p.status === "paid") ? "Paid" : "Unpaid",
            },
            {
              label: "Delivery",
              value: DELIVERY_STATUS[delivery?.status]?.label || "Not started",
            },
          ].map((cell) => (
            <Box
              key={cell.label}
              sx={{
                p: 1.15,
                borderRadius: 2,
                bgcolor: BRAND.canvas,
                border: `1px solid ${BRAND.border}`,
                minWidth: 0,
              }}
            >
              <Typography sx={{ fontSize: "0.68rem", fontWeight: 700, color: BRAND.soft, textTransform: "uppercase" }}>
                {cell.label}
              </Typography>
              <Typography sx={{ fontWeight: 800, fontSize: "0.92rem", color: BRAND.navyDeep, mt: 0.35 }} noWrap>
                {cell.value}
              </Typography>
            </Box>
          ))}
        </Box>
        {delivery?.vehicle ? (
          <Typography sx={{ mt: 1.25, fontSize: "0.8rem", color: BRAND.inkMuted }}>
            Vehicle · {delivery.vehicle.registration_number}
            {delivery.vehicle.make ? ` · ${delivery.vehicle.make} ${delivery.vehicle.model || ""}` : ""}
          </Typography>
        ) : null}
      </SectionCard>

      <SectionCard
        title="Evidence"
        subtitle={allImages.length ? `${allImages.length} image${allImages.length === 1 ? "" : "s"}` : "No photos yet"}
      >
        {allImages.length ? (
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: {
                xs: "repeat(2, minmax(0, 1fr))",
                sm: "repeat(3, minmax(0, 1fr))",
                md: "repeat(4, minmax(0, 1fr))",
              },
              gap: 1,
            }}
          >
            {allImages.map((url) => (
              <Box
                key={url}
                component="button"
                type="button"
                onClick={() => setLightbox(url)}
                sx={{
                  border: `1px solid ${BRAND.border}`,
                  borderRadius: 2,
                  overflow: "hidden",
                  p: 0,
                  cursor: "pointer",
                  aspectRatio: "1 / 1",
                  bgcolor: BRAND.canvas,
                }}
              >
                <Box
                  component="img"
                  src={url}
                  alt="Delivery evidence"
                  sx={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
                />
              </Box>
            ))}
          </Box>
        ) : (
          <Typography sx={{ fontSize: "0.85rem", color: BRAND.inkMuted }}>
            Proof photos appear here after delivery is completed.
          </Typography>
        )}
        {proofs.some((p) => p.recipient_name) ? (
          <Typography sx={{ mt: 1, fontSize: "0.8rem", color: BRAND.inkMuted }}>
            Receiver: {proofs.find((p) => p.recipient_name)?.recipient_name}
          </Typography>
        ) : null}
      </SectionCard>

      <SectionCard title="Timeline" subtitle="What happened on this trip">
        <Stack spacing={1.1}>
          {(detail.timeline || []).length ? (
            (detail.timeline || []).map((ev, idx) => (
              <Stack key={`${ev.type}-${idx}`} direction="row" spacing={1.25} alignItems="flex-start">
                <Box
                  sx={{
                    width: 10,
                    height: 10,
                    borderRadius: "50%",
                    bgcolor: BRAND.gold,
                    mt: 0.55,
                    flexShrink: 0,
                    boxShadow: "0 0 0 3px rgba(241,90,34,0.15)",
                  }}
                />
                <Box sx={{ minWidth: 0 }}>
                  <Typography sx={{ fontWeight: 750, fontSize: "0.84rem", color: BRAND.navyDeep }}>
                    {ev.label}
                  </Typography>
                  <Typography sx={{ fontSize: "0.74rem", color: BRAND.inkMuted }}>
                    {fmtWhen(ev.at)}
                    {ev.detail ? ` · ${ev.detail}` : ""}
                  </Typography>
                </Box>
              </Stack>
            ))
          ) : (
            <Typography sx={{ fontSize: "0.85rem", color: BRAND.inkMuted }}>No timeline events yet.</Typography>
          )}
        </Stack>
      </SectionCard>

      {(booking.disputes || []).filter((d) => d.id !== openDispute?.id).length ? (
        <SectionCard title="Earlier reports">
          <Stack spacing={1}>
            {(booking.disputes || [])
              .filter((d) => d.id !== openDispute?.id)
              .map((d) => (
                <Box
                  key={d.id}
                  sx={{
                    p: 1.25,
                    borderRadius: 2,
                    bgcolor: BRAND.canvas,
                    border: `1px solid ${BRAND.border}`,
                  }}
                >
                  <Stack direction="row" justifyContent="space-between" spacing={1}>
                    <Typography sx={{ fontSize: "0.84rem", color: BRAND.navyDeep, fontWeight: 650 }}>
                      {d.description}
                    </Typography>
                    <StatusChip map={DISPUTE_STATUS} value={d.status} />
                  </Stack>
                  <Typography sx={{ fontSize: "0.72rem", color: BRAND.inkMuted, mt: 0.5 }}>
                    {fmtWhen(d.created_at)}
                  </Typography>
                </Box>
              ))}
          </Stack>
        </SectionCard>
      ) : null}

      <Dialog open={Boolean(lightbox)} onClose={() => setLightbox("")} maxWidth="md" fullWidth>
        <DialogContent sx={{ p: 1, bgcolor: "#000", position: "relative" }}>
          <IconButton
            onClick={() => setLightbox("")}
            sx={{ position: "absolute", top: 8, right: 8, color: "#fff", zIndex: 1 }}
          >
            <CloseRoundedIcon />
          </IconButton>
          {lightbox ? (
            <Box
              component="img"
              src={lightbox}
              alt="Evidence"
              sx={{ width: "100%", maxHeight: "80vh", objectFit: "contain", display: "block" }}
            />
          ) : null}
        </DialogContent>
      </Dialog>
    </Stack>
  );
}

const DIALOG_EASE = [0.22, 1, 0.36, 1];

function DeletionActionDialog({
  open,
  user,
  action,
  notes,
  onNotes,
  busy,
  error,
  phase,
  onClose,
  onConfirm,
}) {
  const reduceMotion = useReducedMotion();
  const actionRef = React.useRef(action);
  if (action) actionRef.current = action;
  const complete = (action || actionRef.current) === "complete";
  const success = phase === "success";
  const accent = complete ? "#b91c1c" : BRAND.navyDeep;
  const wash = complete ? "rgba(185,28,28,0.1)" : "rgba(11,31,58,0.08)";
  const headerBg = complete
    ? "linear-gradient(160deg, #7f1d1d 0%, #b91c1c 58%, #9a3412 100%)"
    : "linear-gradient(160deg, #071426 0%, #0B1F3A 62%, #16325A 100%)";
  const points = complete
    ? ["Sign-in is disabled", "The account is closed", "Tax and invoice records stay on file"]
    : ["The deletion request is cleared", "The account stays active", "The person is notified"];

  return (
    <Dialog
      open={open}
      onClose={busy || success ? undefined : onClose}
      maxWidth="xs"
      fullWidth
      slotProps={{
        backdrop: {
          sx: {
            bgcolor: "rgba(6, 20, 40, 0.58)",
            backdropFilter: "blur(12px)",
            WebkitBackdropFilter: "blur(12px)",
          },
        },
        paper: {
          sx: {
            m: 2,
            borderRadius: "24px",
            overflow: "hidden",
            bgcolor: "#fff",
            backgroundImage: "none",
            border: "1px solid rgba(255,255,255,0.72)",
            boxShadow: complete
              ? "0 30px 70px -24px rgba(127, 29, 29, 0.55)"
              : "0 30px 70px -24px rgba(6, 20, 40, 0.55)",
            maxHeight: "calc(100% - 24px)",
            overflow: "hidden",
          },
        },
      }}
    >
      <DialogContent sx={{ p: 0, overflow: "hidden" }}>
        <Box
          component={motion.div}
          initial={reduceMotion ? false : { opacity: 0, y: 22, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: reduceMotion ? 0 : 0.38, ease: DIALOG_EASE }}
        >
          <Box
            sx={{
              position: "relative",
              px: 2.5,
              pt: 2.15,
              pb: 1.9,
              background: headerBg,
              color: "#fff",
              overflow: "hidden",
            }}
          >
            <Box
              component={motion.div}
              aria-hidden
              animate={
                reduceMotion
                  ? undefined
                  : { x: [0, 18, 0], y: [0, -10, 0], opacity: [0.28, 0.5, 0.28] }
              }
              transition={{ duration: 6.5, repeat: Infinity, ease: "easeInOut" }}
              sx={{
                position: "absolute",
                width: 120,
                height: 120,
                borderRadius: "50%",
                right: -28,
                top: -42,
                bgcolor: complete ? "rgba(255,255,255,0.12)" : "rgba(241,90,34,0.28)",
                filter: "blur(2px)",
              }}
            />
            <Stack alignItems="center" spacing={1.15} sx={{ position: "relative", textAlign: "center" }}>
              <Box sx={{ position: "relative", width: 64, height: 64 }}>
                {!reduceMotion && !success ? (
                  <Box
                    component={motion.div}
                    animate={{ scale: [1, 1.28, 1], opacity: [0.45, 0, 0.45] }}
                    transition={{ duration: 1.8, repeat: Infinity, ease: "easeOut" }}
                    sx={{
                      position: "absolute",
                      inset: 0,
                      borderRadius: "50%",
                      border: `2px solid ${complete ? "rgba(254,202,202,0.85)" : "rgba(241,90,34,0.8)"}`,
                    }}
                  />
                ) : null}
                <Box
                  component={motion.div}
                  initial={reduceMotion ? false : { scale: 0.7, rotate: complete ? -8 : 8 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ type: "spring", stiffness: 260, damping: 16 }}
                  sx={{
                    width: 64,
                    height: 64,
                    borderRadius: "50%",
                    display: "grid",
                    placeItems: "center",
                    bgcolor: "rgba(255,255,255,0.14)",
                    border: "1px solid rgba(255,255,255,0.28)",
                    boxShadow: "0 10px 24px rgba(0,0,0,0.18)",
                  }}
                >
                  <AnimatePresence mode="wait" initial={false}>
                    <Box
                      key={success ? "ok" : action}
                      component={motion.div}
                      initial={reduceMotion ? false : { opacity: 0, scale: 0.6 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={reduceMotion ? undefined : { opacity: 0, scale: 0.6 }}
                      transition={{ duration: 0.22 }}
                      sx={{ display: "grid", placeItems: "center" }}
                    >
                      {success ? (
                        <CheckCircleRoundedIcon sx={{ fontSize: 32, color: "#fff" }} />
                      ) : complete ? (
                        <DeleteForeverRoundedIcon sx={{ fontSize: 30, color: "#fff" }} />
                      ) : (
                        <ReplayRoundedIcon sx={{ fontSize: 30, color: "#fff" }} />
                      )}
                    </Box>
                  </AnimatePresence>
                </Box>
              </Box>
              <Typography sx={{ fontWeight: 800, fontSize: "1.22rem", letterSpacing: "-0.03em" }}>
                {success
                  ? complete
                    ? "Account closed"
                    : "Request declined"
                  : complete
                    ? "Complete this deletion?"
                    : "Decline this request?"}
              </Typography>
              <Typography sx={{ fontSize: "0.84rem", color: "rgba(255,255,255,0.82)", maxWidth: 320, lineHeight: 1.45 }}>
                {success
                  ? complete
                    ? `${user?.full_name || "This account"} can no longer sign in.`
                    : `${user?.full_name || "This person"} keeps access to the account.`
                  : complete
                    ? "This closes the account. Tax and invoice records stay on file as required."
                    : "The account stays open, and the person is told the request was not completed."}
              </Typography>
            </Stack>
          </Box>

          <Box sx={{ px: 2.25, pt: 1.6, pb: 1.8 }}>
            <AnimatePresence mode="wait" initial={false}>
              {success ? (
                <Box
                  key="success"
                  component={motion.div}
                  initial={reduceMotion ? false : { opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  sx={{ py: 1.25, textAlign: "center" }}
                >
                  <Typography sx={{ fontWeight: 750, color: BRAND.navyDeep }}>
                    {complete ? "Deletion completed" : "The queue is updated"}
                  </Typography>
                  <Typography sx={{ mt: 0.5, fontSize: "0.82rem", color: BRAND.inkMuted }}>
                    {complete
                      ? "The request has left the deletion queue."
                      : "The person can keep using LODIT as usual."}
                  </Typography>
                </Box>
              ) : (
                <Box
                  key="confirm"
                  component={motion.div}
                  initial={reduceMotion ? false : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                >
                  <Stack
                    direction="row"
                    spacing={1.2}
                    alignItems="center"
                    sx={{
                      p: 1.15,
                      borderRadius: "16px",
                      bgcolor: BRAND.canvas,
                      border: `1px solid ${BRAND.border}`,
                    }}
                  >
                    <Avatar
                      src={profileImageSrc(user) || undefined}
                      sx={{ width: 44, height: 44, bgcolor: BRAND.navyDeep, fontWeight: 800 }}
                    >
                      {getInitials(user?.full_name)}
                    </Avatar>
                    <Box sx={{ minWidth: 0 }}>
                      <Typography sx={{ fontWeight: 800, color: BRAND.navyDeep }} noWrap>
                        {user?.full_name || "User"}
                      </Typography>
                      <Typography sx={{ fontSize: "0.76rem", color: BRAND.inkMuted }} noWrap>
                        {user?.role || "user"} · {user?.email || user?.phone || "—"}
                      </Typography>
                    </Box>
                  </Stack>

                  <Stack spacing={0.7} sx={{ mt: 1.4 }}>
                    {points.map((point, index) => (
                      <Stack
                        key={point}
                        component={motion.div}
                        initial={reduceMotion ? false : { opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: reduceMotion ? 0 : 0.08 + index * 0.07, duration: 0.28 }}
                        direction="row"
                        spacing={1}
                        alignItems="center"
                      >
                        <Box
                          sx={{
                            width: 22,
                            height: 22,
                            borderRadius: "50%",
                            display: "grid",
                            placeItems: "center",
                            bgcolor: wash,
                            color: accent,
                            flexShrink: 0,
                          }}
                        >
                          {complete ? (
                            <WarningAmberRoundedIcon sx={{ fontSize: 14 }} />
                          ) : (
                            <CheckCircleRoundedIcon sx={{ fontSize: 14 }} />
                          )}
                        </Box>
                        <Typography sx={{ fontSize: "0.8rem", color: BRAND.navyDeep, fontWeight: 650 }}>
                          {point}
                        </Typography>
                      </Stack>
                    ))}
                  </Stack>

                  <TextField
                    fullWidth
                    multiline
                    minRows={2}
                    maxRows={3}
                    value={notes}
                    onChange={(e) => onNotes(e.target.value)}
                    disabled={busy}
                    placeholder="Optional note for this person"
                    sx={{
                      mt: 1.5,
                      "& .MuiOutlinedInput-root": {
                        borderRadius: "14px",
                        bgcolor: "#fff",
                        fontSize: "0.86rem",
                      },
                    }}
                  />

                  {error ? (
                    <Alert severity="error" sx={{ mt: 1.25, borderRadius: "12px" }}>
                      {error}
                    </Alert>
                  ) : null}

                  <Stack direction={{ xs: "column-reverse", sm: "row" }} spacing={1} sx={{ mt: 1.75 }}>
                    <Button
                      fullWidth
                      variant="outlined"
                      disabled={busy}
                      onClick={onClose}
                      sx={{
                        textTransform: "none",
                        fontWeight: 750,
                        borderRadius: "12px",
                        py: 1,
                        color: BRAND.navyDeep,
                        borderColor: "rgba(11,31,58,0.18)",
                      }}
                    >
                      Cancel
                    </Button>
                    <Button
                      fullWidth
                      variant="contained"
                      disabled={busy}
                      onClick={onConfirm}
                      startIcon={
                        busy ? <CircularProgress size={16} color="inherit" /> : complete ? (
                          <DeleteForeverRoundedIcon />
                        ) : (
                          <ReplayRoundedIcon />
                        )
                      }
                      sx={{
                        textTransform: "none",
                        fontWeight: 800,
                        borderRadius: "12px",
                        py: 1,
                        bgcolor: accent,
                        boxShadow: "none",
                        "&:hover": { bgcolor: complete ? "#991b1b" : BRAND.navy, boxShadow: "none" },
                      }}
                    >
                      {busy ? "Working…" : complete ? "Complete deletion" : "Decline request"}
                    </Button>
                  </Stack>
                </Box>
              )}
            </AnimatePresence>
          </Box>
        </Box>
      </DialogContent>
    </Dialog>
  );
}

function DeletionQueue({ onCounts }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState("");
  const [dialog, setDialog] = useState(null);
  const [notes, setNotes] = useState("");
  const [dialogError, setDialogError] = useState("");
  const [dialogPhase, setDialogPhase] = useState("confirm");
  const onCountsRef = React.useRef(onCounts);

  useEffect(() => {
    onCountsRef.current = onCounts;
  }, [onCounts]);

  const load = useCallback(async ({ soft = false } = {}) => {
    if (!soft) setLoading(true);
    setError("");
    try {
      const data = await opsFetch("/ops/deletion-requests?no_cache=true");
      const nextItems = data.items || [];
      setItems(nextItems);
      onCountsRef.current?.({ deletion_requests: nextItems.length });
    } catch (err) {
      setError(err.message);
    } finally {
      if (!soft) setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const closeDialog = () => {
    if (busyId || dialogPhase === "success") return;
    setDialog(null);
    setNotes("");
    setDialogError("");
    setDialogPhase("confirm");
  };

  const openAct = (user, action) => {
    setDialog({ user, action });
    setNotes("");
    setDialogError("");
    setDialogPhase("confirm");
  };

  const confirmAct = async () => {
    if (!dialog?.user?.id || !dialog.action) return;
    const { user, action } = dialog;
    setBusyId(user.id);
    setDialogError("");
    try {
      await opsFetch(`/ops/deletion-requests/${user.id}`, {
        method: "PATCH",
        body: { action, notes: notes.trim() },
      });
      setDialogPhase("success");
      await load({ soft: true });
      window.setTimeout(() => {
        setDialog(null);
        setNotes("");
        setDialogError("");
        setDialogPhase("confirm");
        setBusyId("");
      }, 1500);
    } catch (err) {
      setDialogError(err.message);
      setBusyId("");
    }
  };

  if (loading) {
    return <DeletionListSkeleton />;
  }

  return (
    <Stack spacing={1.5}>
      <DeletionActionDialog
        open={Boolean(dialog)}
        user={dialog?.user}
        action={dialog?.action}
        notes={notes}
        onNotes={setNotes}
        busy={Boolean(busyId)}
        error={dialogError}
        phase={dialogPhase}
        onClose={closeDialog}
        onConfirm={confirmAct}
      />
      {error ? (
        <Alert severity="error" sx={{ borderRadius: 2 }}>
          {error}
        </Alert>
      ) : null}
      {!items.length ? (
        <Box
          sx={{
            p: 3,
            borderRadius: 3,
            bgcolor: "#fff",
            border: `1px solid ${BRAND.border}`,
            textAlign: "center",
          }}
        >
          <DeleteOutlineRoundedIcon sx={{ fontSize: 36, color: BRAND.soft, mb: 1 }} />
          <Typography sx={{ fontWeight: 750, color: BRAND.navyDeep }}>No deletion requests</Typography>
          <Typography sx={{ color: BRAND.inkMuted, fontSize: "0.85rem", mt: 0.5 }}>
            When customers or drivers request deletion from Settings, they appear here.
          </Typography>
        </Box>
      ) : (
        items.map((user) => (
          <Box
            key={user.id}
            sx={{
              p: { xs: 1.5, sm: 2 },
              borderRadius: 3,
              bgcolor: "#fff",
              border: `1px solid ${BRAND.border}`,
            }}
          >
            <Stack
              direction={{ xs: "column", sm: "row" }}
              spacing={1.5}
              alignItems={{ xs: "stretch", sm: "center" }}
            >
              <Stack direction="row" spacing={1.25} alignItems="center" sx={{ flex: 1, minWidth: 0 }}>
                <Avatar
                  src={profileImageSrc(user) || undefined}
                  sx={{ width: 44, height: 44, bgcolor: BRAND.navyDeep, fontWeight: 800 }}
                >
                  {getInitials(user.full_name)}
                </Avatar>
                <Box sx={{ minWidth: 0 }}>
                  <Typography sx={{ fontWeight: 800, color: BRAND.navyDeep }} noWrap>
                    {user.full_name || "User"}
                  </Typography>
                  <Typography sx={{ fontSize: "0.78rem", color: BRAND.inkMuted }} noWrap>
                    {user.role} · {user.email || user.phone || "—"}
                  </Typography>
                  <Typography sx={{ fontSize: "0.72rem", color: BRAND.soft, mt: 0.25 }}>
                    Requested {fmtWhen(user.deletion_requested_at)} · {user.booking_count} bookings
                    {user.open_dispute_count
                      ? ` · ${user.open_dispute_count} open problem${user.open_dispute_count === 1 ? "" : "s"}`
                      : ""}
                  </Typography>
                </Box>
              </Stack>
              <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
                <Button
                  variant="outlined"
                  disabled={busyId === user.id}
                  onClick={() => openAct(user, "decline")}
                  sx={{ textTransform: "none", fontWeight: 750, borderRadius: 2 }}
                >
                  Decline
                </Button>
                <Button
                  color="error"
                  variant="contained"
                  disabled={busyId === user.id || user.open_dispute_count > 0}
                  onClick={() => openAct(user, "complete")}
                  sx={{ textTransform: "none", fontWeight: 750, borderRadius: 2 }}
                >
                  {busyId === user.id ? "Working…" : "Complete deletion"}
                </Button>
              </Stack>
            </Stack>
            {user.open_dispute_count > 0 ? (
              <Alert severity="warning" sx={{ mt: 1.25, borderRadius: 2 }}>
                Resolve open delivery problems before completing deletion.
              </Alert>
            ) : null}
          </Box>
        ))
      )}
    </Stack>
  );
}

export default function Operations() {
  const theme = useTheme();
  const isMdUp = useMediaQuery(theme.breakpoints.up("md"));
  const [tab, setTab] = useState("deliveries");
  const [filter, setFilter] = useState("all");
  const [q, setQ] = useState("");
  const [search, setSearch] = useState("");
  const [items, setItems] = useState([]);
  const [counts, setCounts] = useState({ attention: 0, active: 0, deletion_requests: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedId, setSelectedId] = useState(null);
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [liveAt, setLiveAt] = useState(null);

  useEffect(() => {
    const t = setTimeout(() => setSearch(q.trim()), 280);
    return () => clearTimeout(t);
  }, [q]);

  const loadList = useCallback(async ({ soft = false } = {}) => {
    if (!soft) setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({
        filter,
        limit: "40",
        no_cache: "true",
      });
      if (search) params.set("q", search);
      const data = await opsFetch(`/ops/deliveries?${params.toString()}`);
      setItems(data.items || []);
      setCounts((prev) => ({ ...prev, ...(data.counts || {}) }));
      setLiveAt(new Date());
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [filter, search]);

  const loadDetail = useCallback(async (id, { soft = false } = {}) => {
    if (!id) {
      setDetail(null);
      return;
    }
    if (!soft) {
      setDetail(null);
      setDetailLoading(true);
    }
    try {
      const data = await opsFetch(`/ops/deliveries/${id}?no_cache=true`);
      setDetail(data);
    } catch (err) {
      if (!soft) setDetail(null);
      Swal.fire({
        icon: "error",
        title: "Could not load delivery",
        text: err.message,
        confirmButtonColor: BRAND.navyDeep,
      });
    } finally {
      setDetailLoading(false);
    }
  }, []);

  useEffect(() => {
    if (tab !== "deliveries") return undefined;
    loadList({ soft: false });
    const timer = setInterval(() => loadList({ soft: true }), 20000);
    return () => clearInterval(timer);
  }, [tab, loadList]);

  useEffect(() => {
    if (tab !== "deliveries") return;
    if (!selectedId) {
      setDetail(null);
      setDetailLoading(false);
      return;
    }
    loadDetail(selectedId, { soft: false });
  }, [selectedId, tab, loadDetail]);

  const selectDelivery = (id) => {
    setSelectedId(id);
  };

  const showListPane = isMdUp || !selectedId;
  const showDetailPane = isMdUp || Boolean(selectedId);

  return (
    <Box
      sx={{
        ...pageShellSx,
        display: "flex",
        flexDirection: "column",
        height: "100%",
        minHeight: 0,
        p: 0,
        bgcolor: BRAND.canvas,
      }}
    >
      <Box
        sx={{
          flexShrink: 0,
          px: { xs: 1.5, sm: 2, md: 2.5 },
          pt: { xs: 1.5, sm: 2 },
          pb: 1.25,
          background: `linear-gradient(135deg, ${BRAND.navyDeep} 0%, ${BRAND.navy} 55%, #16355F 100%)`,
          color: "#fff",
        }}
      >
        <Stack
          direction={{ xs: "column", sm: "row" }}
          spacing={1.25}
          alignItems={{ xs: "stretch", sm: "center" }}
          justifyContent="space-between"
        >
          <Box sx={{ minWidth: 0 }}>
            <Typography
              sx={{
                fontFamily: '"Fraunces", Georgia, serif',
                fontWeight: 800,
                fontSize: { xs: "1.25rem", sm: "1.45rem" },
                letterSpacing: "-0.02em",
              }}
            >
              Operations
            </Typography>
            <Typography sx={{ fontSize: "0.84rem", color: "rgba(255,255,255,0.75)", mt: 0.25 }}>
              Monitor every delivery and resolve problems with full trip context.
            </Typography>
          </Box>
          <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
            <Chip
              size="small"
              icon={<SensorsRoundedIcon sx={{ fontSize: "15px !important" }} />}
              label={
                liveAt
                  ? `Live · ${liveAt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}`
                  : "Live"
              }
              sx={{
                bgcolor: "rgba(255,255,255,0.12)",
                color: "#fff",
                fontWeight: 700,
                border: "1px solid rgba(255,255,255,0.2)",
                "& .MuiChip-icon": { color: "#fff" },
              }}
            />
            {counts.attention ? (
              <Chip
                size="small"
                icon={<ReportProblemRoundedIcon sx={{ fontSize: "15px !important" }} />}
                label={`${counts.attention} need attention`}
                onClick={() => {
                  setTab("deliveries");
                  setFilter("attention");
                }}
                sx={{
                  bgcolor: "rgba(241,90,34,0.2)",
                  color: "#fff",
                  fontWeight: 750,
                  border: "1px solid rgba(241,90,34,0.35)",
                  "& .MuiChip-icon": { color: "#fff" },
                }}
              />
            ) : null}
          </Stack>
        </Stack>

        <Stack direction="row" spacing={1} sx={{ mt: 1.75 }}>
          {[
            { key: "deliveries", label: "Deliveries", icon: <LocalShippingRoundedIcon sx={{ fontSize: 18 }} /> },
            {
              key: "deletions",
              label: "Deletion requests",
              icon: <DeleteOutlineRoundedIcon sx={{ fontSize: 18 }} />,
              badge: counts.deletion_requests,
            },
          ].map((t) => {
            const active = tab === t.key;
            return (
              <Button
                key={t.key}
                startIcon={t.icon}
                onClick={() => {
                  setTab(t.key);
                  if (t.key !== "deliveries") setSelectedId(null);
                }}
                sx={{
                  textTransform: "none",
                  fontWeight: 750,
                  borderRadius: 999,
                  px: 1.75,
                  py: 0.7,
                  color: active ? BRAND.navyDeep : "rgba(255,255,255,0.88)",
                  bgcolor: active ? "#fff" : "rgba(255,255,255,0.1)",
                  border: active ? "none" : "1px solid rgba(255,255,255,0.18)",
                  "&:hover": {
                    bgcolor: active ? "#fff" : "rgba(255,255,255,0.16)",
                  },
                }}
              >
                {t.label}
                {t.badge ? ` (${t.badge})` : ""}
              </Button>
            );
          })}
        </Stack>
      </Box>

      <Box
        sx={{
          flex: 1,
          minHeight: 0,
          display: "flex",
          flexDirection: "column",
          px: { xs: 1.25, sm: 1.75, md: 2 },
          py: { xs: 1.25, sm: 1.5 },
          boxSizing: "border-box",
        }}
      >
        {tab === "deletions" ? (
          <Box sx={{ flex: 1, minHeight: 0, overflow: "auto" }}>
            <DeletionQueue
              onCounts={(c) => setCounts((prev) => ({ ...prev, ...c }))}
            />
          </Box>
        ) : (
          <>
            <Stack
              direction={{ xs: "column", sm: "row" }}
              spacing={1}
              alignItems={{ xs: "stretch", sm: "center" }}
              sx={{ mb: 1.25, flexShrink: 0 }}
            >
              <TextField
                size="small"
                placeholder="Search booking, customer, phone…"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchRoundedIcon sx={{ color: BRAND.soft, fontSize: 20 }} />
                    </InputAdornment>
                  ),
                }}
                sx={{
                  flex: 1,
                  minWidth: 0,
                  bgcolor: "#fff",
                  "& .MuiOutlinedInput-root": { borderRadius: 2.5 },
                }}
              />
              <TextField
                select
                size="small"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                sx={{
                  minWidth: { xs: "100%", sm: 180 },
                  bgcolor: "#fff",
                  "& .MuiOutlinedInput-root": { borderRadius: 2.5 },
                }}
              >
                {FILTERS.map((f) => (
                  <MenuItem key={f.key} value={f.key}>
                    {f.label}
                    {f.key === "attention" && counts.attention ? ` (${counts.attention})` : ""}
                  </MenuItem>
                ))}
              </TextField>
            </Stack>

            {error ? (
              <Alert severity="error" sx={{ mb: 1.25, borderRadius: 2, flexShrink: 0 }}>
                {error}
              </Alert>
            ) : null}

            <Box
              sx={{
                flex: 1,
                minHeight: 0,
                display: "grid",
                gridTemplateColumns: {
                  xs: "1fr",
                  md: showDetailPane && showListPane ? "minmax(280px, 38%) minmax(0, 1fr)" : "1fr",
                },
                gap: { xs: 0, md: 1.5 },
              }}
            >
              {showListPane ? (
                <Box
                  sx={{
                    minHeight: 0,
                    overflow: "auto",
                    borderRadius: { xs: 0, md: 3 },
                    bgcolor: { xs: "transparent", md: "#fff" },
                    border: { xs: "none", md: `1px solid ${BRAND.border}` },
                    p: { xs: 0, md: 1.25 },
                  }}
                >
                  {loading ? (
                    <DeliveryListSkeleton />
                  ) : items.length ? (
                    <Stack spacing={1} sx={{ opacity: 1, transition: "opacity 0.2s ease" }}>
                      {items.map((item) => (
                        <DeliveryListItem
                          key={item.id}
                          item={item}
                          selected={item.id === selectedId}
                          onSelect={selectDelivery}
                        />
                      ))}
                    </Stack>
                  ) : (
                    <Box sx={{ p: 3, textAlign: "center" }}>
                      <LocalShippingRoundedIcon sx={{ fontSize: 36, color: BRAND.soft, mb: 1 }} />
                      <Typography sx={{ fontWeight: 750, color: BRAND.navyDeep }}>
                        No deliveries here
                      </Typography>
                      <Typography sx={{ color: BRAND.inkMuted, fontSize: "0.85rem", mt: 0.5 }}>
                        Try another filter or search.
                      </Typography>
                    </Box>
                  )}
                </Box>
              ) : null}

              {showDetailPane ? (
                <Box
                  sx={{
                    minHeight: 0,
                    overflow: "auto",
                    borderRadius: { xs: 0, md: 3 },
                    bgcolor: "#fff",
                    border: { xs: "none", md: `1px solid ${BRAND.border}` },
                    p: { xs: 0.25, sm: 1.5, md: 2 },
                  }}
                >
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={selectedId || "empty"}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.22 }}
                    >
                      <DeliveryDetail
                        detail={detail}
                        loading={detailLoading}
                        compact={!isMdUp}
                        onBack={() => setSelectedId(null)}
                        onResolved={() => {
                          loadDetail(selectedId, { soft: true });
                          loadList({ soft: true });
                        }}
                      />
                    </motion.div>
                  </AnimatePresence>
                </Box>
              ) : null}
            </Box>
          </>
        )}
      </Box>
    </Box>
  );
}
