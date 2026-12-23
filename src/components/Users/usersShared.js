import { getPortalToken, getPortalUser, updatePortalUser } from "../../auth/portalAuth";

export const primaryGreen = "#0F3D3E";
export const primaryDark = "#0A2C2D";
export const primaryLight = "rgba(15, 61, 62, 0.1)";
export const accentGold = "#1F6B5C";
export const accentGoldMuted = "#18574B";
export const accentAmber = "#E0A106";
export const navy = "#2F6F6A";
/*
 * Theme-aware tokens: these resolve through CSS variables declared in
 * index.css so the admin can switch between light and dark mode at runtime.
 * `navy` above stays fixed because it doubles as an accent colour that must not flip in dark mode.
 */
export const warmCream = "var(--kd-surface-soft)";
export const surface = "var(--kd-surface)";
export const textPrimary = "var(--kd-text-primary)";
export const textSecondary = "var(--kd-text-secondary)";
export const textMuted = "var(--kd-text-muted)";

export const fontBody = '"Plus Jakarta Sans", system-ui, sans-serif';
export const fontDisplay = '"Fraunces", "Georgia", serif';

/** Greevyne Collect backend roles (users.role ENUM). */
export const ALL_ROLES = ["admin", "enumerator"];

export { getPortalToken, getPortalUser, updatePortalUser };

export const ROLE_TABS = [
  { label: "All", value: "", countKey: "all" },
  { label: "Admin", value: "admin", countKey: "admin" },
  { label: "Enumerator", value: "enumerator", countKey: "enumerator" },
];

export const authJsonHeaders = (token) => {
  const resolved = token || getPortalToken();
  return {
    "Content-Type": "application/json",
    Accept: "application/json",
    Authorization: `Bearer ${resolved}`,
  };
};

export function formatRole(role) {
  if (!role) return "—";
  return String(role).replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

export function editRoleActionLabel(role) {
  return `Edit ${formatRole(role)}`;
}

export function roleChipColor(role) {
  switch (role) {
    case "admin":
      return { bg: primaryGreen, color: "#fff" };
    case "enumerator":
      return { bg: accentAmber, color: primaryDark };
    default:
      return { bg: primaryLight, color: primaryDark };
  }
}

export function getInitials(name) {
  if (!name) return "U";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
}

export const inputSx = {
  "& .MuiOutlinedInput-root": {
    borderRadius: "12px",
    bgcolor: "var(--kd-surface)",
    fontFamily: fontBody,
    minHeight: 48,
    transition: "all 0.22s ease",
    "& fieldset": { borderColor: "rgba(15, 61, 62, 0.16)", borderWidth: "1.5px" },
    "&:hover fieldset": { borderColor: "rgba(15, 61, 62, 0.36)" },
    "&.Mui-focused fieldset": {
      borderColor: accentGold,
      borderWidth: "1.5px",
      boxShadow: "0 0 0 3px rgba(31, 107, 92, 0.14)",
    },
  },
  "& .MuiInputLabel-root": {
    fontFamily: fontBody,
    fontWeight: 600,
    color: textMuted,
    "&.Mui-focused": { color: primaryGreen, fontWeight: 700 },
  },
  "& .MuiInputBase-input": { fontWeight: 600, color: textPrimary },
  "& .MuiSelect-select": { fontFamily: fontBody },
  "& .MuiFormHelperText-root": { fontFamily: fontBody, fontWeight: 600, ml: 0.25 },
};

export const primaryBtnSx = {
  fontFamily: fontBody,
  fontWeight: 700,
  textTransform: "none",
  borderRadius: "12px",
  px: 3,
  py: 1.25,
  background: `linear-gradient(135deg, ${accentGold} 0%, ${accentGoldMuted} 100%)`,
  color: "#fff",
  boxShadow: "0 8px 24px -4px rgba(31, 107, 92, 0.4)",
  "&:hover": {
    background: `linear-gradient(135deg, ${accentGoldMuted} 0%, ${accentGold} 100%)`,
  },
  "&.Mui-disabled": { background: "rgba(31, 107, 92, 0.45)", color: "#fff" },
};

export const ghostBtnSx = {
  fontFamily: fontBody,
  fontWeight: 600,
  textTransform: "none",
  borderRadius: "12px",
  color: textSecondary,
  "&:hover": { bgcolor: warmCream, color: textPrimary },
};

/** Fixed viewport shell for the users list. */
export const usersListShellSx = {
  flex: 1,
  minHeight: 0,
  minWidth: 0,
  width: "100%",
  maxWidth: "100%",
  alignSelf: "stretch",
  display: "flex",
  flexDirection: "column",
  mx: 0,
  px: { xs: 1.5, sm: 2, md: 3 },
  pt: { xs: 0.5, sm: 0.75 },
  pb: { xs: 1.5, sm: 2 },
  boxSizing: "border-box",
  overflowX: "hidden",
  overflowY: "hidden",
};
