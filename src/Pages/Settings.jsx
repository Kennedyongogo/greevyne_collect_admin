import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import Swal from "sweetalert2";
import {
  Box,
  Stack,
  Typography,
  Button,
  IconButton,
  Tooltip,
  CircularProgress,
  TextField,
  InputAdornment,
  Skeleton,
} from "@mui/material";
import {
  Check,
  Visibility,
  VisibilityOff,
  Person as PersonIcon,
  Security as SecurityIcon,
  Save as SaveIcon,
  Lock as LockIcon,
  Email as EmailIcon,
  Phone as PhoneIcon,
  Shield,
  PhotoCamera,
  BadgeOutlined,
  VerifiedUserOutlined,
} from "@mui/icons-material";
import { UserAvatar } from "../components/Users/usersUi";
import {
  clearPortalSession,
  getPortalToken,
  updatePortalUser,
} from "../auth/portalAuth";
import { pageShellSx } from "../components/Users/usersShared";

const settingsShellSx = {
  ...pageShellSx,
  width: "100%",
  maxWidth: "100%",
  minWidth: 0,
  mx: 0,
  px: 0,
  pt: 0,
  pb: 0,
  overflowX: "hidden",
  overflowY: { xs: "auto", md: "hidden" },
  WebkitOverflowScrolling: "touch",
  boxSizing: "border-box",
  height: { md: "100%" },
};

const BRAND = {
  navy: "#0B1F3A",
  navyDeep: "#071426",
  navyMid: "#16355F",
  gold: "#F15A22",
  goldMuted: "#FF7A45",
  canvas: "#F4F7FB",
  line: "rgba(11,31,58,0.1)",
  muted: "rgba(11,31,58,0.64)",
  soft: "rgba(11,31,58,0.46)",
};

const textPrimary = BRAND.navy;
const textSecondary = BRAND.muted;
const textMuted = BRAND.soft;
const successGreen = "#15803d";
const fontBody = '"Plus Jakarta Sans", system-ui, sans-serif';

const fadeUp = {
  hidden: { opacity: 0, y: 14 },
  visible: (i = 0) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.06, duration: 0.38, ease: [0.22, 1, 0.36, 1] },
  }),
};

function profileSrc(userOrUrl) {
  if (!userOrUrl) return "";
  if (typeof userOrUrl === "string") {
    if (userOrUrl.startsWith("http") || userOrUrl.startsWith("blob:")) return userOrUrl;
    if (userOrUrl.startsWith("/uploads/")) return userOrUrl;
    if (userOrUrl.startsWith("uploads/")) return `/${userOrUrl}`;
    return `/uploads/profiles/${userOrUrl}`;
  }
  return profileSrc(userOrUrl.profile_image_url || userOrUrl.profile_image || "");
}

