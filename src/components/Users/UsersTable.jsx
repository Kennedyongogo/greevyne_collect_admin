import React, { useState, useEffect, useCallback } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  Box,
  Typography,
  Button,
  Chip,
  IconButton,
  Stack,
  CircularProgress,
  Alert,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TablePagination,
  Tooltip,
  TextField,
  InputAdornment,
} from "@mui/material";
import {
  Person as PersonIcon,
  Email as EmailIcon,
  Phone as PhoneIcon,
  Visibility as ViewIcon,
  Visibility,
  VisibilityOff,
  Block as SuspendIcon,
  Lock as CloseAccountIcon,
  Lock as LockIcon,
  CheckCircle as ActivateIcon,
  Verified as VerifiedIcon,
  PersonAdd as PersonAddIcon,
  Delete as DeleteIcon,
  Edit as EditIcon,
  AccessTime as TimeIcon,
  Badge as BadgeIcon,
  OpenInNew as OpenFileIcon,
} from "@mui/icons-material";
import Swal from "sweetalert2";
import {
  ROLE_TABS,
  authJsonHeaders,
  getPortalToken,
  getPortalUser,
  updatePortalUser,
  profileImageSrc,
  primaryGreen,
  primaryDark,
  warmCream,
  textPrimary,
  textSecondary,
  textMuted,
  ghostBtnSx,
  primaryBtnSx,
  inputSx,
  usersListShellSx,
  accentGold,
  navy,
  fontBody,
  editRoleActionLabel,
} from "./usersShared";
import {
  RoleTabs,
  PremiumDialog,
  DetailField,
  UserAvatar,
  RoleBadge,
} from "./usersUi";

const emptyUserForm = () => ({
  full_name: "",
  email: "",
  phone: "",
  password: "",
});

const STATUS_STYLES = {
  active: {
    bgcolor: "rgba(21,128,61,0.12)",
    color: "#15803d",
    border: "rgba(21,128,61,0.22)",
  },
  pending_verification: {
    bgcolor: "rgba(241,90,34,0.15)",
    color: navy,
    border: "rgba(241,90,34,0.35)",
  },
  suspended: {
    bgcolor: "rgba(180,60,40,0.1)",
    color: "#9B2C1A",
    border: "rgba(180,60,40,0.25)",
  },
  closed: {
    bgcolor: "rgba(11,31,58,0.08)",
    color: textSecondary,
    border: "rgba(11,31,58,0.15)",
  },
};

const actionIconSx = {
  width: 34,
  height: 34,
  borderRadius: "10px",
  border: "1px solid rgba(11,31,58,0.1)",
  bgcolor: "var(--kd-surface)",
  "&:hover": { bgcolor: warmCream, borderColor: "rgba(241,90,34,0.35)" },
};

function accountStatusOf(user) {
  const raw = String(user?.account_status || "").trim();
  if (raw && STATUS_STYLES[raw]) return raw;
  if (raw) return raw;
  return user?.is_active === false ? "suspended" : "active";
}

function formatAccountStatus(status) {
  return String(status || "—")
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatWhen(value) {
  if (!value) return "Never";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString();
}

function passwordScore(password) {
  const value = String(password || "");
  let score = 0;
  if (value.length >= 6) score += 1;
  if (value.length >= 10) score += 1;
  if (/[A-Z]/.test(value) && /[a-z]/.test(value)) score += 1;
  if (/\d/.test(value) || /[^A-Za-z0-9]/.test(value)) score += 1;
  return score;
}

function StatusChip({ status }) {
  const style = STATUS_STYLES[status] || STATUS_STYLES.pending_verification;
  return (
    <Chip
      label={formatAccountStatus(status)}
      size="small"
      sx={{
        fontWeight: 700,
        fontSize: "0.7rem",
        height: 24,
        bgcolor: style.bgcolor,
        color: style.color,
        border: `1px solid ${style.border}`,
      }}
    />
  );
}

function PasswordMeter({ password }) {
  const score = passwordScore(password);
  const labels = ["Too short", "Fair", "Good", "Strong"];
  const colors = ["#9B2C1A", "#F15A22", "#1d4ed8", "#15803d"];
  if (!password) return null;
  return (
    <Box>
      <Stack direction="row" spacing={0.6} sx={{ mb: 0.6 }}>
        {[0, 1, 2, 3].map((idx) => (
          <Box
            key={idx}
            sx={{
              flex: 1,
              height: 6,
              borderRadius: 99,
              bgcolor: idx < score ? colors[Math.max(score - 1, 0)] : "rgba(11,31,58,0.08)",
            }}
          />
        ))}
      </Stack>
      <Typography sx={{ fontFamily: fontBody, fontSize: "0.72rem", fontWeight: 700, color: textSecondary }}>
        Password strength: {labels[Math.max(score - 1, 0)]}
      </Typography>
    </Box>
  );
}

function UserFormFields({
  form,
  onChange,
  showPassword,
  onTogglePassword,
  passwordRequired,
  passwordHint,
  autoCompletePrefix = "lodit-user",
}) {
  return (
    <Box
      component="form"
      autoComplete="off"
      onSubmit={(e) => e.preventDefault()}
      sx={{
        display: "grid",
        gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
        gap: 1.35,
      }}
    >
      <TextField
        label="Full name"
        fullWidth
        required
        autoComplete="off"
        name={`${autoCompletePrefix}-name`}
        value={form.full_name}
        onChange={(e) => onChange("full_name", e.target.value)}
        InputProps={{
          startAdornment: (
            <InputAdornment position="start">
              <PersonIcon sx={{ color: primaryGreen, fontSize: 20 }} />
            </InputAdornment>
          ),
        }}
        sx={inputSx}
      />
      <TextField
        label="Email address"
        type="email"
        fullWidth
        required
        autoComplete="off"
        name={`${autoCompletePrefix}-email`}
        value={form.email}
        onChange={(e) => onChange("email", e.target.value)}
        InputProps={{
          startAdornment: (
            <InputAdornment position="start">
              <EmailIcon sx={{ color: primaryGreen, fontSize: 20 }} />
            </InputAdornment>
          ),
        }}
        sx={inputSx}
      />
      <TextField
        label="Phone"
        fullWidth
        autoComplete="off"
        name={`${autoCompletePrefix}-phone`}
        value={form.phone}
        onChange={(e) => onChange("phone", e.target.value)}
        helperText="Optional"
        sx={{ ...inputSx, gridColumn: passwordRequired ? undefined : { sm: "1 / -1" } }}
        InputProps={{
          startAdornment: (
            <InputAdornment position="start">
              <PhoneIcon sx={{ color: primaryGreen, fontSize: 20 }} />
            </InputAdornment>
          ),
        }}
      />
      {passwordRequired ? (
        <TextField
          label="Password"
          type={showPassword ? "text" : "password"}
          fullWidth
          required
          autoComplete="new-password"
          name={`${autoCompletePrefix}-password`}
          value={form.password}
          onChange={(e) => onChange("password", e.target.value)}
          helperText={passwordHint || "At least 6 characters"}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <LockIcon sx={{ color: primaryGreen, fontSize: 20 }} />
              </InputAdornment>
            ),
            endAdornment: (
              <InputAdornment position="end">
                <IconButton
                  edge="end"
                  onClick={onTogglePassword}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  size="small"
                >
                  {showPassword ? <VisibilityOff fontSize="small" /> : <Visibility fontSize="small" />}
                </IconButton>
              </InputAdornment>
            ),
          }}
          sx={inputSx}
        />
      ) : null}
      {passwordRequired && form.password ? (
        <Box sx={{ gridColumn: { sm: "1 / -1" } }}>
          <PasswordMeter password={form.password} />
        </Box>
      ) : null}
    </Box>
  );
}

