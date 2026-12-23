export const BRAND = {
  teal: "#0F3D3E",
  tealDeep: "#0A2C2D",
  tealMid: "#2F6F6A",
  green: "#1F6B5C",
  greenHover: "#18574B",
  greenMuted: "#3D8A80",
  amber: "#E0A106",
  cream: "#F3F7F5",
  field: "#E7EEEA",
  page: "#F6F9F7",
  border: "rgba(15, 61, 62, 0.12)",
  textMuted: "rgba(15, 61, 62, 0.62)",
};

export const ROLES = [
  { value: "admin", label: "Admin", color: "#1F6B5C", bg: "rgba(31, 107, 92, 0.12)" },
  { value: "enumerator", label: "Enumerator", color: "#9A6B00", bg: "rgba(224, 161, 6, 0.16)" },
];

export function roleMeta(role) {
  return ROLES.find((r) => r.value === role) || { value: role, label: role || "—", color: BRAND.teal, bg: BRAND.field };
}

export function initialsFromName(name = "") {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "U";
  return parts
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();
}

export function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

export const pageShellSx = {
  flex: 1,
  minHeight: 0,
  overflowY: "auto",
  bgcolor: BRAND.page,
  px: { xs: 2, sm: 3, md: 4 },
  py: { xs: 2, sm: 3 },
};

export const cardSx = {
  bgcolor: "#fff",
  borderRadius: 3,
  border: `1px solid ${BRAND.border}`,
  boxShadow: "0 6px 20px rgba(10, 44, 45, 0.06)",
};

export const inputSx = {
  "& .MuiOutlinedInput-root": {
    borderRadius: 2,
    bgcolor: "#fff",
    "&.Mui-focused fieldset": { borderColor: BRAND.green },
  },
  "& .MuiInputLabel-root.Mui-focused": { color: BRAND.green },
};

export const primaryButtonSx = {
  bgcolor: BRAND.green,
  color: "#fff",
  fontWeight: 700,
  borderRadius: 2,
  px: 2.5,
  boxShadow: "none",
  "&:hover": { bgcolor: BRAND.greenHover, boxShadow: "none" },
};