function SettingsSection({ icon, kicker, title, subtitle, children, delay = 0, footer }) {
  return (
    <Box
      component={motion.div}
      variants={fadeUp}
      custom={delay}
      initial="hidden"
      animate="visible"
      sx={{
        borderRadius: "16px",
        bgcolor: "#fff",
        border: `1px solid ${BRAND.line}`,
        boxShadow: "0 16px 32px -24px rgba(7,20,38,0.45)",
        overflow: "hidden",
        display: "flex",
        flexDirection: "column",
        width: "100%",
        height: "100%",
        minWidth: 0,
        position: "relative",
        "&::before": {
          content: '""',
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          height: 3,
          background: `linear-gradient(90deg, ${BRAND.gold} 0%, ${BRAND.navy} 72%)`,
        },
      }}
    >
      <Box
        sx={{
          flexShrink: 0,
          px: { xs: 1.5, sm: 2 },
          pt: { xs: 1.6, sm: 1.75 },
          pb: { xs: 1.15, sm: 1.25 },
          borderBottom: `1px solid ${BRAND.line}`,
          bgcolor: BRAND.canvas,
        }}
      >
        <Stack direction="row" spacing={1.25} alignItems="center">
          <Box
            sx={{
              width: 40,
              height: 40,
              borderRadius: "12px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              bgcolor: BRAND.navy,
              color: "#fff",
              boxShadow: "inset 0 -2px 0 rgba(241,90,34,0.9)",
              "& .MuiSvgIcon-root": { fontSize: "1.2rem" },
            }}
          >
            {icon}
          </Box>
          <Box sx={{ minWidth: 0 }}>
            <Typography
              sx={{
                fontFamily: fontBody,
                fontWeight: 800,
                fontSize: "0.66rem",
                letterSpacing: "0.12em",
                textTransform: "uppercase",
                color: BRAND.gold,
                lineHeight: 1.2,
              }}
            >
              {kicker}
            </Typography>
            <Typography
              sx={{
                fontFamily: fontBody,
                fontWeight: 800,
                fontSize: { xs: "1.02rem", sm: "1.12rem" },
                color: textPrimary,
                letterSpacing: "-0.03em",
                lineHeight: 1.2,
                mt: 0.15,
              }}
            >
              {title}
            </Typography>
            <Typography
              sx={{
                fontFamily: fontBody,
                fontSize: "0.75rem",
                color: textSecondary,
                mt: 0.15,
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: { xs: "normal", sm: "nowrap" },
              }}
            >
              {subtitle}
            </Typography>
          </Box>
        </Stack>
      </Box>
      <Box
        sx={{
          px: { xs: 1.5, sm: 2, md: 1.75 },
          pt: { xs: 1.5, sm: 2, md: 1.6 },
          pb: { xs: 1.5, sm: 1.75, md: 1.35 },
          flex: 1,
          minHeight: 0,
          display: "flex",
          flexDirection: "column",
        }}
      >
        {children}
      </Box>
      {footer ? (
        <Box
          sx={{
            flexShrink: 0,
            px: { xs: 1.5, sm: 2 },
            py: 1.15,
            borderTop: `1px solid ${BRAND.line}`,
            bgcolor: "#fff",
            display: "flex",
            justifyContent: { xs: "stretch", sm: "flex-end" },
          }}
        >
          {footer}
        </Box>
      ) : null}
    </Box>
  );
}

function PasswordCriterion({ met, label }) {
  return (
    <Box
      sx={{
        display: "flex",
        alignItems: "center",
        gap: 0.6,
        minWidth: 0,
        px: 0.85,
        py: 0.45,
        borderRadius: "8px",
        bgcolor: met ? "rgba(21,128,61,0.08)" : "rgba(11,31,58,0.04)",
        border: `1px solid ${met ? "rgba(21,128,61,0.2)" : BRAND.line}`,
      }}
    >
      <Box
        sx={{
          width: 16,
          height: 16,
          borderRadius: "50%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0,
          bgcolor: met ? successGreen : "rgba(11,31,58,0.12)",
          color: "#fff",
        }}
      >
        {met ? <Check sx={{ fontSize: 12 }} /> : null}
      </Box>
      <Typography
        sx={{
          fontFamily: fontBody,
          fontSize: "0.7rem",
          fontWeight: 700,
          color: met ? successGreen : textMuted,
          whiteSpace: "nowrap",
        }}
      >
        {label}
      </Typography>
    </Box>
  );
}

function SettingsSkeleton() {
  return (
    <Box sx={settingsShellSx}>
      <Stack
        spacing={1.25}
        sx={{
          width: "100%",
          height: { md: "100%" },
          minHeight: { md: 0 },
          p: { xs: 1.25, sm: 1.5, md: 1.75 },
          boxSizing: "border-box",
        }}
      >
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "1fr", sm: "repeat(2, minmax(0, 1fr))" },
            gap: { xs: 1.25, sm: 1.5 },
            width: "100%",
            minWidth: 0,
            flex: { md: 1 },
            minHeight: { md: 0 },
          }}
        >
          {[0, 1].map((i) => (
            <Box
              key={i}
              sx={{
                borderRadius: "16px",
                border: `1px solid ${BRAND.line}`,
                bgcolor: "#fff",
                overflow: "hidden",
                minWidth: 0,
              }}
            >
              <Box sx={{ height: 3, bgcolor: BRAND.gold }} />
              <Box sx={{ p: 2 }}>
                <Stack direction="row" spacing={1.25} alignItems="center" sx={{ mb: 2 }}>
                  <Skeleton variant="rounded" width={40} height={40} sx={{ borderRadius: "12px" }} />
                  <Box sx={{ flex: 1 }}>
                    <Skeleton variant="text" width="28%" height={12} />
                    <Skeleton variant="text" width="42%" height={20} />
                    <Skeleton variant="text" width="62%" height={14} />
                  </Box>
                </Stack>
                <Stack spacing={1.5}>
                  <Skeleton variant="rounded" height={52} sx={{ borderRadius: "12px" }} />
                  <Skeleton variant="rounded" height={52} sx={{ borderRadius: "12px" }} />
                  <Skeleton variant="rounded" height={52} sx={{ borderRadius: "12px" }} />
                </Stack>
              </Box>
            </Box>
          ))}
        </Box>
      </Stack>
    </Box>
  );
}

