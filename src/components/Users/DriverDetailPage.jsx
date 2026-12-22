import React, { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  IconButton,
  Skeleton,
  Stack,
  Tooltip,
  Typography,
} from "@mui/material";
import {
  ArrowBack as ArrowBackIcon,
  Block as SuspendIcon,
  CheckCircle as ActivateIcon,
  Description as DocIcon,
  DirectionsCar as VehicleIcon,
  Email as EmailIcon,
  InsertDriveFile as FileIcon,
  Lock as CloseAccountIcon,
  Person as PersonIcon,
  Phone as PhoneIcon,
  PictureAsPdf as PdfIcon,
  Verified as VerifiedIcon,
  Visibility as ViewIcon,
} from "@mui/icons-material";
import Swal from "sweetalert2";
import { motion } from "framer-motion";
import {
  authJsonHeaders,
  getPortalToken,
  pageShellSx,
  primaryBtnSx,
  primaryDark,
  primaryGreen,
  profileImageSrc,
  accentGold,
  navy,
  textMuted,
  textPrimary,
  textSecondary,
  warmCream,
} from "./usersShared";
import {
  FormSection,
  PremiumDialog,
  RoleBadge,
  UserAvatar,
  UsersHero,
  fadeUp,
} from "./usersUi";

const suspendBtnSx = {
  textTransform: "none",
  fontWeight: 700,
  borderRadius: "12px",
  px: 2.25,
  py: 1.1,
  minHeight: 44,
  bgcolor: "rgba(241,90,34,0.14)",
  color: navy,
  border: "1px solid rgba(241,90,34,0.45)",
  boxShadow: "none",
  "&:hover": {
    bgcolor: "rgba(241,90,34,0.24)",
    borderColor: accentGold,
    boxShadow: "none",
  },
};

const closeBtnSx = {
  textTransform: "none",
  fontWeight: 700,
  borderRadius: "12px",
  px: 2.25,
  py: 1.1,
  minHeight: 44,
  bgcolor: "rgba(155,44,26,0.08)",
  color: "#9B2C1A",
  border: "1px solid rgba(155,44,26,0.28)",
  boxShadow: "none",
  "&:hover": {
    bgcolor: "rgba(155,44,26,0.14)",
    borderColor: "#9B2C1A",
    boxShadow: "none",
  },
};

const ACCOUNT_STATUS_STYLES = {
  active: { label: "Active", bgcolor: "rgba(11,31,58,0.1)", color: primaryDark },
  pending_verification: {
    label: "Pending verification",
    bgcolor: "rgba(241,90,34,0.15)",
    color: navy,
  },
  suspended: { label: "Suspended", bgcolor: "rgba(180,60,40,0.1)", color: "#9B2C1A" },
  closed: { label: "Closed", bgcolor: "rgba(11,31,58,0.08)", color: textSecondary },
};

function accountStatusOf(user) {
  if (user?.account_status) return user.account_status;
  return user?.is_active === false ? "suspended" : "active";
}

function StatusChip({ status }) {
  const style = ACCOUNT_STATUS_STYLES[status] || ACCOUNT_STATUS_STYLES.pending_verification;
  return (
    <Chip
      label={style.label}
      size="small"
      sx={{
        fontWeight: 700,
        fontSize: "0.72rem",
        height: 26,
        bgcolor: style.bgcolor,
        color: style.color,
      }}
    />
  );
}

function VerificationChip({ status }) {
  if (!status) return null;
  const map = {
    verified: { label: "Verified", color: primaryDark, bg: "rgba(11,31,58,0.1)" },
    pending: { label: "Awaiting review", color: navy, bg: "rgba(241,90,34,0.15)" },
    rejected: { label: "Rejected", color: "#9B2C1A", bg: "rgba(180,60,40,0.1)" },
  };
  const style = map[status] || map.pending;
  return (
    <Chip
      label={style.label}
      size="small"
      sx={{
        fontWeight: 700,
        fontSize: "0.72rem",
        height: 26,
        bgcolor: style.bg,
        color: style.color,
      }}
    />
  );
}

function mediaHref(url) {
  if (!url) return null;
  if (url.startsWith("http") || url.startsWith("blob:")) return url;
  if (url.startsWith("/")) return url;
  return `/${url}`;
}

function isPdfUrl(url = "") {
  return /\.pdf($|\?)/i.test(String(url));
}

