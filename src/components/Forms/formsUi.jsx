import React from "react";
import { Box, Chip, Typography } from "@mui/material";
import Swal from "sweetalert2";
import {
  accentAmber,
  accentGold,
  fontBody,
  primaryDark,
  primaryGreen,
  textMuted,
  textPrimary,
  textSecondary,
} from "../Users/usersShared";

export const STATUS_META = {
  draft: { label: "Draft", bg: "rgba(15,61,62,0.08)", color: primaryDark },
  published: { label: "Published", bg: accentGold, color: "#fff" },
  closed: { label: "Closed", bg: accentAmber, color: primaryDark },
};

export const STATUS_TABS = [
  { label: "All", value: "", countKey: "all" },
  { label: "Draft", value: "draft", countKey: "draft" },
  { label: "Published", value: "published", countKey: "published" },
  { label: "Closed", value: "closed", countKey: "closed" },
];

export function StatusChip({ status, size = "small" }) {
  const meta = STATUS_META[status] || STATUS_META.draft;
  return (
    <Chip
      label={meta.label}
      size={size}
      sx={{ bgcolor: meta.bg, color: meta.color, fontFamily: fontBody, fontWeight: 700, fontSize: "0.72rem", height: 24 }}
    />
  );
}

/** Scrollable page shell used by every Forms screen. */
export const formsPageSx = {
  flex: 1,
  minHeight: 0,
  overflowY: "auto",
  overflowX: "hidden",
  px: { xs: 1.5, sm: 2, md: 3 },
  pt: { xs: 0.5, sm: 0.75 },
  pb: { xs: 3, sm: 4 },
  boxSizing: "border-box",
  background: `
    radial-gradient(ellipse 70% 42% at 100% 0%, rgba(31,107,92,0.1) 0%, transparent 55%),
    linear-gradient(180deg, #F6F9F7 0%, #EAF1ED 100%)
  `,
};

export const panelSx = {
  borderRadius: "18px",
  border: "1px solid rgba(15,61,62,0.1)",
  bgcolor: "var(--kd-surface)",
  boxShadow: "0 18px 36px -24px rgba(10,44,45,0.45)",
  position: "relative",
  overflow: "hidden",
};

export const accentTopSx = {
  "&::before": {
    content: '""',
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 3,
    background: `linear-gradient(90deg, ${accentGold} 0%, ${primaryGreen} 72%)`,
    zIndex: 1,
  },
};

export const tableHeadSx = {
  "& .MuiTableCell-head": {
    bgcolor: "#F3F7F5",
    color: textSecondary,
    fontWeight: 800,
    fontSize: "0.68rem",
    textTransform: "uppercase",
    letterSpacing: "0.1em",
    borderBottom: "1px solid rgba(15,61,62,0.1)",
    py: 1.2,
    whiteSpace: "nowrap",
  },
};

export function SectionHeading({ children, sub }) {
  return (
    <Box sx={{ mb: 1.25 }}>
      <Typography sx={{ fontFamily: fontBody, fontWeight: 800, color: textPrimary, fontSize: "0.98rem" }}>{children}</Typography>
      {sub ? <Typography sx={{ fontFamily: fontBody, color: textMuted, fontSize: "0.8rem", mt: 0.25 }}>{sub}</Typography> : null}
    </Box>
  );
}

export function toastSuccess(title, text) {
  return Swal.fire({ icon: "success", title, text, timer: 1600, showConfirmButton: false, confirmButtonColor: primaryGreen });
}

export function alertError(title, text) {
  return Swal.fire({ icon: "error", title, text, confirmButtonColor: primaryGreen });
}

export async function confirmDanger(title, text, confirmButtonText = "Delete") {
  const result = await Swal.fire({
    title,
    text,
    icon: "warning",
    showCancelButton: true,
    confirmButtonColor: "#9B2C1A",
    cancelButtonColor: "#78716C",
    confirmButtonText,
  });
  return result.isConfirmed;
}

export function formatDateTime(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString(undefined, { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}