const inputSx = {
  "& .MuiOutlinedInput-root": {
    borderRadius: "12px",
    bgcolor: BRAND.canvas,
    fontFamily: fontBody,
    minHeight: 48,
    transition: "border-color 0.2s ease, box-shadow 0.2s ease, background-color 0.2s ease",
    "& fieldset": { borderColor: "rgba(11,31,58,0.14)", borderWidth: "1.5px" },
    "&:hover fieldset": { borderColor: "rgba(11,31,58,0.32)" },
    "&.Mui-focused": { bgcolor: "#fff" },
    "&.Mui-focused fieldset": {
      borderColor: BRAND.gold,
      borderWidth: "2px",
      boxShadow: "0 0 0 3px rgba(241,90,34,0.12)",
    },
  },
  "& .MuiInputLabel-root": {
    fontFamily: fontBody,
    fontWeight: 600,
    color: textMuted,
    "&.Mui-focused": { color: BRAND.navy, fontWeight: 700 },
  },
  "& .MuiInputBase-input": { fontWeight: 650, color: textPrimary },
};

const primaryBtnSx = {
  fontFamily: fontBody,
  fontWeight: 800,
  textTransform: "none",
  borderRadius: "12px",
  px: 2.4,
  py: 1,
  minHeight: 42,
  width: { xs: "100%", sm: "auto" },
  bgcolor: BRAND.gold,
  color: "#fff",
  boxShadow: "0 10px 18px -12px rgba(241,90,34,0.9)",
  "&:hover": { bgcolor: BRAND.goldMuted, boxShadow: "0 12px 20px -12px rgba(241,90,34,0.95)" },
  "&.Mui-disabled": { bgcolor: "rgba(241,90,34,0.45)", color: "#fff" },
};