function formatMoney(value) {
  if (value == null || value === "") return "—";
  const n = Number(value);
  if (Number.isNaN(n)) return String(value);
  return `KES ${n.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
}

function display(value) {
  if (value == null || String(value).trim() === "") return "—";
  return String(value);
}

function documentTypeLabel(type) {
  return String(type || "Document").replace(/_/g, " ");
}

function SkeletonSection({ titleWidth = "36%", rows = 4, children, hideTitle = false }) {
  return (
    <Box
      sx={{
        borderRadius: { xs: "14px", md: "16px" },
        border: "1px solid rgba(11,31,58,0.1)",
        bgcolor: "var(--kd-surface)",
        boxShadow: "0 12px 28px -16px rgba(20,26,58,0.1)",
        overflow: "hidden",
        width: "100%",
      }}
    >
      {!hideTitle ? (
        <Box
          sx={{
            px: { xs: 1.5, sm: 2 },
            py: 1.5,
            borderBottom: "1px solid rgba(11,31,58,0.08)",
            bgcolor: warmCream,
          }}
        >
          <Skeleton variant="text" width={titleWidth} height={22} />
        </Box>
      ) : null}
      <Box sx={{ p: { xs: 1.5, sm: 2 } }}>
        {children || (
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
              gap: 1.25,
            }}
          >
            {Array.from({ length: rows }, (_, i) => (
              <Box
                key={i}
                sx={{
                  p: 1.5,
                  borderRadius: "14px",
                  border: "1px solid rgba(11,31,58,0.1)",
                  bgcolor: "var(--kd-surface)",
                }}
              >
                <Skeleton variant="text" width="34%" height={14} />
                <Skeleton variant="text" width="68%" height={18} sx={{ mt: 0.5 }} />
              </Box>
            ))}
          </Box>
        )}
      </Box>
    </Box>
  );
}

function DriverDetailSkeleton() {
  return (
    <Stack
      spacing={{ xs: 2, sm: 2.5 }}
      sx={{
        pb: { xs: 2.5, sm: 3.5 },
        pt: { xs: 1.5, sm: 2 },
        width: "100%",
        maxWidth: "100%",
        minWidth: 0,
        px: { xs: 1, sm: 1.25, md: 1.5 },
        boxSizing: "border-box",
      }}
    >
      <SkeletonSection hideTitle>
        <Stack
          direction={{ xs: "column", md: "row" }}
          spacing={2}
          justifyContent="space-between"
          alignItems={{ xs: "stretch", md: "center" }}
        >
          <Stack direction="row" spacing={1.5} alignItems="center" sx={{ minWidth: 0, flex: 1 }}>
            <Skeleton variant="circular" width={64} height={64} />
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Skeleton variant="text" width="48%" height={22} />
              <Stack direction="row" spacing={0.75} sx={{ mt: 0.75 }}>
                <Skeleton variant="rounded" width={72} height={26} sx={{ borderRadius: "8px" }} />
                <Skeleton variant="rounded" width={64} height={26} sx={{ borderRadius: "8px" }} />
                <Skeleton variant="rounded" width={96} height={26} sx={{ borderRadius: "8px" }} />
              </Stack>
            </Box>
          </Stack>
          <Stack direction={{ xs: "column", sm: "row" }} spacing={1} sx={{ width: { xs: "100%", md: "auto" } }}>
            <Skeleton variant="rounded" height={44} sx={{ borderRadius: "12px", width: { xs: "100%", sm: 120 } }} />
            <Skeleton variant="rounded" height={44} sx={{ borderRadius: "12px", width: { xs: "100%", sm: 120 } }} />
          </Stack>
        </Stack>
      </SkeletonSection>

      <SkeletonSection titleWidth="28%">
        <Stack spacing={1}>
          {Array.from({ length: 5 }, (_, i) => (
            <Stack key={i} direction="row" spacing={1.25} alignItems="center">
              <Skeleton variant="circular" width={22} height={22} />
              <Skeleton variant="text" width={`${55 + (i % 3) * 10}%`} height={16} />
            </Stack>
          ))}
        </Stack>
      </SkeletonSection>

      <SkeletonSection titleWidth="32%" rows={6} />
      <SkeletonSection titleWidth="30%" rows={6} />
      <SkeletonSection titleWidth="24%" rows={4} />
      <SkeletonSection titleWidth="42%">
        <Stack spacing={1.25}>
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
              gap: 1.25,
            }}
          >
            {Array.from({ length: 4 }, (_, i) => (
              <Box
                key={i}
                sx={{
                  p: 1.5,
                  borderRadius: "14px",
                  border: "1px solid rgba(11,31,58,0.1)",
                }}
              >
                <Skeleton variant="text" width="40%" height={14} />
                <Skeleton variant="text" width="70%" height={18} sx={{ mt: 0.5 }} />
              </Box>
            ))}
          </Box>
          <Skeleton
            variant="rounded"
            height={160}
            sx={{ borderRadius: "14px", width: { xs: "100%", sm: 280 } }}
          />
        </Stack>
      </SkeletonSection>
    </Stack>
  );
}

async function promptReason({ title, confirmText, placeholder }) {
  const result = await Swal.fire({
    title,
    input: "textarea",
    inputLabel: "Reason (required)",
    inputPlaceholder: placeholder || "Explain why this action is needed…",
    inputAttributes: { "aria-label": "Reason" },
    showCancelButton: true,
    confirmButtonColor: primaryGreen,
    cancelButtonColor: "#78716C",
    confirmButtonText: confirmText,
    inputValidator: (value) => {
      if (!value || String(value).trim().length < 3) {
        return "Please enter a reason of at least 3 characters.";
      }
      return null;
    },
  });
  if (!result.isConfirmed) return null;
  return String(result.value).trim();
}

function FieldTile({ label, value, icon }) {
  return (
    <Box
      sx={{
        display: "flex",
        gap: 1.25,
        alignItems: "flex-start",
        p: { xs: 1.25, sm: 1.5 },
        borderRadius: "14px",
        bgcolor: "var(--kd-surface)",
        border: "1px solid rgba(11,31,58,0.12)",
        minWidth: 0,
        width: "100%",
        boxSizing: "border-box",
      }}
    >
      {icon ? (
        <Box sx={{ color: primaryGreen, mt: 0.15, flexShrink: 0, "& svg": { fontSize: "1.05rem" } }}>
          {icon}
        </Box>
      ) : null}
      <Box sx={{ minWidth: 0, flex: 1 }}>
        <Typography
          sx={{
            fontSize: "0.65rem",
            fontWeight: 700,
            color: textMuted,
            textTransform: "uppercase",
            letterSpacing: "0.08em",
            lineHeight: 1.2,
          }}
        >
          {label}
        </Typography>
        <Typography
          sx={{
            fontWeight: 600,
            fontSize: "0.9rem",
            color: textPrimary,
            mt: 0.35,
            wordBreak: "break-word",
            lineHeight: 1.4,
          }}
        >
          {display(value)}
        </Typography>
      </Box>
    </Box>
  );
}

function InfoGrid({ items }) {
  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: {
          xs: "1fr",
          sm: "repeat(2, minmax(0, 1fr))",
        },
        gap: { xs: 1.25, sm: 1.5 },
        width: "100%",
        minWidth: 0,
      }}
    >
      {items.map((item) => (
        <FieldTile key={item.label} label={item.label} value={item.value} icon={item.icon} />
      ))}
    </Box>
  );
}

function SectionTitle({ children }) {
  return (
    <Typography
      sx={{
        fontWeight: 800,
        fontSize: { xs: "0.82rem", sm: "0.88rem" },
        color: textPrimary,
        mb: 1,
        letterSpacing: "-0.01em",
      }}
    >
      {children}
    </Typography>
  );
}

function SetupChecklist({ setup, hasBusiness }) {
  if (!setup) return null;
  const items = [
    { key: "has_profile_photo", label: "1. Photo" },
    { key: "has_driver_profile", label: "2. License" },
    { key: "has_business", label: "3. Business" },
    { key: "has_vehicle", label: "4. Vehicle" },
    { key: "has_cost_profile", label: "5. Costs" },
    { key: "has_vehicle_image", label: "6. Image" },
    { key: "has_vehicle_documents", label: "7. Docs" },
  ];
  const flags = { ...setup, has_business: Boolean(hasBusiness) };
  return (
    <Stack spacing={1}>
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "repeat(2, minmax(0, 1fr))",
            sm: "repeat(4, minmax(0, 1fr))",
            md: "repeat(7, minmax(0, 1fr))",
          },
          gap: 0.75,
        }}
      >
        {items.map((item) => {
          const ok = Boolean(flags[item.key]);
          return (
            <Chip
              key={item.key}
              size="small"
              label={item.label}
              sx={{
                width: "100%",
                justifyContent: "center",
                fontWeight: 700,
                fontSize: "0.68rem",
                height: 28,
                bgcolor: ok ? "rgba(11,31,58,0.1)" : "rgba(11,31,58,0.06)",
                color: ok ? primaryDark : textMuted,
              }}
            />
          );
        })}
      </Box>
      <Typography sx={{ fontSize: "0.8rem", color: textSecondary }}>
        {setup.setup_complete
          ? "Setup is complete — ready for activation."
          : "Setup incomplete — activate only after uploads and vehicle details are ready."}
      </Typography>
    </Stack>
  );
}

export default function DriverDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [driver, setDriver] = useState(null);
  const [setup, setSetup] = useState(null);
  const [actionBusy, setActionBusy] = useState(false);
  const [previewDoc, setPreviewDoc] = useState(null);
  const [previewImage, setPreviewImage] = useState(null);

  const goBack = () => navigate("/users?role=driver");

  const loadDriver = useCallback(async () => {
    const token = getPortalToken();
    if (!token) {
      setError("Please sign in again.");
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/drivers/${id}`, {
        method: "GET",
        headers: authJsonHeaders(token),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Driver not found");
      }
      setDriver(data.data || null);
      setSetup(data.setup || null);
    } catch (e) {
      setError(e.message || "Failed to load driver");
      setDriver(null);
      setSetup(null);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadDriver();
  }, [loadDriver]);

  const patchAccountStatus = async (accountStatus, reason) => {
    const token = getPortalToken();
    if (!token || !driver) return;
    setActionBusy(true);
    try {
      const res = await fetch(`/api/users/${driver.id}/account-status`, {
        method: "PATCH",
        headers: authJsonHeaders(token),
        body: JSON.stringify({ account_status: accountStatus, reason: reason || undefined }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Could not update account status");
      }
      await loadDriver();
      Swal.fire({
        icon: "success",
        title: data.message || "Updated",
        timer: 1600,
        showConfirmButton: false,
        confirmButtonColor: primaryGreen,
      });
    } catch (e) {
      Swal.fire({ icon: "error", title: "Error", text: e.message, confirmButtonColor: primaryGreen });
    } finally {
      setActionBusy(false);
    }
  };

  const handleSuspend = async () => {
    const reason = await promptReason({
      title: `Suspend ${driver.full_name}?`,
      confirmText: "Suspend",
      placeholder: "Reason for suspension…",
    });
    if (!reason) return;
    await patchAccountStatus("suspended", reason);
  };

  const handleClose = async () => {
    const reason = await promptReason({
      title: `Close ${driver.full_name}?`,
      confirmText: "Close account",
      placeholder: "Reason for closing this account…",
    });
    if (!reason) return;
    await patchAccountStatus("closed", reason);
  };

  const handleReactivate = async () => {
    const result = await Swal.fire({
      title: "Reactivate account?",
      text: `Restore "${driver.full_name}" to active status.`,
      icon: "question",
      showCancelButton: true,
      confirmButtonColor: primaryGreen,
      cancelButtonColor: "#78716C",
      confirmButtonText: "Reactivate",
    });
    if (!result.isConfirmed) return;
    await patchAccountStatus("active");
  };

  const handleActivate = async () => {
    const token = getPortalToken();
    if (!token || !driver) return;
    const result = await Swal.fire({
      title: "Activate driver?",
      text: "Confirm you have reviewed the uploaded documents and vehicle setup.",
      icon: "question",
      showCancelButton: true,
      confirmButtonColor: primaryGreen,
      cancelButtonColor: "#78716C",
      confirmButtonText: "Activate",
    });
    if (!result.isConfirmed) return;

    setActionBusy(true);
    try {
      const res = await fetch(`/api/drivers/${driver.id}/verification`, {
        method: "PATCH",
        headers: authJsonHeaders(token),
        body: JSON.stringify({ verification_status: "verified" }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Could not activate driver");
      }
      await loadDriver();
      Swal.fire({
        icon: "success",
        title: data.message || "Driver activated",
        timer: 1600,
        showConfirmButton: false,
        confirmButtonColor: primaryGreen,
      });
    } catch (e) {
      Swal.fire({ icon: "error", title: "Error", text: e.message, confirmButtonColor: primaryGreen });
    } finally {
      setActionBusy(false);
    }
  };

  const profile = driver?.driver_profile;
  const transporter = profile?.transporter || driver?.owned_transporters?.[0] || null;
  const vehicles = (driver?.owned_transporters || []).flatMap((t) => t.vehicles || []);
  const status = accountStatusOf(driver);
  const verification = profile?.verification_status;
  const canModerate = status !== "suspended" && status !== "closed";
  const previewHref = previewDoc ? mediaHref(previewDoc.document_url || previewDoc.file_url) : null;
  const profilePhotoSrc = profileImageSrc(driver) || mediaHref(driver?.profile_image_url);
  const hasBusinessDetails = Boolean(
    profile?.emergency_contact_name ||
      profile?.emergency_contact_phone ||
      transporter?.legal_name ||
      transporter?.display_name ||
      transporter?.registration_number ||
      transporter?.tax_pin
  );

  const actionButtons = (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: {
          xs: "1fr",
          sm: canModerate && verification !== "verified" ? "1fr 1fr" : "1fr 1fr",
          md: "auto",
        },
        gridAutoFlow: { md: "column" },
        gap: 1.25,
        width: { xs: "100%", md: "auto" },
        alignItems: "stretch",
      }}
    >
      {(status === "suspended" || status === "closed") && (
        <Button
          variant="contained"
          disabled={actionBusy}
          startIcon={actionBusy ? <CircularProgress size={14} color="inherit" /> : <ActivateIcon />}
          onClick={handleReactivate}
          sx={{ ...primaryBtnSx, minHeight: 44, width: { xs: "100%", md: "auto" } }}
        >
          Reactivate
        </Button>
      )}
      {canModerate && verification !== "verified" && (
        <Button
          variant="contained"
          disabled={actionBusy || (setup && !setup.setup_complete)}
          startIcon={actionBusy ? <CircularProgress size={14} color="inherit" /> : <VerifiedIcon />}
          onClick={handleActivate}
          sx={{
            ...primaryBtnSx,
            minHeight: 44,
            width: { xs: "100%", md: "auto" },
            gridColumn: { xs: "1 / -1", sm: "1 / -1", md: "auto" },
            bgcolor: accentGold,
            color: navy,
            "&:hover": { bgcolor: "#b8972f" },
          }}
        >
          Activate driver
        </Button>
      )}
      {canModerate && (
        <>
          <Button
            disabled={actionBusy}
            startIcon={<SuspendIcon />}
            onClick={handleSuspend}
            sx={{ ...suspendBtnSx, width: { xs: "100%", md: "auto" } }}
          >
            Suspend
          </Button>
          <Button
            disabled={actionBusy}
            startIcon={<CloseAccountIcon />}
            onClick={handleClose}
            sx={{ ...closeBtnSx, width: { xs: "100%", md: "auto" } }}
          >
            Close account
          </Button>
        </>
      )}
    </Box>
  );

  return (
    <Box
      sx={{
        ...pageShellSx,
        overflowX: "hidden",
        width: "100%",
        maxWidth: "100%",
        px: 0,
        pt: 0,
        pb: 0,
        mx: 0,
      }}
    >
      <Box
        sx={{
          width: "100%",
          px: { xs: 1, sm: 1.25, md: 1.5 },
          pt: 0,
          pb: 0,
          boxSizing: "border-box",
        }}
      >
        <UsersHero
          title={driver?.full_name || "Driver details"}
          subtitle="Details captured in driver setup"
          icon={<VehicleIcon sx={{ fontSize: 22, color: "#fff" }} />}
          keepActionsInline
          sx={{
            borderRadius: "16px",
            mb: 0,
            width: "100%",
            px: { xs: 1.5, sm: 1.75 },
            py: { xs: 1.5, sm: 1.75 },
          }}
          actions={
            <Tooltip title="Back to drivers">
              <IconButton
                onClick={goBack}
                aria-label="Back to drivers"
                sx={{
                  color: "#fff",
                  bgcolor: "rgba(255,255,255,0.15)",
                  border: "1px solid rgba(255,255,255,0.22)",
                  "&:hover": { bgcolor: "rgba(255,255,255,0.28)" },
                  flexShrink: 0,
                }}
              >
                <ArrowBackIcon />
              </IconButton>
            </Tooltip>
          }
        />
      </Box>

      {loading ? (
        <DriverDetailSkeleton />
      ) : error ? (
        <Box sx={{ px: { xs: 1, sm: 1.25, md: 1.5 }, py: 2, width: "100%", boxSizing: "border-box" }}>
          <Alert severity="error" sx={{ borderRadius: "12px" }} action={<Button onClick={goBack}>Back</Button>}>
            {error}
          </Alert>
        </Box>
      ) : (
        <Stack
          spacing={{ xs: 2, sm: 2.5 }}
          component={motion.div}
          variants={fadeUp}
          custom={0}
          initial="hidden"
          animate="visible"
          sx={{
            pb: { xs: 2.5, sm: 3.5 },
            pt: { xs: 1.5, sm: 2 },
            width: "100%",
            maxWidth: "100%",
            mx: 0,
            minWidth: 0,
            px: { xs: 1, sm: 1.25, md: 1.5 },
            boxSizing: "border-box",
          }}
        >
          <FormSection sx={{ borderRadius: { xs: "14px", md: "16px" }, width: "100%" }}>
            <Stack
              direction={{ xs: "column", md: "row" }}
              spacing={{ xs: 2, md: 2.5 }}
              alignItems={{ xs: "stretch", md: "flex-start" }}
              justifyContent="space-between"
            >
              <Stack direction="row" spacing={1.5} alignItems="center" sx={{ minWidth: 0 }}>
                <UserAvatar
                  name={driver.full_name}
                  role="driver"
                  src={profileImageSrc(driver) || driver}
                  size={64}
                />
                <Box sx={{ minWidth: 0 }}>
                  <Typography
                    sx={{
                      fontWeight: 800,
                      fontSize: { xs: "1rem", sm: "1.1rem" },
                      color: textPrimary,
                      lineHeight: 1.25,
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {driver.full_name}
                  </Typography>
                  <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap sx={{ mt: 0.75 }}>
                    <RoleBadge role="driver" />
                    <StatusChip status={status} />
                    <VerificationChip status={verification} />
                  </Stack>
                  {driver.status_reason ? (
                    <Typography sx={{ fontSize: "0.78rem", color: "#9B2C1A", mt: 0.75 }}>
                      Reason: {driver.status_reason}
                    </Typography>
                  ) : null}
                </Box>
              </Stack>
              {actionButtons}
            </Stack>
          </FormSection>

          <FormSection title="Setup checklist">
            <SetupChecklist setup={setup} hasBusiness={hasBusinessDetails} />
          </FormSection>

          <Stack spacing={{ xs: 2, sm: 2.5 }} sx={{ width: "100%", minWidth: 0 }}>
            <FormSection title="1. Profile photo">
              {profilePhotoSrc ? (
                <Box
                  onClick={() =>
                    setPreviewImage({
                      src: profilePhotoSrc,
                      title: `${driver.full_name} profile photo`,
                    })
                  }
                  sx={{
                    width: { xs: 120, sm: 140 },
                    height: { xs: 120, sm: 140 },
                    borderRadius: "16px",
                    overflow: "hidden",
                    border: "1px solid rgba(11,31,58,0.14)",
                    cursor: "pointer",
                    bgcolor: "var(--kd-surface)",
                  }}
                >
                  <Box
                    component="img"
                    src={profilePhotoSrc}
                    alt={`${driver.full_name} profile`}
                    sx={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
                  />
                </Box>
              ) : (
                <Typography sx={{ fontSize: "0.85rem", color: textMuted }}>
                  No profile photo uploaded
                </Typography>
              )}
            </FormSection>

            <FormSection title="Account">
              <InfoGrid
                items={[
                  { label: "Full name", value: driver.full_name, icon: <PersonIcon fontSize="small" /> },
                  { label: "Email", value: driver.email, icon: <EmailIcon fontSize="small" /> },
                  { label: "Phone", value: driver.phone, icon: <PhoneIcon fontSize="small" /> },
                ]}
              />
            </FormSection>

            <FormSection title="2. License & identity">
              {profile ? (
                <InfoGrid
                  items={[
                    { label: "License number", value: profile.license_number },
                    { label: "License class", value: profile.license_class },
                    { label: "License expiry", value: profile.license_expiry_date },
                    {
                      label: "National ID",
                      value: driver.national_id_number || profile.id_number,
                    },
                    {
                      label: "Years experience",
                      value:
                        profile.years_experience != null ? String(profile.years_experience) : null,
                    },
                    {
                      label: "WhatsApp",
                      value: driver.whatsapp_phone,
                      icon: <PhoneIcon fontSize="small" />,
                    },
                    { label: "KRA PIN", value: driver.kra_pin },
                  ]}
                />
              ) : (
                <Alert severity="info" sx={{ borderRadius: "12px" }}>
                  Driver has not completed license setup yet.
                </Alert>
              )}
            </FormSection>

            <FormSection title="3. Contacts & business">
              {hasBusinessDetails || transporter ? (
                <InfoGrid
                  items={[
                    { label: "Emergency contact name", value: profile?.emergency_contact_name },
                    { label: "Emergency contact phone", value: profile?.emergency_contact_phone },
                    { label: "Transporter type", value: transporter?.type },
                    { label: "Transporter legal name", value: transporter?.legal_name },
                    { label: "Transporter display name", value: transporter?.display_name },
                    {
                      label: "Business registration number",
                      value: transporter?.registration_number,
                    },
                    { label: "Tax PIN", value: transporter?.tax_pin },
                    { label: "Support phone", value: transporter?.support_phone },
                    { label: "Support email", value: transporter?.support_email },
                  ]}
                />
              ) : (
                <Alert severity="info" sx={{ borderRadius: "12px" }}>
                  No contacts or business details saved yet.
                </Alert>
              )}
            </FormSection>
          </Stack>

          <FormSection title="4–7. Vehicle, costs, image & documents">
            {vehicles.length === 0 ? (
              <Alert severity="info" sx={{ borderRadius: "12px" }}>
                No vehicles registered yet.
              </Alert>
            ) : (
              <Stack spacing={2.5}>
                {vehicles.map((vehicle) => {
                  const cost = vehicle.cost_profile;
                  const docs = vehicle.documents || [];
                  const imageSrc = mediaHref(vehicle.image_url);
                  return (
                    <Box
                      key={vehicle.id}
                      sx={{
                        p: { xs: 1.5, sm: 2 },
                        borderRadius: { xs: "14px", sm: "16px" },
                        border: "1px solid rgba(11,31,58,0.12)",
                        bgcolor: "rgba(11,31,58,0.03)",
                        minWidth: 0,
                      }}
                    >
                      <Stack
                        direction="row"
                        spacing={1}
                        alignItems="center"
                        flexWrap="wrap"
                        useFlexGap
                        sx={{ mb: 1.5 }}
                      >
                        <VehicleIcon sx={{ color: primaryGreen }} />
                        <Typography
                          sx={{
                            fontWeight: 800,
                            color: textPrimary,
                            fontSize: { xs: "0.95rem", sm: "1.05rem" },
                          }}
                        >
                          {vehicle.registration_number || "Vehicle"}
                        </Typography>
                        {vehicle.vehicle_type?.name || vehicle.vehicle_type?.code ? (
                          <Chip
                            size="small"
                            label={vehicle.vehicle_type.name || vehicle.vehicle_type.code}
                            sx={{ fontWeight: 700, height: 24 }}
                          />
                        ) : null}
                      </Stack>

                      <Stack spacing={2.25} sx={{ minWidth: 0 }}>
                        <Box sx={{ minWidth: 0 }}>
                          <SectionTitle>4. Vehicle details</SectionTitle>
                          <InfoGrid
                            items={[
                              {
                                label: "Vehicle type",
                                value:
                                  vehicle.vehicle_type?.name ||
                                  vehicle.vehicle_type?.code ||
                                  null,
                              },
                              {
                                label: "Registration number",
                                value: vehicle.registration_number,
                              },
                              { label: "Make", value: vehicle.make },
                              { label: "Model", value: vehicle.model },
                              {
                                label: "Year",
                                value: vehicle.year != null ? String(vehicle.year) : null,
                              },
                              { label: "Color", value: vehicle.color },
                              { label: "Fuel type", value: vehicle.fuel_type },
                              {
                                label: "Payload (kg)",
                                value:
                                  vehicle.payload_kg != null ? String(vehicle.payload_kg) : null,
                              },
                              {
                                label: "Cargo volume (m³)",
                                value:
                                  vehicle.cargo_volume_m3 != null
                                    ? String(vehicle.cargo_volume_m3)
                                    : null,
                              },
                            ]}
                          />
                        </Box>

                        <Box sx={{ minWidth: 0 }}>
                          <SectionTitle>6. Vehicle image</SectionTitle>
                          {imageSrc ? (
                            <Box
                              onClick={() =>
                                setPreviewImage({
                                  src: imageSrc,
                                  title: `${vehicle.registration_number} vehicle`,
                                })
                              }
                              sx={{
                                width: "100%",
                                maxWidth: 520,
                                borderRadius: "12px",
                                overflow: "hidden",
                                border: "1px solid rgba(11,31,58,0.12)",
                                bgcolor: "var(--kd-surface)",
                                cursor: "pointer",
                                aspectRatio: "16 / 10",
                              }}
                            >
                              <Box
                                component="img"
                                src={imageSrc}
                                alt={`${vehicle.registration_number} vehicle`}
                                sx={{
                                  width: "100%",
                                  height: "100%",
                                  objectFit: "cover",
                                  display: "block",
                                }}
                              />
                            </Box>
                          ) : (
                            <Typography sx={{ fontSize: "0.8rem", color: textMuted }}>
                              No vehicle image uploaded
                            </Typography>
                          )}
                        </Box>

                        <Box sx={{ minWidth: 0 }}>
                        <SectionTitle>5. Cost profile</SectionTitle>
                        {cost ? (
                          <InfoGrid
                            items={[
                              {
                                label: "Rate per km",
                                value: formatMoney(cost.rate_per_km),
                              },
                              {
                                label: "Loading fee",
                                value: formatMoney(cost.loading_fee),
                              },
                              {
                                label: "Offloading fee",
                                value: formatMoney(cost.offloading_fee),
                              },
                              {
                                label: "Fuel consumption (km/L)",
                                value:
                                  cost.fuel_consumption_km_per_liter != null
                                    ? String(cost.fuel_consumption_km_per_liter)
                                    : null,
                              },
                              {
                                label: "Driver cost / trip",
                                value: formatMoney(cost.driver_cost_per_trip),
                              },
                              {
                                label: "Maintenance / km",
                                value: formatMoney(cost.maintenance_cost_per_km),
                              },
                              { label: "Tyre / km", value: formatMoney(cost.tyre_cost_per_km) },
                              {
                                label: "Depreciation / km",
                                value: formatMoney(cost.depreciation_cost_per_km),
                              },
                              {
                                label: "Target margin %",
                                value:
                                  cost.target_margin_pct != null
                                    ? `${cost.target_margin_pct}%`
                                    : null,
                              },
                              {
                                label: "Min trip charge",
                                value: formatMoney(cost.min_trip_charge),
                              },
                            ]}
                          />
                        ) : (
                          <Typography sx={{ fontSize: "0.8rem", color: textMuted }}>
                            No cost profile saved
                          </Typography>
                        )}
                        </Box>

                        <Box sx={{ minWidth: 0 }}>
                        <SectionTitle>7. Documents</SectionTitle>
                        {docs.length === 0 ? (
                          <Typography sx={{ fontSize: "0.8rem", color: textMuted }}>
                            No documents uploaded
                          </Typography>
                        ) : (
                          <Box
                            sx={{
                              display: "grid",
                              gridTemplateColumns: {
                                xs: "1fr",
                                sm: "repeat(2, minmax(0, 1fr))",
                              },
                              gap: 1.25,
                              minWidth: 0,
                            }}
                          >
                            {docs.map((doc) => {
                              const href = mediaHref(doc.document_url || doc.file_url);
                              const pdf = isPdfUrl(href || "");
                              return (
                                <Box
                                  key={doc.id}
                                  sx={{
                                    p: 1.35,
                                    borderRadius: "12px",
                                    bgcolor: "var(--kd-surface)",
                                    border: "1px solid rgba(11,31,58,0.12)",
                                    display: "flex",
                                    alignItems: "center",
                                    gap: 1.25,
                                    minWidth: 0,
                                    width: "100%",
                                    boxSizing: "border-box",
                                  }}
                                >
                                  <Box
                                    sx={{
                                      width: 40,
                                      height: 40,
                                      borderRadius: "10px",
                                      flexShrink: 0,
                                      display: "grid",
                                      placeItems: "center",
                                      bgcolor: pdf ? "rgba(180,35,24,0.08)" : "rgba(11,31,58,0.08)",
                                      color: pdf ? "#B42318" : primaryGreen,
                                    }}
                                  >
                                    {pdf ? <PdfIcon fontSize="small" /> : <FileIcon fontSize="small" />}
                                  </Box>
                                  <Box sx={{ minWidth: 0, flex: 1 }}>
                                    <Typography
                                      sx={{
                                        fontWeight: 700,
                                        fontSize: "0.85rem",
                                        color: textPrimary,
                                        textTransform: "capitalize",
                                        overflow: "hidden",
                                        textOverflow: "ellipsis",
                                        whiteSpace: "nowrap",
                                      }}
                                    >
                                      {documentTypeLabel(doc.document_type)}
                                    </Typography>
                                    <Typography
                                      sx={{
                                        fontSize: "0.72rem",
                                        color: textSecondary,
                                        overflow: "hidden",
                                        textOverflow: "ellipsis",
                                        whiteSpace: "nowrap",
                                      }}
                                    >
                                      {doc.document_number || "No document number"}
                                      {doc.expires_at ? ` · Expires ${doc.expires_at}` : ""}
                                    </Typography>
                                  </Box>
                                  {href ? (
                                    <Tooltip title="View document">
                                      <IconButton
                                        size="small"
                                        onClick={() => setPreviewDoc(doc)}
                                        aria-label="View document"
                                        sx={{
                                          color: primaryGreen,
                                          bgcolor: "rgba(11,31,58,0.08)",
                                          "&:hover": { bgcolor: "rgba(11,31,58,0.16)" },
                                        }}
                                      >
                                        <ViewIcon fontSize="small" />
                                      </IconButton>
                                    </Tooltip>
                                  ) : null}
                                </Box>
                              );
                            })}
                          </Box>
                        )}
                        </Box>
                      </Stack>
                    </Box>
                  );
                })}
              </Stack>
            )}
          </FormSection>
        </Stack>
      )}

      <PremiumDialog
        open={Boolean(previewDoc)}
        onClose={() => setPreviewDoc(null)}
        title={documentTypeLabel(previewDoc?.document_type)}
        subtitle={
          previewDoc
            ? `${previewDoc.document_number || "No document number"}${
                previewDoc.expires_at ? ` · Expires ${previewDoc.expires_at}` : ""
              }`
            : ""
        }
        icon={<DocIcon />}
        maxWidth="md"
        footer={
          <Button onClick={() => setPreviewDoc(null)} sx={{ textTransform: "none", fontWeight: 700 }}>
            Close
          </Button>
        }
      >
        {previewHref ? (
          isPdfUrl(previewHref) ? (
            <Box
              component="iframe"
              title="Document preview"
              src={previewHref}
              sx={{
                width: "100%",
                height: { xs: "55vh", sm: "65vh" },
                border: "1px solid rgba(11,31,58,0.12)",
                borderRadius: "12px",
                bgcolor: warmCream,
              }}
            />
          ) : (
            <Box
              sx={{
                width: "100%",
                maxHeight: { xs: "55vh", sm: "65vh" },
                overflow: "auto",
                borderRadius: "12px",
                border: "1px solid rgba(11,31,58,0.12)",
                bgcolor: warmCream,
                display: "flex",
                justifyContent: "center",
                p: 1,
              }}
            >
              <Box
                component="img"
                src={previewHref}
                alt={documentTypeLabel(previewDoc?.document_type)}
                sx={{
                  maxWidth: "100%",
                  maxHeight: { xs: "52vh", sm: "62vh" },
                  objectFit: "contain",
                  borderRadius: "8px",
                }}
              />
            </Box>
          )
        ) : (
          <Alert severity="warning" sx={{ borderRadius: "12px" }}>
            Document file is unavailable.
          </Alert>
        )}
      </PremiumDialog>

      <PremiumDialog
        open={Boolean(previewImage)}
        onClose={() => setPreviewImage(null)}
        title={previewImage?.title || "Image"}
        subtitle="Uploaded during setup"
        icon={<ViewIcon />}
        maxWidth="md"
        footer={
          <Button onClick={() => setPreviewImage(null)} sx={{ textTransform: "none", fontWeight: 700 }}>
            Close
          </Button>
        }
      >
        {previewImage?.src ? (
          <Box
            sx={{
              width: "100%",
              maxHeight: { xs: "55vh", sm: "70vh" },
              overflow: "auto",
              borderRadius: "12px",
              border: "1px solid rgba(11,31,58,0.12)",
              bgcolor: warmCream,
              display: "flex",
              justifyContent: "center",
              p: 1,
            }}
          >
            <Box
              component="img"
              src={previewImage.src}
              alt={previewImage.title || "Preview"}
              sx={{
                maxWidth: "100%",
                maxHeight: { xs: "52vh", sm: "66vh" },
                objectFit: "contain",
                borderRadius: "8px",
              }}
            />
          </Box>
        ) : null}
      </PremiumDialog>
    </Box>
  );
}
