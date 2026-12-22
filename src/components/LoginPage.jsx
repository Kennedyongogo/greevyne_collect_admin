import { useRef, useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Box,
  Typography,
  Button,
  TextField,
  CircularProgress,
  InputAdornment,
  IconButton,
  Dialog,
  DialogContent,
  Snackbar,
  Alert,
} from "@mui/material";
import {
  Visibility,
  VisibilityOff,
  Close,
  ErrorOutline,
  KeyboardCapslock,
  WifiOff,
} from "@mui/icons-material";
import { savePortalSession } from "../auth/portalAuth";
import { homeForRole } from "../auth/roleAccess";

/** Matches lodit_public brand.js / homeShared — navy + orange */
const BRAND = {
  navy: "#0B1F3A",
  navyDeep: "#061428",
  navyMid: "#16325A",
  gold: "#F15A22",
  goldMuted: "#FF7A45",
  white: "#FFFFFF",
  ink: "#0B1F3A",
  inkMuted: "rgba(11, 31, 58, 0.72)",
  inkSoft: "rgba(11, 31, 58, 0.55)",
  border: "rgba(11, 31, 58, 0.12)",
  accentWash: "rgba(241, 90, 34, 0.12)",
  name: "LODIT",
  tagline: "Smarter Logistics. A Faster Kenya.",
};

const LOGO_SRC = "/lodit_logo.png";
/** Keep in sync with index.html image preload. */
const HERO_PHOTO_SRC = "/images/admin-login-real-dump-truck.jpg";

const fontBody = '"Plus Jakarta Sans", "Open Sans", system-ui, sans-serif';
const fontDisplay = '"Libre Baskerville", Georgia, "Times New Roman", serif';

const CARD_BG = "#F4F1EC";
const FIELD_BG = "#EDEAE4";
const FIELD_BORDER = "rgba(11, 31, 58, 0.16)";

const ADMIN_PORTAL_LOGIN_BLOCKED_ROLES = ["student"];
const LAST_EMAIL_KEY = "lodit-admin-last-email";
const SUCCESS_PAUSE_MS = 450;

/** Height-only compaction — do not compress tall phones by width */
const SHORT = "@media (max-height: 700px)";
const TINY = "@media (max-height: 580px)";

function validateEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(email));
}

function readLastEmail() {
  try {
    return localStorage.getItem(LAST_EMAIL_KEY) || "";
  } catch {
    return "";
  }
}

function fieldSx() {
  return {
    "& .MuiOutlinedInput-root": {
      borderRadius: "8px",
      bgcolor: FIELD_BG,
      fontFamily: fontBody,
      fontSize: "0.95rem",
      minHeight: { xs: 46, sm: 48 },
      transition: "box-shadow 0.2s ease, border-color 0.2s ease",
      "& fieldset": { borderColor: FIELD_BORDER, borderWidth: "1px" },
      "&:hover fieldset": { borderColor: "rgba(11, 31, 58, 0.28)" },
      "&.Mui-focused": { boxShadow: `0 0 0 3px ${BRAND.accentWash}` },
      "&.Mui-focused fieldset": { borderColor: BRAND.gold, borderWidth: "1.5px" },
      "&.Mui-error fieldset": { borderColor: "#b42318" },
      "&.Mui-error.Mui-focused": { boxShadow: "0 0 0 3px rgba(180, 35, 24, 0.1)" },
      [SHORT]: { minHeight: 44, fontSize: "0.92rem" },
      [TINY]: { minHeight: 42, fontSize: "0.9rem" },
    },
    "& .MuiInputBase-input": {
      py: { xs: "11px", sm: "12px" },
      px: "14px",
      fontWeight: 500,
      color: BRAND.ink,
      [SHORT]: { py: "10px" },
      [TINY]: { py: "9px" },
      "&::placeholder": { color: BRAND.inkSoft, opacity: 1 },
      "&:-webkit-autofill": {
        WebkitBoxShadow: `0 0 0 100px ${FIELD_BG} inset`,
        WebkitTextFillColor: BRAND.ink,
        caretColor: BRAND.ink,
        borderRadius: "inherit",
      },
    },
    "& .MuiFormHelperText-root": {
      fontFamily: fontBody,
      fontSize: "0.76rem",
      fontWeight: 500,
      mx: 0.25,
      mt: 0.5,
      display: "flex",
      alignItems: "center",
      gap: 0.5,
      [TINY]: { mt: 0.3, fontSize: "0.72rem" },
      "&.Mui-error": { color: "#b42318" },
    },
  };
}

