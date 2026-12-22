export const primaryGreen = "#0B1F3A";
export const primaryDark = "#061428";
export const primaryLight = "rgba(11, 31, 58, 0.1)";
export const accentGold = "#F15A22";
export const accentGoldMuted = "#FF7A45";
export const navy = "#16325A";
/*
 * Theme-aware tokens: these resolve through CSS variables declared in
 * index.css so the admin can switch between light and dark mode at runtime.
 * `navy` above stays fixed because it doubles as an accent colour (gradients,
 * text on gold buttons) that must not flip in dark mode.
 */
export const warmCream = "var(--kd-surface-soft)";
export const surface = "var(--kd-surface)";
export const textPrimary = "var(--kd-text-primary)";
export const textSecondary = "var(--kd-text-secondary)";
export const textMuted = "var(--kd-text-muted)";

/** @deprecated use primaryGreen */
export const primaryRed = primaryGreen;

export const fontBody = '"Plus Jakarta Sans", system-ui, sans-serif';
export const fontDisplay = '"Fraunces", "Georgia", serif';

/** LODIT backend roles (users.role ENUM). */
export const ALL_ROLES = ["admin", "customer", "driver"];

import {
  getPortalToken,
  getPortalUser,
  updatePortalUser,
} from "../../auth/portalAuth";

export { getPortalToken, getPortalUser, updatePortalUser };

export function getActorFromStorage() {
  return getPortalUser();
}

/** Roles the signed-in user may assign when creating or editing users. */
export function assignableRoles(actorRole) {
  if (actorRole === "admin") return [...ALL_ROLES];
  return [];
}

/**
 * Roles shown on create screens.
 * kind kept for compatibility; LODIT always uses marketplace roles.
 */
export function creatableRolesForKind(actorRole, _kind = "admin") {
  return assignableRoles(actorRole);
}

export const ROLE_TABS = [
  { label: "Admin", value: "admin" },
  { label: "Customer", value: "customer" },
  { label: "Driver", value: "driver" },
];

export function roleTabFor(role) {
  return ROLE_TABS.find((tab) => tab.value === role) || null;
}

export function createRoleActionLabel(role) {
  const tab = roleTabFor(role);
  return tab ? `Create ${tab.label}` : `Create ${formatRole(role)}`;
}

export function editRoleActionLabel(role) {
  const tab = roleTabFor(role);
  return tab ? `Edit ${tab.label}` : `Edit ${formatRole(role)}`;
}

export function isAdminPortalRole(role) {
  return ROLE_TABS.some((tab) => tab.value === role);
}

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

export function roleChipColor(role) {
  switch (role) {
    case "admin":
      return { bg: primaryGreen, color: "#fff" };
    case "customer":
      return { bg: navy, color: "#fff" };
    case "driver":
      return { bg: accentGold, color: navy };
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

export function profileImageSrc(userOrUrl) {
  if (!userOrUrl) return "";
  if (typeof userOrUrl === "string") {
    if (userOrUrl.startsWith("http") || userOrUrl.startsWith("blob:")) return userOrUrl;
    if (userOrUrl.startsWith("/uploads/")) return userOrUrl;
    if (userOrUrl.startsWith("uploads/")) return `/${userOrUrl}`;
    return `/uploads/profiles/${userOrUrl}`;
  }
  if (userOrUrl.profile_image_url) return userOrUrl.profile_image_url;
  if (userOrUrl.profile_image) return profileImageSrc(userOrUrl.profile_image);
  return "";
}

export const inputSx = {
  "& .MuiOutlinedInput-root": {
    borderRadius: "12px",
    bgcolor: "var(--kd-surface)",
    fontFamily: fontBody,
    minHeight: 48,
    transition: "all 0.22s ease",
    "& fieldset": { borderColor: "rgba(11, 31, 58, 0.16)", borderWidth: "1.5px" },
    "&:hover fieldset": { borderColor: "rgba(11, 31, 58, 0.36)" },
    "&.Mui-focused fieldset": {
      borderColor: accentGold,
      borderWidth: "1.5px",
      boxShadow: "0 0 0 3px rgba(241, 90, 34, 0.14)",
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
  color: navy,
  boxShadow: "0 8px 24px -4px rgba(160, 128, 40, 0.4)",
  "&:hover": {
    background: `linear-gradient(135deg, ${accentGoldMuted} 0%, ${accentGold} 100%)`,
  },
};

export const ghostBtnSx = {
  fontFamily: fontBody,
  fontWeight: 600,
  textTransform: "none",
  borderRadius: "12px",
  color: textSecondary,
  "&:hover": { bgcolor: warmCream, color: textPrimary },
};

const pageShellBase = {
  flex: 1,
  minHeight: 0,
  minWidth: 0,
  width: "100%",
  maxWidth: "100%",
  alignSelf: "stretch",
  display: "flex",
  flexDirection: "column",
  background: `linear-gradient(180deg, var(--kd-page-a) 0%, var(--kd-page-b) 48%, rgba(11,31,58,0.04) 100%)`,
  mx: 0,
  px: { xs: 1.5, sm: 2, md: 3 },
  pt: { xs: 0.5, sm: 0.75 },
  pb: { xs: 1.5, sm: 2 },
  boxSizing: "border-box",
};

/** Scrollable shell (create / forms). */
export const pageShellSx = {
  ...pageShellBase,
  overflowX: "hidden",
  overflowY: "auto",
};

/** Fixed viewport shell for the users list. */
export const usersListShellSx = {
  ...pageShellBase,
  overflowX: "hidden",
  overflowY: "hidden",
};