function UsersTableSkeletonRows({ count = 8 }) {
  return Array.from({ length: count }, (_, idx) => (
    <TableRow key={`skeleton-${idx}`} sx={{ "& td": { borderColor: "rgba(11,31,58,0.06)", py: 1.15 } }}>
      <TableCell>
        <Skeleton variant="text" width={18} height={18} sx={{ mx: "auto" }} />
      </TableCell>
      <TableCell>
        <Stack direction="row" spacing={1.25} alignItems="center">
          <Skeleton variant="circular" width={40} height={40} />
          <Box sx={{ minWidth: 0, flex: 1 }}>
            <Skeleton variant="text" width="48%" height={16} />
            <Skeleton variant="text" width="64%" height={14} />
          </Box>
        </Stack>
      </TableCell>
      <TableCell>
        <Skeleton variant="rounded" width={72} height={24} sx={{ borderRadius: "8px" }} />
      </TableCell>
      <TableCell>
        <Skeleton variant="rounded" width={64} height={24} sx={{ borderRadius: "8px" }} />
      </TableCell>
      <TableCell align="right">
        <Stack direction="row" spacing={0.75} justifyContent="flex-end">
          <Skeleton variant="rounded" width={34} height={34} sx={{ borderRadius: "10px" }} />
          <Skeleton variant="rounded" width={34} height={34} sx={{ borderRadius: "10px" }} />
          <Skeleton variant="rounded" width={34} height={34} sx={{ borderRadius: "10px" }} />
        </Stack>
      </TableCell>
    </TableRow>
  ));
}

function UsersCardSkeletonList({ count = 6 }) {
  return (
    <Stack spacing={1.25} sx={{ p: { xs: 1.25, sm: 1.5 } }}>
      {Array.from({ length: count }, (_, idx) => (
        <Box
          key={`card-skeleton-${idx}`}
          sx={{
            p: 1.5,
            borderRadius: "18px",
            border: "1px solid rgba(11,31,58,0.1)",
            bgcolor: "var(--kd-surface)",
          }}
        >
          <Stack direction="row" spacing={1.25} alignItems="center">
            <Skeleton variant="circular" width={48} height={48} />
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Skeleton variant="text" width="55%" height={18} />
              <Skeleton variant="text" width="75%" height={14} />
            </Box>
            <Skeleton variant="rounded" width={64} height={22} />
          </Stack>
          <Skeleton variant="rounded" height={40} sx={{ borderRadius: "12px", mt: 1.35 }} />
        </Box>
      ))}
    </Stack>
  );
}