function LabeledField({ label, error, hint, endAdornment, inputRef, id, ...props }) {
  return (
    <Box>
      <Typography
        component="label"
        htmlFor={id}
        sx={{
          display: "block",
          fontFamily: fontBody,
          fontWeight: 700,
          fontSize: "0.86rem",
          color: BRAND.navy,
          mb: 0.7,
          [TINY]: { fontSize: "0.8rem", mb: 0.45 },
        }}
      >
        {label}
      </Typography>
      <TextField
        {...props}
        id={id}
        inputRef={inputRef}
        fullWidth
        error={!!error}
        helperText={
          error ? (
            <>
              <ErrorOutline sx={{ fontSize: 15 }} />
              {error}
            </>
          ) : (
            hint || null
          )
        }
        slotProps={{ input: endAdornment ? { endAdornment } : undefined }}
        sx={fieldSx()}
      />
    </Box>
  );
}

export default function LoginPage() {
  const navigate = useNavigate();

  const rfEmail = useRef();
  const rfPassword = useRef();
  const rsEmail = useRef();

  const [rememberedEmail] = useState(readLastEmail);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [capsOn, setCapsOn] = useState(false);
  const [online, setOnline] = useState(() => (typeof navigator === "undefined" ? true : navigator.onLine));

  const [openResetDialog, setOpenResetDialog] = useState(false);
  const [resetPrefill, setResetPrefill] = useState("");
  const [resetLoading, setResetLoading] = useState(false);
  const [resetError, setResetError] = useState("");
  const [resetSentTo, setResetSentTo] = useState("");

  useEffect(() => {
    const id = setTimeout(() => (rememberedEmail ? rfPassword : rfEmail).current?.focus(), 80);
    return () => clearTimeout(id);
  }, [rememberedEmail]);

  useEffect(() => {
    const html = document.documentElement;
    const { overflow: prevHtmlOverflow } = html.style;
    const { overflow: prevBodyOverflow } = document.body.style;
    html.style.overflow = "hidden";
    document.body.style.overflow = "hidden";
    return () => {
      html.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
    };
  }, []);

  useEffect(() => {
    const up = () => setOnline(true);
    const down = () => setOnline(false);
    window.addEventListener("online", up);
    window.addEventListener("offline", down);
    return () => {
      window.removeEventListener("online", up);
      window.removeEventListener("offline", down);
    };
  }, []);

  useEffect(() => {
    if (!openResetDialog) return undefined;
    const id = setTimeout(() => rsEmail.current?.focus(), 150);
    return () => clearTimeout(id);
  }, [openResetDialog]);

  const clearError = (field) => {
    if (errors[field]) setErrors((e) => ({ ...e, [field]: "" }));
    if (formError) setFormError("");
  };

  const trackCaps = (e) => setCapsOn(!!e.getModifierState?.("CapsLock"));

  const fail = (message) => {
    setFormError(message || "Something went wrong. Try again.");
  };

  const onEmailKeyDown = (e) => {
    if (e.key !== "Enter" || rfPassword.current?.value) return;
    e.preventDefault();
    const email = rfEmail.current?.value?.trim() ?? "";
    if (validateEmail(email)) rfPassword.current?.focus();
    else setErrors({ email: email ? "That doesn't look like an email address" : "Enter your email address" });
  };

  const login = async (e) => {
    e?.preventDefault();
    if (loading || success) return;
    const email = rfEmail.current?.value?.toLowerCase().trim() ?? "";
    const password = rfPassword.current?.value ?? "";

    const next = {};
    if (!email) next.email = "Enter your email address";
    else if (!validateEmail(email)) next.email = "That doesn't look like an email address";
    if (!password) next.password = "Enter your password";
    setErrors(next);
    setFormError("");
    if (next.email) return rfEmail.current?.focus();
    if (next.password) return rfPassword.current?.focus();

    setLoading(true);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await response.json().catch(() => ({}));
      const authed = data.user || data.data?.user;
      const token = data.token || data.data?.token;

      if (!response.ok || !(data.success && authed && token)) {
        fail(
          data.message ||
            data.error ||
            (response.status >= 500 ? "The server isn't responding right now. Try again in a moment." : "Incorrect email or password.")
        );
        rfPassword.current?.select();
        return;
      }
      if (authed.role !== "admin" || ADMIN_PORTAL_LOGIN_BLOCKED_ROLES.includes(authed.role)) {
        fail("This portal is for LODIT admin and operations staff.");
        return;
      }
      savePortalSession(authed, token);
      try {
        const { armAdminIdleTimer } = await import("../auth/sessionSecurity");
        armAdminIdleTimer();
      } catch {
        /* idle arm is best-effort */
      }
      try {
        localStorage.setItem(LAST_EMAIL_KEY, email);
      } catch {
        /* remembering the email is a convenience only */
      }
      setSuccess(true);
      setTimeout(() => navigate(homeForRole(authed.role), { replace: true }), SUCCESS_PAUSE_MS);
    } catch (err) {
      const msg = String(err?.message || "");
      if (!navigator.onLine) {
        fail("You're offline. Reconnect and try again.");
      } else if (/invalid admin portal role/i.test(msg)) {
        fail("This account can't sign in to the admin portal.");
      } else if (/failed to fetch|networkerror|load failed/i.test(msg)) {
        fail("Can't reach the server. Check your connection and try again.");
      } else {
        fail(msg || "Can't reach the server. Check your connection and try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  const openReset = () => {
    const typed = rfEmail.current?.value?.trim() ?? "";
    setResetPrefill(validateEmail(typed) ? typed : "");
    setResetError("");
    setResetSentTo("");
    setOpenResetDialog(true);
  };

  const closeReset = () => {
    if (!resetLoading) setOpenResetDialog(false);
  };

  const reset = async (e) => {
    e?.preventDefault();
    const email = rsEmail.current?.value?.toLowerCase().trim() ?? "";
    if (!validateEmail(email)) {
      setResetError(email ? "That doesn't look like an email address" : "Enter your email address");
      rsEmail.current?.focus();
      return;
    }
    setResetError("");
    setResetLoading(true);
    try {
      const response = await fetch("/api/auth/forgot", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await response.json().catch(() => ({}));
      if (response.ok && data.success !== false) setResetSentTo(email);
      else setResetError(data.error || data.message || "We couldn't send the password. Try again.");
    } catch {
      setResetError("Can't reach the server. Check your connection and try again.");
    } finally {
      setResetLoading(false);
    }
  };

  const primaryBtnSx = {
    fontFamily: fontBody,
    background: BRAND.gold,
    color: BRAND.white,
    fontWeight: 700,
    fontSize: "0.95rem",
    letterSpacing: "0.01em",
    borderRadius: "8px",
    textTransform: "none",
    boxShadow: "none",
    transition: "background-color 0.2s ease",
    "&:hover": {
      background: "#d94c18",
      boxShadow: "none",
    },
    "&:focus-visible": { outline: `3px solid ${BRAND.goldMuted}`, outlineOffset: 2 },
    "&.Mui-disabled": {
      background: BRAND.gold,
      color: BRAND.white,
      opacity: 0.75,
    },
  };

  const successBtnSx = {
    "&.Mui-disabled": {
      background: "#15803d",
      color: "#fff",
      opacity: 1,
      boxShadow: "none",
    },
  };

  const linkBtnSx = {
    fontFamily: fontBody,
    fontSize: "0.84rem",
    border: "none",
    background: "none",
    cursor: "pointer",
    color: BRAND.gold,
    fontWeight: 700,
    px: 0,
    py: 0.25,
    borderRadius: "6px",
    transition: "color 0.2s, opacity 0.2s",
    "&:hover": { color: "#c4471a", opacity: 0.92 },
    "&:focus-visible": { outline: `2px solid ${BRAND.gold}`, outlineOffset: 2 },
  };

  return (
      <Box
        sx={{
          position: "relative",
          height: "100dvh",
          maxHeight: "100dvh",
          width: "100%",
          overflow: "hidden",
          fontFamily: fontBody,
          bgcolor: "#6d6758",
          display: "flex",
          alignItems: "center",
          justifyContent: { xs: "center", md: "flex-end" },
          boxSizing: "border-box",
          px: { xs: 2, sm: 3.5, md: 6, lg: 8 },
          py: { xs: 2.5, sm: 3.5 },
          [SHORT]: { py: 2, px: 2 },
          [TINY]: { py: 1.5, px: 1.5 },
        }}
      >
        {/* Full-bleed aerial dump-truck photo */}
        <Box
          aria-hidden
          sx={{
            position: "absolute",
            inset: 0,
            zIndex: 0,
            overflow: "hidden",
          }}
        >
          <Box
            component="img"
            src={HERO_PHOTO_SRC}
            alt=""
            sx={{
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
              objectFit: "cover",
              objectPosition: "center",
              display: "block",
            }}
          />
        </Box>

        {/* Right-side login card */}
        <Box
          sx={{
            position: "relative",
            zIndex: 2,
            width: "100%",
            maxWidth: { xs: 400, sm: 420 },
            maxHeight: "100%",
            minHeight: 0,
            flex: "0 1 auto",
            alignSelf: "center",
            display: "flex",
            flexDirection: "column",
            boxSizing: "border-box",
            px: { xs: 2.75, sm: 4 },
            pt: { xs: 3.25, sm: 4 },
            pb: { xs: 3, sm: 3.75 },
            borderRadius: { xs: "20px", sm: "24px" },
            bgcolor: CARD_BG,
            border: "1px solid rgba(255, 255, 255, 0.55)",
            boxShadow: "0 28px 64px -24px rgba(6, 20, 40, 0.55)",
            overflow: "hidden",
            [SHORT]: { px: 2.5, pt: 2.35, pb: 2.25, borderRadius: "20px" },
            [TINY]: { px: 2.15, pt: 1.75, pb: 1.6, borderRadius: "18px" },
          }}
        >
          <Box
            sx={{
              mb: { xs: 2.5, sm: 3 },
              flexShrink: 0,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              [SHORT]: { mb: 2 },
              [TINY]: { mb: 1.5 },
            }}
          >
            <Box
              component="img"
              src={LOGO_SRC}
              alt="LODIT"
              sx={{
                height: { xs: 36, sm: 40 },
                width: "auto",
                maxWidth: { xs: 140, sm: 156 },
                objectFit: "contain",
                display: "block",
                mb: { xs: 1.75, sm: 2.25 },
              [SHORT]: { height: 32, mb: 1.4 },
              [TINY]: { height: 26, mb: 0.75 },
              }}
            />
            <Typography
              component="h1"
              sx={{
                fontFamily: fontDisplay,
                fontWeight: 700,
                fontSize: { xs: "1.85rem", sm: "2.05rem" },
                letterSpacing: "-0.02em",
                lineHeight: 1.15,
                color: "#1A140F",
                textAlign: "center",
                [SHORT]: { fontSize: "1.65rem" },
                [TINY]: { fontSize: "1.45rem" },
              }}
            >
              Welcome Back
            </Typography>
            <Typography
              sx={{
                fontFamily: fontBody,
                color: "rgba(26, 20, 15, 0.62)",
                fontSize: { xs: "0.86rem", sm: "0.9rem" },
                lineHeight: 1.45,
                mt: 0.7,
                textAlign: "center",
                [SHORT]: { fontSize: "0.82rem", mt: 0.5 },
                [TINY]: { display: "none" },
              }}
            >
              Sign in with your workspace credentials
            </Typography>
          </Box>

          <Box
            component="form"
            noValidate
            onSubmit={login}
            sx={{
              display: "flex",
              flexDirection: "column",
              gap: { xs: 1.65, sm: 1.85 },
              [SHORT]: { gap: 1.4 },
              [TINY]: { gap: 1.15 },
            }}
          >
            <LabeledField
              id="admin-login-email"
              inputRef={rfEmail}
              type="email"
              name="email"
              label="Email"
              placeholder="Enter Your Email"
              autoComplete="username"
              defaultValue={rememberedEmail}
              error={errors.email}
              onChange={() => clearError("email")}
              onKeyDown={onEmailKeyDown}
            />

            <Box>
              <LabeledField
                id="admin-login-password"
                inputRef={rfPassword}
                type={showPassword ? "text" : "password"}
                name="password"
                label="Password"
                placeholder="Enter Your Password"
                autoComplete="current-password"
                error={errors.password}
                hint={
                  capsOn ? (
                    <Box component="span" sx={{ display: "inline-flex", alignItems: "center", gap: 0.5, color: "#b45309", fontWeight: 700 }}>
                      <KeyboardCapslock sx={{ fontSize: 16 }} />
                      Caps Lock is on
                    </Box>
                  ) : null
                }
                onChange={() => clearError("password")}
                onKeyDown={trackCaps}
                onKeyUp={trackCaps}
                onBlur={() => setCapsOn(false)}
                endAdornment={
                  <InputAdornment position="end">
                    <IconButton
                      onClick={() => setShowPassword((v) => !v)}
                      edge="end"
                      size="small"
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      sx={{ color: BRAND.inkSoft, mr: 0.15, "&:hover": { color: BRAND.gold, bgcolor: BRAND.accentWash } }}
                    >
                      {showPassword ? <VisibilityOff fontSize="small" /> : <Visibility fontSize="small" />}
                    </IconButton>
                  </InputAdornment>
                }
              />
              <Box sx={{ display: "flex", justifyContent: "flex-start", mt: 1 }}>
                <Typography component="button" type="button" onClick={openReset} sx={linkBtnSx}>
                  Forgot Password?
                </Typography>
              </Box>
            </Box>

            <Button
              type="submit"
              fullWidth
              variant="contained"
              disabled={loading || success}
              startIcon={loading ? <CircularProgress size={16} color="inherit" /> : null}
              sx={{
                ...primaryBtnSx,
                ...(success ? successBtnSx : null),
                py: { xs: 1.25, sm: 1.35 },
                mt: 0.35,
                minHeight: 46,
                [SHORT]: { py: 1.15, minHeight: 44 },
                [TINY]: { py: 1.05, minHeight: 42 },
              }}
            >
              {success ? "Signed in" : loading ? "Signing in…" : "Log in"}
            </Button>

            <Typography
              sx={{
                fontFamily: fontBody,
                fontSize: "0.8rem",
                color: "rgba(26, 20, 15, 0.55)",
                textAlign: "center",
                mt: 0.25,
                [SHORT]: { fontSize: "0.76rem" },
                [TINY]: { display: "none" },
              }}
            >
              Need access? Ask a LODIT administrator.
            </Typography>
          </Box>
        </Box>

        {/* Reset dialog — same card language as the login panel */}
        <Dialog
          open={openResetDialog}
          onClose={closeReset}
          maxWidth="xs"
          fullWidth
          slotProps={{
            backdrop: {
              sx: {
                bgcolor: "rgba(6, 20, 40, 0.5)",
                backdropFilter: "blur(8px)",
                WebkitBackdropFilter: "blur(8px)",
              },
            },
            paper: {
              className: "lodit-login-reset-dialog",
              sx: {
                position: "relative",
                borderRadius: { xs: "20px", sm: "24px" },
                overflow: "hidden",
                bgcolor: `${CARD_BG} !important`,
                backgroundColor: `${CARD_BG} !important`,
                backgroundImage: "none !important",
                color: `${BRAND.navy} !important`,
                border: "1px solid rgba(255,255,255,0.55)",
                boxShadow: "0 28px 64px -24px rgba(6, 20, 40, 0.55)",
                m: 2,
                maxWidth: { xs: 400, sm: 420 },
              },
            },
          }}
        >
          <IconButton
            onClick={closeReset}
            disabled={resetLoading}
            aria-label="Close"
            sx={{
              position: "absolute",
              top: 12,
              right: 12,
              zIndex: 2,
              width: 36,
              height: 36,
              color: BRAND.inkSoft,
              "&:hover": { bgcolor: BRAND.accentWash, color: BRAND.gold },
            }}
          >
            <Close sx={{ fontSize: 18 }} />
          </IconButton>

          <DialogContent
            sx={{
              px: { xs: 2.75, sm: 4 },
              pt: { xs: 3.25, sm: 3.75 },
              pb: { xs: 3, sm: 3.5 },
            }}
          >
            <Box
              sx={{
                mb: { xs: 2.25, sm: 2.5 },
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
              }}
            >
              <Box
                component="img"
                src={LOGO_SRC}
                alt="LODIT"
                sx={{
                  height: { xs: 34, sm: 38 },
                  width: "auto",
                  maxWidth: { xs: 140, sm: 156 },
                  objectFit: "contain",
                  display: "block",
                  mb: 1.75,
                }}
              />
            </Box>

              {resetSentTo ? (
                <Box sx={{ textAlign: "center" }}>
                  <Typography
                    sx={{
                      fontFamily: fontDisplay,
                      fontWeight: 700,
                      fontSize: { xs: "1.65rem", sm: "1.85rem" },
                      letterSpacing: "-0.02em",
                      lineHeight: 1.15,
                      color: "#1A140F",
                      mb: 1,
                    }}
                  >
                    Check your inbox
                  </Typography>

                  <Typography
                    sx={{
                      fontFamily: fontBody,
                      color: BRAND.inkMuted,
                      fontSize: "0.9rem",
                      lineHeight: 1.5,
                      mb: 2.25,
                      px: 0.5,
                    }}
                  >
                    We sent a new temporary password to{" "}
                    <Box component="span" sx={{ fontWeight: 700, color: BRAND.navy, wordBreak: "break-all" }}>
                      {resetSentTo}
                    </Box>
                    . Use it to sign in, then change it in Settings. Check spam if you don&apos;t see it.
                  </Typography>

                  <Button
                    fullWidth
                    variant="contained"
                    onClick={closeReset}
                    sx={{ ...primaryBtnSx, py: { xs: 1.25, sm: 1.35 }, minHeight: 46 }}
                  >
                    Back to sign in
                  </Button>
                </Box>
              ) : (
                <Box>
                  <Typography
                    sx={{
                      fontFamily: fontDisplay,
                      fontWeight: 700,
                      fontSize: { xs: "1.65rem", sm: "1.85rem" },
                      letterSpacing: "-0.02em",
                      lineHeight: 1.15,
                      color: "#1A140F",
                      mb: 0.85,
                      textAlign: "center",
                    }}
                  >
                    Reset password
                  </Typography>

                  <Typography
                    sx={{
                      fontFamily: fontBody,
                      color: BRAND.inkMuted,
                      fontSize: "0.9rem",
                      lineHeight: 1.5,
                      mb: { xs: 2.25, sm: 2.5 },
                      textAlign: "center",
                      px: 0.5,
                    }}
                  >
                    Enter your registered email and we&apos;ll email you a new temporary password to sign in with.
                  </Typography>

                  <Box
                    component="form"
                    noValidate
                    onSubmit={reset}
                    sx={{ display: "flex", flexDirection: "column", gap: { xs: 1.75, sm: 2 } }}
                  >
                    <LabeledField
                      id="admin-reset-email"
                      inputRef={rsEmail}
                      type="email"
                      label="Email"
                      placeholder="Enter Your Email"
                      autoComplete="email"
                      defaultValue={resetPrefill}
                      error={resetError}
                      onChange={() => resetError && setResetError("")}
                    />

                    <Button
                      type="submit"
                      variant="contained"
                      fullWidth
                      disabled={resetLoading}
                      startIcon={resetLoading ? <CircularProgress size={16} color="inherit" /> : null}
                      sx={{ ...primaryBtnSx, py: { xs: 1.25, sm: 1.35 }, minHeight: 46 }}
                    >
                      {resetLoading ? "Sending…" : "Send new password"}
                    </Button>

                    <Box sx={{ display: "flex", justifyContent: "center", mt: 0.15 }}>
                      <Typography
                        component="button"
                        type="button"
                        onClick={closeReset}
                        disabled={resetLoading}
                        sx={linkBtnSx}
                      >
                        Back to sign in
                      </Typography>
                    </Box>
                  </Box>
                </Box>
              )}
          </DialogContent>
        </Dialog>

        <Snackbar
          open={Boolean(formError) || !online}
          autoHideDuration={online ? 7000 : null}
          onClose={(_, reason) => {
            if (reason === "clickaway") return;
            if (online) setFormError("");
          }}
          anchorOrigin={{ vertical: "top", horizontal: "center" }}
        >
          <Alert
            onClose={online ? () => setFormError("") : undefined}
            severity={!online ? "warning" : "error"}
            variant="filled"
            icon={!online ? <WifiOff /> : <ErrorOutline />}
            sx={{
              width: "100%",
              maxWidth: 440,
              fontFamily: fontBody,
              fontWeight: 600,
              alignItems: "center",
              boxShadow: "0 12px 32px -12px rgba(8, 16, 40, 0.45)",
            }}
          >
            {!online ? "You're offline. You can sign in once your connection is back." : formError}
          </Alert>
        </Snackbar>
      </Box>
  );
}