export default function Settings({ user }) {
  const navigate = useNavigate();
  const [currentUser, setCurrentUser] = useState(user);
  const [form, setForm] = useState({
    full_name: "",
    email: "",
    phone: "",
  });
  const [profileFile, setProfileFile] = useState(null);
  const [profilePreview, setProfilePreview] = useState("");
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [dloading, setDLoading] = useState(false);
  const [ploading, setPLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [passwordCriteria, setPasswordCriteria] = useState({
    length: false,
    uppercase: false,
    lowercase: false,
    digit: false,
    special: false,
  });
  const [showPasswords, setShowPasswords] = useState({
    oldPassword: false,
    newPassword: false,
    confirmPassword: false,
  });

  const applyUserToForm = useCallback((u) => {
    if (!u) return;
    setForm({
      full_name: u.full_name ?? "",
      email: u.email ?? "",
      phone: u.phone ?? "",
    });
    setProfileFile(null);
    setProfilePreview(profileSrc(u));
  }, []);

  const publishUser = useCallback(
    (next) => {
      if (!next) return;
      setCurrentUser(next);
      applyUserToForm(next);
      updatePortalUser(next);
      window.dispatchEvent(new CustomEvent("lodit:user-updated", { detail: next }));
    },
    [applyUserToForm]
  );

  const fetchMe = useCallback(async () => {
    const token = getPortalToken();
    if (!token) {
      setFetching(false);
      return;
    }
    try {
      const response = await fetch("/api/users/me?no_cache=true", {
        method: "GET",
        credentials: "include",
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${token}`,
        },
      });
      const data = await response.json();
      if (data.success && data.data) {
        publishUser(data.data);
      }
    } catch (error) {
      console.error("Error fetching profile:", error);
    } finally {
      setFetching(false);
    }
  }, [publishUser]);

  useEffect(() => {
    fetchMe();
  }, [fetchMe]);

  useEffect(() => {
    if (user && !currentUser?.id) {
      setCurrentUser(user);
      applyUserToForm(user);
    }
  }, [user, currentUser?.id, applyUserToForm]);

  useEffect(() => {
    setPasswordCriteria({
      length: newPassword.length >= 8,
      uppercase: /[A-Z]/.test(newPassword),
      lowercase: /[a-z]/.test(newPassword),
      digit: /\d/.test(newPassword),
      special: /[!@#$%^&*(),.?":{}|<>]/.test(newPassword),
    });
  }, [newPassword]);

  const passwordStrength = useMemo(() => {
    const met = Object.values(passwordCriteria).filter(Boolean).length;
    return Math.round((met / 5) * 100);
  }, [passwordCriteria]);

  const togglePasswordVisibility = (field) => {
    setShowPasswords((prev) => ({ ...prev, [field]: !prev[field] }));
  };

  const effectiveId = currentUser?.id || user?.id;
  const strengthLabel =
    passwordStrength === 0
      ? "Waiting"
      : passwordStrength === 100
        ? "Ready"
        : passwordStrength >= 60
          ? "Building"
          : "Needs work";

  const logoutAndRedirect = () => {
    clearPortalSession();
    navigate("/");
    fetch("/api/admin/logout", { method: "GET", credentials: "include" }).catch(() => {});
  };

  const handlePasswordUpdate = async (event) => {
    event.preventDefault();

    if (newPassword !== confirmPassword) {
      Swal.fire({
        icon: "error",
        title: "Passwords do not match",
        text: "Please make sure your new password and confirmation are identical.",
        confirmButtonColor: BRAND.navy,
      });
      return;
    }

    if (
      !passwordCriteria.digit ||
      !passwordCriteria.length ||
      !passwordCriteria.lowercase ||
      !passwordCriteria.special ||
      !passwordCriteria.uppercase
    ) {
      Swal.fire({
        icon: "error",
        title: "Weak password",
        text: "Enter a strong password matching all requirements.",
        confirmButtonColor: BRAND.navy,
      });
      return;
    }

    setPLoading(true);
    try {
      const token = getPortalToken();
      if (!token || !effectiveId) {
        Swal.fire({
          icon: "error",
          title: "Not authenticated",
          text: "Please sign in again.",
          confirmButtonColor: BRAND.navy,
        });
        setPLoading(false);
        return;
      }

      const response = await fetch("/api/users/me/password", {
        method: "PUT",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          current_password: oldPassword,
          new_password: newPassword,
        }),
      });
      const data = await response.json().catch(() => ({}));

      if (response.ok && data.success) {
        setOldPassword("");
        setNewPassword("");
        setConfirmPassword("");
        await Swal.fire({
          icon: "success",
          title: "Password updated",
          html: "Your password has been changed.<br/><br/>You will be signed out shortly — sign in again with your <strong>new password</strong>.",
          confirmButtonColor: BRAND.navy,
          timer: 4000,
          timerProgressBar: true,
          allowOutsideClick: false,
        });
        logoutAndRedirect();
      } else {
        Swal.fire({
          icon: "error",
          title: "Update failed",
          text: data.message || "Failed to update password.",
          confirmButtonColor: BRAND.navy,
        });
      }
    } catch {
      Swal.fire({
        icon: "error",
        title: "Update failed",
        text: "Something went wrong. Please try again.",
        confirmButtonColor: BRAND.navy,
      });
    }
    setPLoading(false);
  };

  const handleUserUpdate = async () => {
    if (!form.full_name.trim() || !form.email.trim()) {
      Swal.fire({
        icon: "warning",
        title: "Missing fields",
        text: "Full name and email are required.",
        confirmButtonColor: BRAND.navy,
      });
      return;
    }

    setDLoading(true);
    try {
      const token = getPortalToken();
      if (!token || !effectiveId) {
        Swal.fire({
          icon: "error",
          title: "Not authenticated",
          text: "Please sign in again.",
          confirmButtonColor: BRAND.navy,
        });
        setDLoading(false);
        return;
      }

      let nextUser = { ...(currentUser || {}), id: effectiveId };

      if (profileFile) {
        const avatarBody = new FormData();
        avatarBody.append("avatar", profileFile);
        const avatarRes = await fetch("/api/users/me/avatar", {
          method: "POST",
          credentials: "include",
          headers: {
            Accept: "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: avatarBody,
        });
        const avatarData = await avatarRes.json().catch(() => ({}));
        if (!avatarRes.ok || !avatarData.success) {
          throw new Error(avatarData.message || "Could not upload profile photo");
        }
        if (avatarData.data?.profile_image_url) {
          nextUser = {
            ...nextUser,
            profile_image_url: avatarData.data.profile_image_url,
          };
          publishUser(nextUser);
        }
      }

      const response = await fetch("/api/users/me", {
        method: "PUT",
        credentials: "include",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          full_name: form.full_name.trim(),
          email: form.email.trim(),
          phone: form.phone?.trim() || "",
        }),
      });
      const data = await response.json().catch(() => ({}));

      if (data.success && data.data) {
        publishUser({
          ...data.data,
          profile_image_url:
            data.data.profile_image_url || nextUser.profile_image_url || null,
        });
        Swal.fire({
          icon: "success",
          title: "Profile saved",
          text: "Your profile has been updated successfully.",
          confirmButtonColor: BRAND.navy,
          timer: 1600,
          showConfirmButton: false,
        });
      } else if (profileFile) {
        await fetchMe();
        Swal.fire({
          icon: "success",
          title: "Photo updated",
          text: data.message || "Profile photo saved. Other profile fields could not be updated yet.",
          confirmButtonColor: BRAND.navy,
          timer: 2000,
          showConfirmButton: false,
        });
      } else {
        Swal.fire({
          icon: "error",
          title: "Update failed",
          text: data.message || "Failed to update profile.",
          confirmButtonColor: BRAND.navy,
        });
      }
    } catch (error) {
      console.error("Error updating user:", error);
      Swal.fire({
        icon: "error",
        title: "Update failed",
        text: error.message || "Failed to update profile. Please try again.",
        confirmButtonColor: BRAND.navy,
      });
    }
    setDLoading(false);
  };

  if (fetching) {
    return <SettingsSkeleton />;
  }

  return (
    <Box sx={settingsShellSx}>
      <Stack
        spacing={0}
        sx={{
          width: "100%",
          maxWidth: "100%",
          minWidth: 0,
          boxSizing: "border-box",
          height: { md: "100%" },
          minHeight: { md: 0 },
          p: { xs: 1.25, sm: 1.5, md: 1.75 },
          pb: { xs: 2, sm: 2.5, md: 1.75 },
        }}
      >
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "1fr", sm: "repeat(2, minmax(0, 1fr))" },
            gap: { xs: 1.25, sm: 1.5 },
            alignItems: "stretch",
            width: "100%",
            minWidth: 0,
            flex: { md: 1 },
            minHeight: { md: 0 },
            height: { md: "100%" },
          }}
        >
          <SettingsSection
            icon={<BadgeOutlined />}
            kicker="Operations desk"
            title="Operator profile"
            subtitle="Photo and contact details used across the portal"
            delay={1}
            footer={
              <Button
                variant="contained"
                onClick={handleUserUpdate}
                disabled={dloading}
                startIcon={dloading ? <CircularProgress size={18} color="inherit" /> : <SaveIcon />}
                sx={primaryBtnSx}
              >
                {dloading ? "Saving…" : "Save profile"}
              </Button>
            }
          >
            <Stack
              spacing={{ xs: 1.5, md: 1.35 }}
              sx={{ flex: 1, minHeight: 0, justifyContent: "space-between" }}
            >
              <Box
                sx={{
                  display: "flex",
                  alignItems: "center",
                  gap: 1.5,
                  p: 1.25,
                  borderRadius: "14px",
                  bgcolor: BRAND.canvas,
                  border: `1px solid ${BRAND.line}`,
                }}
              >
                <Box
                  sx={{
                    p: "3px",
                    borderRadius: "50%",
                    background: `linear-gradient(135deg, ${BRAND.gold} 0%, ${BRAND.navy} 100%)`,
                    flexShrink: 0,
                  }}
                >
                  <UserAvatar
                    name={form.full_name}
                    role={currentUser?.role || "admin"}
                    src={profilePreview || currentUser}
                    size={58}
                  />
                </Box>
                <Box sx={{ minWidth: 0, flex: 1 }}>
                  <Typography
                    noWrap
                    sx={{
                      fontFamily: fontBody,
                      fontWeight: 800,
                      color: BRAND.navy,
                      fontSize: "0.95rem",
                      letterSpacing: "-0.02em",
                    }}
                  >
                    {form.full_name || "Operator"}
                  </Typography>
                  <Typography
                    noWrap
                    sx={{ fontFamily: fontBody, fontSize: "0.74rem", color: textSecondary, mt: 0.15 }}
                  >
                    {form.email || "Portal contact"}
                  </Typography>
                  <Stack direction="row" spacing={1} alignItems="center" sx={{ mt: 0.85 }} flexWrap="wrap" useFlexGap>
                    <Button
                      component="label"
                      startIcon={<PhotoCamera />}
                      variant="outlined"
                      size="small"
                      sx={{
                        fontFamily: fontBody,
                        textTransform: "none",
                        fontWeight: 700,
                        borderRadius: "10px",
                        borderColor: "rgba(11,31,58,0.22)",
                        color: BRAND.navy,
                        bgcolor: "#fff",
                        "&:hover": { borderColor: BRAND.navy, bgcolor: "rgba(11,31,58,0.04)" },
                      }}
                    >
                      {profilePreview ? "Change photo" : "Upload photo"}
                      <input
                        type="file"
                        hidden
                        accept="image/jpeg,image/png,image/webp,image/gif"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          setProfileFile(file);
                          setProfilePreview(URL.createObjectURL(file));
                        }}
                      />
                    </Button>
                    <Typography sx={{ fontFamily: fontBody, fontSize: "0.7rem", color: textMuted }}>
                      JPEG, PNG, WebP · 5MB
                    </Typography>
                  </Stack>
                </Box>
              </Box>

              <TextField
                label="Full name"
                value={form.full_name}
                onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                fullWidth
                required
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <PersonIcon sx={{ color: BRAND.navyMid, fontSize: 20 }} />
                    </InputAdornment>
                  ),
                }}
                sx={inputSx}
              />

              <TextField
                label="Work email"
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                fullWidth
                required
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <EmailIcon sx={{ color: BRAND.navyMid, fontSize: 20 }} />
                    </InputAdornment>
                  ),
                }}
                sx={inputSx}
              />

              <TextField
                label="Dispatch phone"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                fullWidth
                helperText="Account alerts and operational contact."
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <PhoneIcon sx={{ color: BRAND.navyMid, fontSize: 20 }} />
                    </InputAdornment>
                  ),
                }}
                sx={{
                  ...inputSx,
                  "& .MuiFormHelperText-root": {
                    fontFamily: fontBody,
                    mx: 0.25,
                    color: textMuted,
                  },
                }}
              />
            </Stack>
          </SettingsSection>

          <SettingsSection
            icon={<VerifiedUserOutlined />}
            kicker="Portal access"
            title="Sign-in security"
            subtitle="Keep this operations account protected"
            delay={2}
            footer={
              <Button
                type="submit"
                form="password-form"
                variant="contained"
                disabled={ploading}
                startIcon={ploading ? <CircularProgress size={18} color="inherit" /> : <LockIcon />}
                sx={primaryBtnSx}
              >
                {ploading ? "Updating…" : "Update password"}
              </Button>
            }
          >
            <Box
              component="form"
              id="password-form"
              onSubmit={handlePasswordUpdate}
              sx={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}
            >
              <Stack
                spacing={{ xs: 1.35, md: 1.15 }}
                sx={{ flex: 1, minHeight: 0, justifyContent: "space-between" }}
              >
                <Box
                  sx={{
                    p: 1.25,
                    borderRadius: "14px",
                    bgcolor: BRAND.canvas,
                    border: `1px solid ${BRAND.line}`,
                  }}
                >
                  <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 0.85 }}>
                    <Typography
                      sx={{
                        fontFamily: fontBody,
                        fontWeight: 800,
                        fontSize: "0.78rem",
                        color: BRAND.navy,
                        display: "flex",
                        alignItems: "center",
                        gap: 0.7,
                      }}
                    >
                      <SecurityIcon sx={{ fontSize: 16, color: BRAND.gold }} />
                      Password strength
                    </Typography>
                    <Typography
                      sx={{
                        fontFamily: fontBody,
                        fontSize: "0.72rem",
                        fontWeight: 800,
                        color: passwordStrength === 100 ? successGreen : BRAND.navy,
                      }}
                    >
                      {strengthLabel} · {passwordStrength}%
                    </Typography>
                  </Stack>
                  <Stack direction="row" spacing={0.6} sx={{ mb: 1 }}>
                    {[0, 1, 2, 3, 4].map((step) => {
                      const filled = passwordStrength >= (step + 1) * 20;
                      return (
                        <Box
                          key={step}
                          sx={{
                            flex: 1,
                            height: 6,
                            borderRadius: 99,
                            bgcolor: filled
                              ? passwordStrength === 100
                                ? successGreen
                                : BRAND.gold
                              : "rgba(11,31,58,0.1)",
                          }}
                        />
                      );
                    })}
                  </Stack>
                  <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.6 }}>
                    <PasswordCriterion met={passwordCriteria.length} label="8+ characters" />
                    <PasswordCriterion met={passwordCriteria.uppercase} label="Uppercase" />
                    <PasswordCriterion met={passwordCriteria.lowercase} label="Lowercase" />
                    <PasswordCriterion met={passwordCriteria.digit} label="Number" />
                    <PasswordCriterion met={passwordCriteria.special} label="Symbol" />
                  </Box>
                </Box>

                {[
                  { key: "oldPassword", label: "Current password", value: oldPassword, setter: setOldPassword },
                  { key: "newPassword", label: "New password", value: newPassword, setter: setNewPassword },
                  {
                    key: "confirmPassword",
                    label: "Confirm password",
                    value: confirmPassword,
                    setter: setConfirmPassword,
                  },
                ].map((field) => (
                  <TextField
                    key={field.key}
                    label={field.label}
                    type={showPasswords[field.key] ? "text" : "password"}
                    value={field.value}
                    onChange={(e) => field.setter(e.target.value)}
                    fullWidth
                    InputProps={{
                      startAdornment: (
                        <InputAdornment position="start">
                          <LockIcon sx={{ color: BRAND.navyMid, fontSize: 20 }} />
                        </InputAdornment>
                      ),
                      endAdornment: (
                        <InputAdornment position="end">
                          <Tooltip title={showPasswords[field.key] ? "Hide" : "Show"}>
                            <IconButton
                              onClick={() => togglePasswordVisibility(field.key)}
                              edge="end"
                              size="small"
                              sx={{ color: textMuted, "&:hover": { color: BRAND.navy } }}
                            >
                              {showPasswords[field.key] ? (
                                <VisibilityOff fontSize="small" />
                              ) : (
                                <Visibility fontSize="small" />
                              )}
                            </IconButton>
                          </Tooltip>
                        </InputAdornment>
                      ),
                    }}
                    sx={inputSx}
                  />
                ))}

                <Box
                  sx={{
                    px: 1.25,
                    py: 1,
                    borderRadius: "12px",
                    bgcolor: "rgba(241,90,34,0.08)",
                    border: "1px solid rgba(241,90,34,0.18)",
                    display: "flex",
                    gap: 1,
                    alignItems: "flex-start",
                  }}
                >
                  <Shield sx={{ fontSize: 18, color: BRAND.gold, mt: 0.1, flexShrink: 0 }} />
                  <Typography sx={{ fontFamily: fontBody, fontSize: "0.74rem", color: textSecondary, lineHeight: 1.45 }}>
                    Use a unique password. After the update, this desk signs out and asks for the new password.
                  </Typography>
                </Box>
              </Stack>
            </Box>
          </SettingsSection>
        </Box>
      </Stack>
    </Box>
  );
}