function UserMobileCard({ row, index, actions }) {
  const status = accountStatusOf(row);
  return (
    <Box
      sx={{
        p: 1.5,
        borderRadius: "18px",
        border: "1px solid rgba(11,31,58,0.1)",
        bgcolor: "var(--kd-surface)",
        boxShadow: "0 12px 24px -18px rgba(11,31,58,0.35)",
        position: "relative",
        overflow: "hidden",
        "&::before": {
          content: '""',
          position: "absolute",
          left: 0,
          top: 0,
          bottom: 0,
          width: 3,
          bgcolor: accentGold,
        },
      }}
    >
      <Stack direction="row" spacing={1.25} alignItems="center">
        <UserAvatar name={row.full_name} role={row.role} src={row} size={48} />
        <Box sx={{ minWidth: 0, flex: 1 }}>
          <Typography
            sx={{
              fontFamily: fontBody,
              fontWeight: 800,
              color: textPrimary,
              fontSize: "0.98rem",
              lineHeight: 1.25,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {row.full_name || "—"}
          </Typography>
          <Typography
            sx={{
              fontFamily: fontBody,
              fontSize: "0.76rem",
              color: textSecondary,
              mt: 0.2,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {row.email}
          </Typography>
          <Typography sx={{ fontFamily: fontBody, fontSize: "0.72rem", color: textMuted, mt: 0.15 }}>
            {row.phone || "No phone"} · #{index}
          </Typography>
        </Box>
      </Stack>

      <Stack direction="row" spacing={0.75} alignItems="center" flexWrap="wrap" useFlexGap sx={{ mt: 1.2 }}>
        <RoleBadge role={row.role} />
        <StatusChip status={status} />
      </Stack>

      <Stack direction="row" spacing={0.6} flexWrap="wrap" useFlexGap sx={{ mt: 1.2 }}>
        {actions.map((action) => (
          <Tooltip key={action.title} title={action.title}>
            <IconButton
              size="small"
              onClick={action.onClick}
              sx={{ ...actionIconSx, color: action.color }}
            >
              {action.icon}
            </IconButton>
          </Tooltip>
        ))}
      </Stack>
    </Box>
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

export default function UsersTable() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const initialTab = Math.max(
    0,
    ROLE_TABS.findIndex((tab) => tab.value === searchParams.get("role"))
  );
  const [activeTab, setActiveTab] = useState(initialTab >= 0 ? initialTab : 0);
  const [totalUsers, setTotalUsers] = useState(0);
  const [openView, setOpenView] = useState(false);
  const [openCreate, setOpenCreate] = useState(false);
  const [openEdit, setOpenEdit] = useState(false);
  const [createForm, setCreateForm] = useState(emptyUserForm());
  const [editForm, setEditForm] = useState(emptyUserForm());
  const [showPassword, setShowPassword] = useState(false);
  const [creating, setCreating] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [actionBusy, setActionBusy] = useState(false);

  const actor = getPortalUser();
  const activeRoleTab = ROLE_TABS[activeTab] || ROLE_TABS[0];
  const activeRole = activeRoleTab.value;
  const isAdminTab = activeRole === "admin";
  const isCustomerTab = activeRole === "customer";
  const isDriverTab = activeRole === "driver";
  const moderationEnabled = isCustomerTab || isDriverTab;

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    const token = getPortalToken();
    if (!token) {
      setError("Please sign in again.");
      setLoading(false);
      return;
    }

    const role = ROLE_TABS[activeTab]?.value || "admin";
    const params = new URLSearchParams({
      page: String(page + 1),
      limit: String(rowsPerPage),
      role,
      no_cache: "true",
    });

    try {
      const response = await fetch(`/api/users?${params.toString()}`, {
        method: "GET",
        headers: authJsonHeaders(token),
      });

      const text = await response.text();
      let data;
      try {
        data = JSON.parse(text);
      } catch {
        setError(
          response.status === 404
            ? "API endpoint not found. Is the server running?"
            : "Invalid response from server."
        );
        setUsers([]);
        setTotalUsers(0);
        return;
      }

      if (!response.ok) {
        setError(data.message || `Request failed (${response.status})`);
        setUsers([]);
        setTotalUsers(0);
        return;
      }

      if (data.success) {
        setUsers(Array.isArray(data.data) ? data.data : []);
        setTotalUsers(data.pagination?.total ?? 0);
      } else {
        setError(data.message || "Failed to load users.");
        setUsers([]);
        setTotalUsers(0);
      }
    } catch (e) {
      setError(e.message || "Network error.");
      setUsers([]);
      setTotalUsers(0);
    } finally {
      setLoading(false);
    }
  }, [page, rowsPerPage, activeTab]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  useEffect(() => {
    const roleFromUrl = searchParams.get("role");
    const idx = ROLE_TABS.findIndex((tab) => tab.value === roleFromUrl);
    if (idx < 0) return;
    setActiveTab((prev) => (prev === idx ? prev : idx));
  }, [searchParams]);

  const handleTabChange = (_, newValue) => {
    setActiveTab(newValue);
    setPage(0);
    const role = ROLE_TABS[newValue]?.value;
    if (role) {
      setSearchParams({ role }, { replace: true });
    }
  };

  const closeDialogs = () => {
    setOpenView(false);
    setOpenCreate(false);
    setOpenEdit(false);
    setSelectedUser(null);
    setCreateForm(emptyUserForm());
    setEditForm(emptyUserForm());
    setShowPassword(false);
  };

  const openCreateAdmin = () => {
    setCreateForm(emptyUserForm());
    setShowPassword(false);
    setOpenCreate(true);
  };

  const openEditUser = (user) => {
    setSelectedUser(user);
    setEditForm({
      full_name: user.full_name || "",
      email: user.email || "",
      phone: user.phone || "",
      password: "",
    });
    setOpenView(false);
    setOpenEdit(true);
  };

  const handleCreateAdmin = async () => {
    const token = getPortalToken();
    if (!token) {
      Swal.fire({
        icon: "error",
        title: "Not signed in",
        text: "Please sign in again.",
        confirmButtonColor: primaryGreen,
      });
      return;
    }

    const full_name = createForm.full_name.trim();
    const email = createForm.email.trim().toLowerCase();
    const phone = createForm.phone.trim();
    const password = createForm.password;

    if (!full_name || !email || !password) {
      Swal.fire({
        icon: "warning",
        title: "Missing fields",
        text: "Full name, email, and password are required.",
        confirmButtonColor: primaryGreen,
      });
      return;
    }
    if (password.length < 6) {
      Swal.fire({
        icon: "warning",
        title: "Weak password",
        text: "Password must be at least 6 characters.",
        confirmButtonColor: primaryGreen,
      });
      return;
    }

    setCreating(true);
    try {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: authJsonHeaders(token),
        body: JSON.stringify({
          full_name,
          email,
          phone: phone || undefined,
          password,
          role: "admin",
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Could not create admin");
      }

      setOpenCreate(false);
      setCreateForm(emptyUserForm());
      await fetchUsers();
      Swal.fire({
        icon: "success",
        title: "Admin created",
        text: data.data?.full_name
          ? `${data.data.full_name} was added successfully.`
          : "The admin account was created.",
        confirmButtonColor: primaryGreen,
        timer: 1800,
        showConfirmButton: false,
      });
    } catch (e) {
      Swal.fire({
        icon: "error",
        title: "Create failed",
        text: e.message,
        confirmButtonColor: primaryGreen,
      });
    } finally {
      setCreating(false);
    }
  };

  const handleSaveEdit = async () => {
    const token = getPortalToken();
    if (!token || !selectedUser) {
      Swal.fire({
        icon: "error",
        title: "Not signed in",
        text: "Please sign in again.",
        confirmButtonColor: primaryGreen,
      });
      return;
    }

    const full_name = editForm.full_name.trim();
    const email = editForm.email.trim().toLowerCase();
    const phone = editForm.phone.trim();

    if (!full_name || !email) {
      Swal.fire({
        icon: "warning",
        title: "Missing fields",
        text: "Full name and email are required.",
        confirmButtonColor: primaryGreen,
      });
      return;
    }

    setSavingEdit(true);
    try {
      const res = await fetch(`/api/users/${selectedUser.id}`, {
        method: "PUT",
        headers: authJsonHeaders(token),
        body: JSON.stringify({
          full_name,
          email,
          phone: phone || "",
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Could not update user");
      }

      if (actor?.id && selectedUser.id === actor.id && data.data) {
        updatePortalUser({ ...actor, ...data.data });
      }

      setOpenEdit(false);
      setSelectedUser(null);
      setEditForm(emptyUserForm());
      await fetchUsers();
      Swal.fire({
        icon: "success",
        title: "Account updated",
        text: data.data?.full_name
          ? `${data.data.full_name} was saved.`
          : "The account details were saved.",
        confirmButtonColor: primaryGreen,
        timer: 1600,
        showConfirmButton: false,
      });
    } catch (e) {
      Swal.fire({
        icon: "error",
        title: "Update failed",
        text: e.message,
        confirmButtonColor: primaryGreen,
      });
    } finally {
      setSavingEdit(false);
    }
  };

  const handleViewOpen = async (user) => {
    setSelectedUser(user);
    setOpenView(true);
    const token = getPortalToken();
    if (!token) return;
    try {
      const res = await fetch(`/api/users/${user.id}`, {
        method: "GET",
        headers: authJsonHeaders(token),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success && data.data) {
        setSelectedUser((prev) => (prev?.id === user.id ? { ...prev, ...data.data } : prev));
      }
    } catch {
      /* keep the list row if the detail request fails */
    }
  };

  const patchAccountStatus = async (user, accountStatus, reason) => {
    const token = getPortalToken();
    if (!token) return false;
    setActionBusy(true);
    try {
      const res = await fetch(`/api/users/${user.id}/account-status`, {
        method: "PATCH",
        headers: authJsonHeaders(token),
        body: JSON.stringify({
          account_status: accountStatus,
          reason: reason || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Could not update account status");
      }
      await fetchUsers();
      if (selectedUser?.id === user.id) {
        setSelectedUser({ ...user, ...data.data });
      }
      Swal.fire({
        icon: "success",
        title: data.message || "Updated",
        timer: 1600,
        showConfirmButton: false,
        confirmButtonColor: primaryGreen,
      });
      return true;
    } catch (e) {
      Swal.fire({ icon: "error", title: "Error", text: e.message, confirmButtonColor: primaryGreen });
      return false;
    } finally {
      setActionBusy(false);
    }
  };

  const handleSuspend = async (user) => {
    const reason = await promptReason({
      title: `Suspend ${user.full_name}?`,
      confirmText: "Suspend",
      placeholder: "Reason for suspension…",
    });
    if (!reason) return;
    await patchAccountStatus(user, "suspended", reason);
  };

  const handleClose = async (user) => {
    const reason = await promptReason({
      title: `Close ${user.full_name}?`,
      confirmText: "Close account",
      placeholder: "Reason for closing this account…",
    });
    if (!reason) return;
    await patchAccountStatus(user, "closed", reason);
  };

  const handleReactivate = async (user) => {
    const result = await Swal.fire({
      title: "Reactivate account?",
      text: `Restore "${user.full_name}" to active status.`,
      icon: "question",
      showCancelButton: true,
      confirmButtonColor: primaryGreen,
      cancelButtonColor: "#78716C",
      confirmButtonText: "Reactivate",
    });
    if (!result.isConfirmed) return;
    await patchAccountStatus(user, "active");
  };

  const handleDeleteAdmin = async (user) => {
    if (!user || user.role !== "admin") return;
    if (actor?.id && user.id === actor.id) {
      Swal.fire({
        icon: "warning",
        title: "Not allowed",
        text: "You cannot delete your own admin account.",
        confirmButtonColor: primaryGreen,
      });
      return;
    }

    const result = await Swal.fire({
      title: "Delete admin?",
      text: `Permanently remove "${user.full_name}"? This cannot be undone.`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: primaryDark,
      cancelButtonColor: "#78716C",
      confirmButtonText: "Delete",
    });
    if (!result.isConfirmed) return;

    const token = getPortalToken();
    if (!token) return;

    setActionBusy(true);
    try {
      const res = await fetch(`/api/users/${user.id}`, {
        method: "DELETE",
        headers: authJsonHeaders(token),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Could not delete admin");
      }
      if (selectedUser?.id === user.id) {
        setOpenView(false);
        setOpenEdit(false);
        setSelectedUser(null);
      }
      await fetchUsers();
      Swal.fire({
        icon: "success",
        title: "Admin deleted",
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

  const handleActivateDriver = async (user) => {
    const token = getPortalToken();
    if (!token) return;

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
      const res = await fetch(`/api/drivers/${user.id}/verification`, {
        method: "PATCH",
        headers: authJsonHeaders(token),
        body: JSON.stringify({ verification_status: "verified" }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Could not activate driver");
      }
      await fetchUsers();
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

  const rowActions = (row) => {
    const status = accountStatusOf(row);
    const actions = [
      {
        title: "View",
        icon: <ViewIcon fontSize="small" />,
        onClick: () => handleViewOpen(row),
        color: textSecondary,
      },
      {
        title: "Edit",
        icon: <EditIcon fontSize="small" />,
        onClick: () => openEditUser(row),
        color: primaryGreen,
      },
    ];

    if (isAdminTab && row.id !== actor?.id) {
      actions.push({
        title: "Delete",
        icon: <DeleteIcon fontSize="small" />,
        onClick: () => handleDeleteAdmin(row),
        color: primaryDark,
      });
    }

    if (!moderationEnabled) return actions;

    if (status === "suspended" || status === "closed") {
      actions.push({
        title: "Reactivate",
        icon: <ActivateIcon fontSize="small" />,
        onClick: () => handleReactivate(row),
        color: primaryGreen,
      });
    } else {
      if (isDriverTab) {
        const verification = row.driver_profile?.verification_status;
        if (verification !== "verified") {
          actions.push({
            title: "Activate",
            icon: <VerifiedIcon fontSize="small" />,
            onClick: () => handleActivateDriver(row),
            color: accentGold,
          });
        }
      }
      if (status !== "suspended") {
        actions.push({
          title: "Suspend",
          icon: <SuspendIcon fontSize="small" />,
          onClick: () => handleSuspend(row),
          color: "#F15A22",
        });
      }
      if (status !== "closed") {
        actions.push({
          title: "Close",
          icon: <CloseAccountIcon fontSize="small" />,
          onClick: () => handleClose(row),
          color: primaryDark,
        });
      }
    }

    return actions;
  };

  const viewFooter = (() => {
    if (!selectedUser) return null;

    const editButton = (
      <Button
        startIcon={<EditIcon />}
        onClick={() => openEditUser(selectedUser)}
        sx={{
          textTransform: "none",
          fontWeight: 700,
          borderRadius: "12px",
          minHeight: 44,
          px: 2,
          color: primaryGreen,
          border: "1px solid rgba(11,31,58,0.16)",
          bgcolor: "var(--kd-surface)",
          "&:hover": { bgcolor: "rgba(11,31,58,0.05)", borderColor: primaryGreen },
        }}
      >
        Edit
      </Button>
    );

    const driverFileButton =
      selectedUser.role === "driver" ? (
        <Button
          startIcon={<OpenFileIcon />}
          onClick={() => navigate(`/users/drivers/${selectedUser.id}`)}
          sx={{
            textTransform: "none",
            fontWeight: 700,
            borderRadius: "12px",
            minHeight: 44,
            px: 2,
            color: navy,
            border: "1px solid rgba(241,90,34,0.4)",
            bgcolor: "rgba(241,90,34,0.12)",
            "&:hover": { bgcolor: "rgba(241,90,34,0.2)" },
          }}
        >
          Driver file
        </Button>
      ) : null;

    if (isAdminTab || selectedUser.role === "admin") {
      const canDelete = selectedUser.id !== actor?.id;
      return (
        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap justifyContent="flex-end" sx={{ width: "100%" }}>
          {editButton}
          {canDelete ? (
            <Button
              disabled={actionBusy}
              startIcon={actionBusy ? <CircularProgress size={14} color="inherit" /> : <DeleteIcon />}
              onClick={() => handleDeleteAdmin(selectedUser)}
              sx={{
                textTransform: "none",
                fontWeight: 700,
                borderRadius: "12px",
                minHeight: 44,
                px: 2.25,
                bgcolor: "rgba(155,44,26,0.08)",
                color: "#9B2C1A",
                border: "1px solid rgba(155,44,26,0.28)",
                "&:hover": {
                  bgcolor: "rgba(155,44,26,0.14)",
                  borderColor: "#9B2C1A",
                },
              }}
            >
              Delete admin
            </Button>
          ) : null}
        </Stack>
      );
    }

    if (!moderationEnabled && selectedUser.role !== "driver" && selectedUser.role !== "customer") {
      return (
        <Stack direction="row" spacing={1} justifyContent="flex-end" sx={{ width: "100%" }}>
          {editButton}
        </Stack>
      );
    }

    const status = accountStatusOf(selectedUser);

    if (status === "suspended" || status === "closed") {
      return (
        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap justifyContent="flex-end" sx={{ width: "100%" }}>
          {editButton}
          {driverFileButton}
          <Button
            variant="contained"
            disabled={actionBusy}
            startIcon={actionBusy ? <CircularProgress size={14} color="inherit" /> : <ActivateIcon />}
            onClick={() => handleReactivate(selectedUser)}
            sx={{ ...primaryBtnSx, minHeight: 44, width: { xs: "100%", sm: "auto" } }}
          >
            Reactivate
          </Button>
        </Stack>
      );
    }

    return (
      <Stack spacing={1} sx={{ width: "100%" }}>
        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap justifyContent="flex-start">
          {editButton}
          {driverFileButton}
        </Stack>
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: { xs: 1, sm: 1.25 },
            width: "100%",
          }}
        >
          <Button
            disabled={actionBusy}
            startIcon={<SuspendIcon sx={{ fontSize: { xs: 18, sm: 20 } }} />}
            onClick={() => handleSuspend(selectedUser)}
            sx={{
              textTransform: "none",
              fontWeight: 800,
              fontSize: { xs: "0.82rem", sm: "0.9rem" },
              letterSpacing: "-0.01em",
              borderRadius: "12px",
              minHeight: { xs: 42, sm: 46 },
              px: { xs: 1.25, sm: 2 },
              whiteSpace: "nowrap",
              bgcolor: accentGold,
              color: navy,
              border: "none",
              boxShadow: "0 6px 16px rgba(241,90,34,0.28)",
              "& .MuiButton-startIcon": { mr: { xs: 0.6, sm: 0.85 } },
              "&:hover": {
                bgcolor: "#FF7A45",
                boxShadow: "0 8px 18px rgba(241,90,34,0.34)",
              },
              "&.Mui-disabled": {
                bgcolor: "rgba(241,90,34,0.35)",
                color: "rgba(11,31,58,0.55)",
              },
            }}
          >
            Suspend
          </Button>
          <Button
            disabled={actionBusy}
            startIcon={<CloseAccountIcon sx={{ fontSize: { xs: 18, sm: 20 } }} />}
            onClick={() => handleClose(selectedUser)}
            sx={{
              textTransform: "none",
              fontWeight: 800,
              fontSize: { xs: "0.82rem", sm: "0.9rem" },
              letterSpacing: "-0.01em",
              borderRadius: "12px",
              minHeight: { xs: 42, sm: 46 },
              px: { xs: 1.25, sm: 2 },
              whiteSpace: "nowrap",
              bgcolor: "#9B2C1A",
              color: "#fff",
              border: "none",
              boxShadow: "0 6px 16px rgba(155,44,26,0.28)",
              "& .MuiButton-startIcon": { mr: { xs: 0.6, sm: 0.85 } },
              "&:hover": {
                bgcolor: "#7f2315",
                boxShadow: "0 8px 18px rgba(155,44,26,0.34)",
              },
              "&.Mui-disabled": {
                bgcolor: "rgba(155,44,26,0.35)",
                color: "rgba(255,255,255,0.7)",
              },
            }}
          >
            Close account
          </Button>
        </Box>
      </Stack>
    );
  })();

  return (
    <Box
      sx={{
        ...usersListShellSx,
        background: `
          radial-gradient(ellipse 70% 42% at 100% 0%, rgba(241,90,34,0.1) 0%, transparent 55%),
          linear-gradient(180deg, #F7F9FC 0%, #EEF3F8 100%)
        `,
      }}
    >
      <Stack
        direction={{ xs: "column", sm: "row" }}
        spacing={1}
        alignItems={{ xs: "stretch", sm: "center" }}
        sx={{ mb: 1.25, flexShrink: 0 }}
      >
        <Box sx={{ flex: 1, minWidth: 0, "& > *": { mb: "0 !important" } }}>
          <RoleTabs activeTab={activeTab} onChange={handleTabChange} tabs={ROLE_TABS} />
        </Box>
        {isAdminTab ? (
          <Button
            variant="contained"
            startIcon={<PersonAddIcon />}
            onClick={openCreateAdmin}
            sx={{
              ...primaryBtnSx,
              minHeight: 42,
              px: 2,
              py: 0.85,
              flexShrink: 0,
              width: { xs: "100%", sm: "auto" },
            }}
          >
            Create admin
          </Button>
        ) : null}
      </Stack>

      {error && (
        <Alert
          severity="error"
          sx={{ mb: 1.25, borderRadius: "12px", flexShrink: 0 }}
          onClose={() => setError(null)}
        >
          {error}
        </Alert>
      )}

      <Box
        sx={{
          flex: 1,
          minHeight: 0,
          display: "flex",
          flexDirection: "column",
          borderRadius: "18px",
          overflow: "hidden",
          border: "1px solid rgba(11,31,58,0.1)",
          bgcolor: "var(--kd-surface)",
          boxShadow: "0 18px 36px -24px rgba(7,20,38,0.45)",
          position: "relative",
          "&::before": {
            content: '""',
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            height: 3,
            background: `linear-gradient(90deg, ${accentGold} 0%, ${primaryGreen} 72%)`,
            zIndex: 2,
          },
        }}
      >
        <Box
          sx={{
            display: { xs: "block", md: "none" },
            flex: 1,
            minHeight: 0,
            overflow: "auto",
          }}
        >
          {loading ? (
            <UsersCardSkeletonList count={Math.min(Math.max(rowsPerPage, 4), 6)} />
          ) : users.length === 0 ? (
            <Stack alignItems="center" sx={{ py: 6, px: 2 }}>
              <Typography sx={{ color: textSecondary, fontWeight: 600, textAlign: "center" }}>
                No {activeRoleTab.label.toLowerCase()} accounts yet.
              </Typography>
              {isAdminTab ? (
                <Button
                  variant="text"
                  startIcon={<PersonAddIcon />}
                  onClick={openCreateAdmin}
                  sx={{ mt: 1, color: primaryGreen, fontWeight: 700, textTransform: "none" }}
                >
                  Create admin
                </Button>
              ) : null}
            </Stack>
          ) : (
            <Stack spacing={1.35} sx={{ p: { xs: 1.25, sm: 1.5 } }}>
              {users.map((row, idx) => (
                <UserMobileCard
                  key={row.id}
                  row={row}
                  index={page * rowsPerPage + idx + 1}
                  actions={rowActions(row)}
                />
              ))}
            </Stack>
          )}
        </Box>

        <TableContainer
          sx={{
            display: { xs: "none", md: "block" },
            flex: 1,
            minHeight: 0,
            overflow: "auto",
          }}
        >
          <Table size="small" stickyHeader sx={{ minWidth: 640 }}>
            <TableHead>
              <TableRow
                sx={{
                  "& .MuiTableCell-head": {
                    bgcolor: "#F4F7FB",
                    color: textSecondary,
                    fontWeight: 800,
                    fontSize: "0.68rem",
                    textTransform: "uppercase",
                    letterSpacing: "0.1em",
                    borderBottom: `1px solid rgba(11,31,58,0.1)`,
                    py: 1.35,
                  },
                }}
              >
                <TableCell width={48}>#</TableCell>
                <TableCell>User</TableCell>
                <TableCell>Role</TableCell>
                <TableCell>Account status</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                <UsersTableSkeletonRows count={Math.min(Math.max(rowsPerPage, 5), 10)} />
              ) : users.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} align="center" sx={{ py: 6 }}>
                    <Typography sx={{ color: textSecondary, fontWeight: 600 }}>
                      No {activeRoleTab.label.toLowerCase()} accounts yet.
                    </Typography>
                    {isAdminTab ? (
                      <Button
                        variant="text"
                        startIcon={<PersonAddIcon />}
                        onClick={openCreateAdmin}
                        sx={{ mt: 1, color: primaryGreen, fontWeight: 700, textTransform: "none" }}
                      >
                        Create admin
                      </Button>
                    ) : null}
                  </TableCell>
                </TableRow>
              ) : (
                users.map((row, idx) => {
                  const status = accountStatusOf(row);
                  return (
                    <TableRow
                      key={row.id}
                      hover
                      sx={{
                        transition: "background 0.15s ease",
                        "&:hover": { bgcolor: "rgba(241,90,34,0.04)" },
                        "& td": { borderColor: "rgba(11,31,58,0.06)", py: 1.15 },
                      }}
                    >
                      <TableCell sx={{ fontWeight: 700, color: textMuted, fontSize: "0.8rem" }}>
                        {page * rowsPerPage + idx + 1}
                      </TableCell>
                      <TableCell>
                        <Stack direction="row" spacing={1.25} alignItems="center">
                          <UserAvatar name={row.full_name} role={row.role} src={row} size={40} />
                          <Box sx={{ minWidth: 0 }}>
                            <Typography
                              sx={{
                                fontFamily: fontBody,
                                fontWeight: 800,
                                color: textPrimary,
                                lineHeight: 1.25,
                                fontSize: "0.9rem",
                              }}
                            >
                              {row.full_name || "—"}
                            </Typography>
                            <Typography
                              sx={{
                                fontFamily: fontBody,
                                fontSize: "0.75rem",
                                color: textSecondary,
                                overflow: "hidden",
                                textOverflow: "ellipsis",
                                whiteSpace: "nowrap",
                              }}
                            >
                              {row.email}
                            </Typography>
                            <Typography sx={{ fontFamily: fontBody, fontSize: "0.72rem", color: textMuted }}>
                              {row.phone || "No phone"}
                            </Typography>
                          </Box>
                        </Stack>
                      </TableCell>
                      <TableCell>
                        <RoleBadge role={row.role} />
                      </TableCell>
                      <TableCell>
                        <StatusChip status={status} />
                      </TableCell>
                      <TableCell align="right">
                        <Stack direction="row" spacing={0.5} justifyContent="flex-end">
                          {rowActions(row).map((action) => (
                            <Tooltip key={action.title} title={action.title}>
                              <IconButton
                                size="small"
                                onClick={action.onClick}
                                sx={{ ...actionIconSx, color: action.color }}
                              >
                                {action.icon}
                              </IconButton>
                            </Tooltip>
                          ))}
                        </Stack>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </TableContainer>
        <TablePagination
          component="div"
          count={totalUsers}
          page={page}
          onPageChange={(_, p) => setPage(p)}
          rowsPerPage={rowsPerPage}
          onRowsPerPageChange={(e) => {
            setRowsPerPage(parseInt(e.target.value, 10));
            setPage(0);
          }}
          rowsPerPageOptions={[5, 10, 25, 50]}
          sx={{
            flexShrink: 0,
            borderTop: `1px solid rgba(11,31,58,0.1)`,
            minHeight: 48,
            bgcolor: "#F8FAFC",
            "& .MuiTablePagination-toolbar": {
              fontFamily: '"Plus Jakarta Sans", sans-serif',
              fontWeight: 600,
              minHeight: 48,
              px: { xs: 1, sm: 2 },
              flexWrap: "wrap",
              rowGap: 0.5,
            },
            "& .MuiTablePagination-selectLabel, & .MuiTablePagination-displayedRows": {
              fontSize: { xs: "0.75rem", sm: "0.875rem" },
            },
          }}
        />
      </Box>

      <PremiumDialog
        open={openView}
        onClose={closeDialogs}
        title={selectedUser?.full_name || "User details"}
        subtitle={
          selectedUser?.role === "driver"
            ? "Driver account overview"
            : selectedUser?.role === "customer"
              ? "Customer account overview"
              : "Admin account overview"
        }
        icon={<PersonIcon />}
        maxWidth="md"
        footer={viewFooter}
      >
        {selectedUser && (
          <Stack spacing={1.5}>
            <Box
              sx={{
                p: 1.6,
                borderRadius: "16px",
                bgcolor: "#F4F7FB",
                border: "1px solid rgba(11,31,58,0.08)",
              }}
            >
              <Stack direction="row" spacing={1.6} alignItems="center">
                <UserAvatar
                  name={selectedUser.full_name}
                  role={selectedUser.role}
                  src={profileImageSrc(selectedUser) || selectedUser}
                  size={68}
                />
                <Box sx={{ minWidth: 0 }}>
                  <Typography
                    sx={{
                      fontFamily: fontBody,
                      fontWeight: 800,
                      fontSize: "1.05rem",
                      color: textPrimary,
                      letterSpacing: "-0.02em",
                    }}
                  >
                    {selectedUser.full_name || "—"}
                  </Typography>
                  <Typography sx={{ fontFamily: fontBody, fontSize: "0.8rem", color: textSecondary, mt: 0.15 }}>
                    {selectedUser.email}
                  </Typography>
                  <Stack direction="row" spacing={0.75} alignItems="center" flexWrap="wrap" useFlexGap sx={{ mt: 0.85 }}>
                    <RoleBadge role={selectedUser.role} />
                    <StatusChip status={accountStatusOf(selectedUser)} />
                    {selectedUser.role === "driver" && selectedUser.driver_profile?.verification_status ? (
                      <Chip
                        icon={<BadgeIcon sx={{ fontSize: "0.9rem !important" }} />}
                        label={formatAccountStatus(selectedUser.driver_profile.verification_status)}
                        size="small"
                        sx={{
                          fontWeight: 700,
                          fontSize: "0.7rem",
                          height: 24,
                          bgcolor: "rgba(241,90,34,0.12)",
                          color: navy,
                        }}
                      />
                    ) : null}
                  </Stack>
                </Box>
              </Stack>
              {selectedUser.status_reason ? (
                <Typography sx={{ fontSize: "0.78rem", color: "#9B2C1A", mt: 1.1, fontWeight: 600 }}>
                  Reason: {selectedUser.status_reason}
                </Typography>
              ) : null}
              {selectedUser.status_changed_at ? (
                <Typography sx={{ fontSize: "0.72rem", color: textMuted, mt: 0.35 }}>
                  Status changed {formatWhen(selectedUser.status_changed_at)}
                </Typography>
              ) : null}
            </Box>

            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
                gap: 1.15,
              }}
            >
              <DetailField icon={<PersonIcon fontSize="small" />} label="Full name" value={selectedUser.full_name} />
              <DetailField icon={<EmailIcon fontSize="small" />} label="Email" value={selectedUser.email} />
              <DetailField
                icon={<PhoneIcon fontSize="small" />}
                label="Phone"
                value={selectedUser.phone || "—"}
              />
              <DetailField
                icon={<TimeIcon fontSize="small" />}
                label="Last login"
                value={formatWhen(selectedUser.last_login)}
              />
            </Box>
          </Stack>
        )}
      </PremiumDialog>

      <PremiumDialog
        open={openCreate}
        onClose={() => {
          if (!creating) closeDialogs();
        }}
        title="Create admin"
        subtitle="Add a portal operator with full admin access"
        icon={<PersonAddIcon />}
        maxWidth="md"
        footer={
          <>
            <Button onClick={closeDialogs} sx={ghostBtnSx} disabled={creating}>
              Cancel
            </Button>
            <Button
              variant="contained"
              onClick={handleCreateAdmin}
              disabled={creating}
              startIcon={creating ? <CircularProgress size={16} color="inherit" /> : <PersonAddIcon />}
              sx={primaryBtnSx}
            >
              {creating ? "Creating…" : "Create admin"}
            </Button>
          </>
        }
      >
        <Stack spacing={1.5}>
          <Box
            sx={{
              px: 1.4,
              py: 1.1,
              borderRadius: "12px",
              bgcolor: "rgba(241,90,34,0.08)",
              border: "1px solid rgba(241,90,34,0.2)",
            }}
          >
            <Typography sx={{ fontFamily: fontBody, fontSize: "0.78rem", fontWeight: 700, color: navy }}>
              New admins can manage bookings, users, finance, and inbox from this portal.
            </Typography>
          </Box>
          <UserFormFields
            form={createForm}
            onChange={(key, value) => setCreateForm((prev) => ({ ...prev, [key]: value }))}
            showPassword={showPassword}
            onTogglePassword={() => setShowPassword((v) => !v)}
            passwordRequired
            passwordHint="At least 6 characters"
            autoCompletePrefix="lodit-create-admin"
          />
        </Stack>
      </PremiumDialog>

      <PremiumDialog
        open={openEdit}
        onClose={() => {
          if (!savingEdit) closeDialogs();
        }}
        title={selectedUser ? editRoleActionLabel(selectedUser.role) : "Edit user"}
        subtitle="Update the name, email, and phone on this account"
        icon={<EditIcon />}
        maxWidth="md"
        footer={
          <>
            <Button onClick={closeDialogs} sx={ghostBtnSx} disabled={savingEdit}>
              Cancel
            </Button>
            <Button
              variant="contained"
              onClick={handleSaveEdit}
              disabled={savingEdit}
              startIcon={savingEdit ? <CircularProgress size={16} color="inherit" /> : <EditIcon />}
              sx={primaryBtnSx}
            >
              {savingEdit ? "Saving…" : "Save changes"}
            </Button>
          </>
        }
      >
        <Stack spacing={1.5}>
          {selectedUser ? (
            <Stack direction="row" spacing={1.25} alignItems="center">
              <UserAvatar
                name={selectedUser.full_name}
                role={selectedUser.role}
                src={selectedUser}
                size={44}
              />
              <Box sx={{ minWidth: 0 }}>
                <Typography sx={{ fontFamily: fontBody, fontWeight: 800, color: textPrimary }}>
                  {selectedUser.full_name}
                </Typography>
                <Stack direction="row" spacing={0.7} sx={{ mt: 0.45 }}>
                  <RoleBadge role={selectedUser.role} />
                  <StatusChip status={accountStatusOf(selectedUser)} />
                </Stack>
              </Box>
            </Stack>
          ) : null}
          <UserFormFields
            form={editForm}
            onChange={(key, value) => setEditForm((prev) => ({ ...prev, [key]: value }))}
            passwordRequired={false}
            autoCompletePrefix="lodit-edit-user"
          />
        </Stack>
      </PremiumDialog>
    </Box>
  );
}
