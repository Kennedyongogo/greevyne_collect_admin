import React, { useState, useEffect, useCallback, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Box,
  Typography,
  Button,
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
  MenuItem,
} from "@mui/material";
import {
  Person as PersonIcon,
  Email as EmailIcon,
  Phone as PhoneIcon,
  Visibility as ViewIcon,
  Visibility,
  VisibilityOff,
  Lock as LockIcon,
  PersonAdd as PersonAddIcon,
  Delete as DeleteIcon,
  Edit as EditIcon,
  AccessTime as TimeIcon,
  Badge as BadgeIcon,
  EventAvailable as JoinedIcon,
} from "@mui/icons-material";
import Swal from "sweetalert2";
import {
  ROLE_TABS,
  ALL_ROLES,
  authJsonHeaders,
  getPortalToken,
  getPortalUser,
  updatePortalUser,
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
  fontBody,
  formatRole,
  editRoleActionLabel,
} from "./usersShared";
import { RoleTabs, PremiumDialog, DetailField, UserAvatar, RoleBadge } from "./usersUi";

const MIN_PASSWORD_LENGTH = 6;
const EMPTY_COUNTS = { all: 0, admin: 0, enumerator: 0 };

const emptyUserForm = (role = "enumerator") => ({
  name: "",
  email: "",
  phone: "",
  role,
  password: "",
});

const rowEnterSx = (idx) => ({
  "@keyframes collectRowIn": {
    from: { opacity: 0, transform: "translateY(6px)" },
    to: { opacity: 1, transform: "translateY(0)" },
  },
  animation: "collectRowIn 0.32s cubic-bezier(0.22, 1, 0.36, 1) both",
  animationDelay: `${Math.min(idx, 10) * 28}ms`,
  "@media (prefers-reduced-motion: reduce)": { animation: "none" },
});

const actionIconSx = {
  width: 34,
  height: 34,
  borderRadius: "10px",
  border: "1px solid rgba(15,61,62,0.1)",
  bgcolor: "var(--kd-surface)",
  "&:hover": { bgcolor: warmCream, borderColor: "rgba(31,107,92,0.35)" },
};

function createdAtOf(user) {
  return user?.created_at || user?.createdAt;
}

function updatedAtOf(user) {
  return user?.updated_at || user?.updatedAt;
}

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

function formatWhen(value) {
  if (!value) return "—";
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

function PasswordMeter({ password }) {
  const score = passwordScore(password);
  const labels = ["Too short", "Fair", "Good", "Strong"];
  const colors = ["#9B2C1A", "#E0A106", "#2F6F6A", "#1F6B5C"];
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
              bgcolor: idx < score ? colors[Math.max(score - 1, 0)] : "rgba(15,61,62,0.08)",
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

function JoinedText({ user }) {
  return (
    <Typography sx={{ fontFamily: fontBody, fontSize: "0.8rem", fontWeight: 600, color: textSecondary }}>
      {formatDate(createdAtOf(user))}
    </Typography>
  );
}

function UserFormFields({
  form,
  onChange,
  showPassword,
  onTogglePassword,
  passwordRequired,
  roleLocked,
  autoCompletePrefix = "collect-user",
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
        value={form.name}
        onChange={(e) => onChange("name", e.target.value)}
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
        helperText="Optional, e.g. +254712345678"
        InputProps={{
          startAdornment: (
            <InputAdornment position="start">
              <PhoneIcon sx={{ color: primaryGreen, fontSize: 20 }} />
            </InputAdornment>
          ),
        }}
        sx={inputSx}
      />
      <TextField
        select
        label="Role"
        fullWidth
        required
        value={form.role}
        onChange={(e) => onChange("role", e.target.value)}
        disabled={roleLocked}
        helperText={roleLocked ? "You cannot change your own role" : " "}
        InputProps={{
          startAdornment: (
            <InputAdornment position="start">
              <BadgeIcon sx={{ color: primaryGreen, fontSize: 20 }} />
            </InputAdornment>
          ),
        }}
        sx={inputSx}
      >
        {ALL_ROLES.map((role) => (
          <MenuItem key={role} value={role} sx={{ fontFamily: fontBody }}>
            {formatRole(role)}
          </MenuItem>
        ))}
      </TextField>
      <TextField
        label={passwordRequired ? "Password" : "New password"}
        type={showPassword ? "text" : "password"}
        fullWidth
        required={passwordRequired}
        autoComplete="new-password"
        name={`${autoCompletePrefix}-password`}
        value={form.password}
        onChange={(e) => onChange("password", e.target.value)}
        helperText={
          passwordRequired
            ? `At least ${MIN_PASSWORD_LENGTH} characters`
            : "Leave blank to keep the current password"
        }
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
        sx={{ ...inputSx, gridColumn: { sm: "1 / -1" } }}
      />
      {form.password ? (
        <Box sx={{ gridColumn: { sm: "1 / -1" } }}>
          <PasswordMeter password={form.password} />
        </Box>
      ) : null}
    </Box>
  );
}

/** Returns a warning message when the form is invalid, otherwise null. */
function validateUserForm(form, passwordRequired) {
  if (!form.name.trim() || !form.email.trim()) return "Full name and email are required.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) return "Enter a valid email address.";
  const phone = form.phone.replace(/[\s-]/g, "");
  if (phone && !/^\+?\d{7,15}$/.test(phone)) return "Enter a valid phone number, e.g. +254712345678.";
  if (passwordRequired && !form.password) return "Password is required.";
  if (form.password && form.password.length < MIN_PASSWORD_LENGTH) {
    return `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
  }
  return null;
}

function UsersTableSkeletonRows({ count = 8 }) {
  return Array.from({ length: count }, (_, idx) => (
    <TableRow key={`skeleton-${idx}`} sx={{ "& td": { borderColor: "rgba(15,61,62,0.06)", py: 1.15 } }}>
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
            border: "1px solid rgba(15,61,62,0.1)",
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
  return (
    <Box
      sx={{
        p: 1.5,
        borderRadius: "18px",
        border: "1px solid rgba(15,61,62,0.1)",
        bgcolor: "var(--kd-surface)",
        boxShadow: "0 12px 24px -18px rgba(15,61,62,0.35)",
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
        <UserAvatar name={row.name} role={row.role} size={48} />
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
            {row.name || "—"}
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
        <Typography sx={{ fontFamily: fontBody, fontSize: "0.74rem", fontWeight: 600, color: textMuted }}>
          Joined {formatDate(createdAtOf(row))}
        </Typography>
      </Stack>

      <Stack direction="row" spacing={0.6} flexWrap="wrap" useFlexGap sx={{ mt: 1.2 }}>
        {actions.map((action) => (
          <Tooltip key={action.title} title={action.title}>
            <IconButton size="small" onClick={action.onClick} sx={{ ...actionIconSx, color: action.color }}>
              {action.icon}
            </IconButton>
          </Tooltip>
        ))}
      </Stack>
    </Box>
  );
}

export default function UsersTable() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [users, setUsers] = useState([]);
  const [counts, setCounts] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const initialTab = ROLE_TABS.findIndex((tab) => tab.value === (searchParams.get("role") || ""));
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
  const [hasLoaded, setHasLoaded] = useState(false);
  const [dataVersion, setDataVersion] = useState(0);
  const requestIdRef = useRef(0);

  const actor = getPortalUser();
  const activeRoleTab = ROLE_TABS[activeTab] || ROLE_TABS[0];
  const activeRole = activeRoleTab.value;
  const showSkeleton = loading && !hasLoaded;
  const refreshing = loading && hasLoaded;

  const fetchUsers = useCallback(async () => {
    const requestId = ++requestIdRef.current;
    const isStale = () => requestId !== requestIdRef.current;
    setLoading(true);
    setError(null);
    const token = getPortalToken();
    if (!token) {
      setError("Please sign in again.");
      setLoading(false);
      return;
    }

    const params = new URLSearchParams({
      page: String(page + 1),
      limit: String(rowsPerPage),
    });
    const role = ROLE_TABS[activeTab]?.value;
    if (role) params.set("role", role);

    try {
      const response = await fetch(`/api/users?${params.toString()}`, {
        method: "GET",
        headers: authJsonHeaders(token),
      });

      const text = await response.text();
      if (isStale()) return;
      let data;
      try {
        data = JSON.parse(text);
      } catch {
        setError(
          response.status === 404 ? "API endpoint not found. Is the server running?" : "Invalid response from server."
        );
        setUsers([]);
        setTotalUsers(0);
        return;
      }

      if (!response.ok || !data.success) {
        setError(data.message || `Request failed (${response.status})`);
        setUsers([]);
        setTotalUsers(0);
        return;
      }

      setUsers(Array.isArray(data.data) ? data.data : []);
      setTotalUsers(data.pagination?.total ?? 0);
      setCounts(data.counts || EMPTY_COUNTS);
      setDataVersion((v) => v + 1);
    } catch (e) {
      if (isStale()) return;
      setError(e.message || "Network error.");
      setUsers([]);
      setTotalUsers(0);
    } finally {
      if (!isStale()) {
        setLoading(false);
        setHasLoaded(true);
        setCounts((prev) => prev ?? EMPTY_COUNTS);
      }
    }
  }, [page, rowsPerPage, activeTab]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  useEffect(() => {
    const idx = ROLE_TABS.findIndex((tab) => tab.value === (searchParams.get("role") || ""));
    if (idx < 0) return;
    setActiveTab((prev) => (prev === idx ? prev : idx));
  }, [searchParams]);

  const handleTabChange = (_, newValue) => {
    if (newValue === activeTab) return;
    setActiveTab(newValue);
    setPage(0);
    const role = ROLE_TABS[newValue]?.value;
    setSearchParams(role ? { role } : {}, { replace: true });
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

  const openCreateUser = () => {
    setCreateForm(emptyUserForm(activeRole || "enumerator"));
    setShowPassword(false);
    setOpenCreate(true);
  };

  const openEditUser = (user) => {
    setSelectedUser(user);
    setEditForm({
      name: user.name || "",
      email: user.email || "",
      phone: user.phone || "",
      role: user.role || "enumerator",
      password: "",
    });
    setShowPassword(false);
    setOpenView(false);
    setOpenEdit(true);
  };

  const warn = (text) =>
    Swal.fire({ icon: "warning", title: "Check the form", text, confirmButtonColor: primaryGreen });

  const handleCreateUser = async () => {
    const token = getPortalToken();
    if (!token) {
      Swal.fire({ icon: "error", title: "Not signed in", text: "Please sign in again.", confirmButtonColor: primaryGreen });
      return;
    }

    const problem = validateUserForm(createForm, true);
    if (problem) {
      warn(problem);
      return;
    }

    setCreating(true);
    try {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: authJsonHeaders(token),
        body: JSON.stringify({
          name: createForm.name.trim(),
          email: createForm.email.trim().toLowerCase(),
          phone: createForm.phone.trim() || null,
          role: createForm.role,
          password: createForm.password,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Could not create user");
      }

      setOpenCreate(false);
      setCreateForm(emptyUserForm());
      await fetchUsers();
      Swal.fire({
        icon: "success",
        title: `${formatRole(data.data?.role)} created`,
        text: data.data?.name ? `${data.data.name} was added successfully.` : "The account was created.",
        confirmButtonColor: primaryGreen,
        timer: 1800,
        showConfirmButton: false,
      });
    } catch (e) {
      Swal.fire({ icon: "error", title: "Create failed", text: e.message, confirmButtonColor: primaryGreen });
    } finally {
      setCreating(false);
    }
  };

  const handleSaveEdit = async () => {
    const token = getPortalToken();
    if (!token || !selectedUser) {
      Swal.fire({ icon: "error", title: "Not signed in", text: "Please sign in again.", confirmButtonColor: primaryGreen });
      return;
    }

    const problem = validateUserForm(editForm, false);
    if (problem) {
      warn(problem);
      return;
    }

    const body = {
      name: editForm.name.trim(),
      email: editForm.email.trim().toLowerCase(),
      phone: editForm.phone.trim() || null,
      role: editForm.role,
    };
    if (editForm.password) body.password = editForm.password;

    setSavingEdit(true);
    try {
      const res = await fetch(`/api/users/${selectedUser.id}`, {
        method: "PUT",
        headers: authJsonHeaders(token),
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Could not update user");
      }

      if (actor?.id && selectedUser.id === actor.id && data.data) {
        const next = { ...actor, ...data.data };
        updatePortalUser(next);
        window.dispatchEvent(new CustomEvent("lodit:user-updated", { detail: next }));
      }

      setOpenEdit(false);
      setSelectedUser(null);
      setEditForm(emptyUserForm());
      await fetchUsers();
      Swal.fire({
        icon: "success",
        title: "Account updated",
        text: data.data?.name ? `${data.data.name} was saved.` : "The account details were saved.",
        confirmButtonColor: primaryGreen,
        timer: 1600,
        showConfirmButton: false,
      });
    } catch (e) {
      Swal.fire({ icon: "error", title: "Update failed", text: e.message, confirmButtonColor: primaryGreen });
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

  const handleDeleteUser = async (user) => {
    if (!user) return;
    if (actor?.id && user.id === actor.id) {
      Swal.fire({
        icon: "warning",
        title: "Not allowed",
        text: "You cannot delete your own account.",
        confirmButtonColor: primaryGreen,
      });
      return;
    }

    const result = await Swal.fire({
      title: `Delete ${formatRole(user.role).toLowerCase()}?`,
      text: `Permanently remove "${user.name}"? This cannot be undone.`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#9B2C1A",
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
        throw new Error(data.message || "Could not delete user");
      }
      if (selectedUser?.id === user.id) {
        setOpenView(false);
        setOpenEdit(false);
        setSelectedUser(null);
      }
      if (users.length === 1 && page > 0) setPage(page - 1);
      else await fetchUsers();
      Swal.fire({
        icon: "success",
        title: "User deleted",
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
        color: accentGold,
      },
    ];
    if (row.id !== actor?.id) {
      actions.push({
        title: "Delete",
        icon: <DeleteIcon fontSize="small" />,
        onClick: () => handleDeleteUser(row),
        color: "#9B2C1A",
      });
    }
    return actions;
  };

  const viewFooter = selectedUser ? (
    <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap justifyContent="flex-end" sx={{ width: "100%" }}>
      <Button
        startIcon={<EditIcon />}
        onClick={() => openEditUser(selectedUser)}
        sx={{
          textTransform: "none",
          fontWeight: 700,
          borderRadius: "12px",
          minHeight: 44,
          px: 2,
          color: accentGold,
          border: "1px solid rgba(15,61,62,0.16)",
          bgcolor: "var(--kd-surface)",
          "&:hover": { bgcolor: "rgba(15,61,62,0.05)", borderColor: accentGold },
        }}
      >
        Edit
      </Button>
      {selectedUser.id !== actor?.id ? (
        <Button
          disabled={actionBusy}
          startIcon={actionBusy ? <CircularProgress size={14} color="inherit" /> : <DeleteIcon />}
          onClick={() => handleDeleteUser(selectedUser)}
          sx={{
            textTransform: "none",
            fontWeight: 700,
            borderRadius: "12px",
            minHeight: 44,
            px: 2.25,
            bgcolor: "rgba(155,44,26,0.08)",
            color: "#9B2C1A",
            border: "1px solid rgba(155,44,26,0.28)",
            "&:hover": { bgcolor: "rgba(155,44,26,0.14)", borderColor: "#9B2C1A" },
          }}
        >
          Delete {formatRole(selectedUser.role).toLowerCase()}
        </Button>
      ) : null}
    </Stack>
  ) : null;

  const emptyLabel =
    activeRole === "" ? "No users yet." : `No ${activeRoleTab.label.toLowerCase()} accounts yet.`;

  const createButtonLabel = "Create user";

  return (
    <Box
      sx={{
        ...usersListShellSx,
        background: `
          radial-gradient(ellipse 70% 42% at 100% 0%, rgba(31,107,92,0.1) 0%, transparent 55%),
          linear-gradient(180deg, #F6F9F7 0%, #EAF1ED 100%)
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
          <RoleTabs activeTab={activeTab} onChange={handleTabChange} tabs={ROLE_TABS} counts={counts} />
        </Box>
        <Button
          variant="contained"
          startIcon={<PersonAddIcon />}
          onClick={openCreateUser}
          sx={{
            ...primaryBtnSx,
            minHeight: 42,
            px: 2,
            py: 0.85,
            flexShrink: 0,
            width: { xs: "100%", sm: "auto" },
          }}
        >
          {createButtonLabel}
        </Button>
      </Stack>

      {error && (
        <Alert severity="error" sx={{ mb: 1.25, borderRadius: "12px", flexShrink: 0 }} onClose={() => setError(null)}>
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
          border: "1px solid rgba(15,61,62,0.1)",
          bgcolor: "var(--kd-surface)",
          boxShadow: "0 18px 36px -24px rgba(10,44,45,0.45)",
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
            opacity: refreshing ? 0.55 : 1,
            transition: "opacity 0.2s ease",
            pointerEvents: refreshing ? "none" : "auto",
          }}
        >
          {showSkeleton ? (
            <UsersCardSkeletonList count={Math.min(Math.max(rowsPerPage, 4), 6)} />
          ) : users.length === 0 ? (
            <Stack alignItems="center" sx={{ py: 6, px: 2 }}>
              <Typography sx={{ color: textSecondary, fontWeight: 600, textAlign: "center" }}>{emptyLabel}</Typography>
              <Button
                variant="text"
                startIcon={<PersonAddIcon />}
                onClick={openCreateUser}
                sx={{ mt: 1, color: accentGold, fontWeight: 700, textTransform: "none" }}
              >
                {createButtonLabel}
              </Button>
            </Stack>
          ) : (
            <Stack spacing={1.35} sx={{ p: { xs: 1.25, sm: 1.5 } }}>
              {users.map((row, idx) => (
                <Box key={`${dataVersion}-${row.id}`} sx={rowEnterSx(idx)}>
                  <UserMobileCard row={row} index={page * rowsPerPage + idx + 1} actions={rowActions(row)} />
                </Box>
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
            "& .MuiTableBody-root": {
              opacity: refreshing ? 0.55 : 1,
              transition: "opacity 0.2s ease",
              pointerEvents: refreshing ? "none" : "auto",
            },
          }}
        >
          <Table size="small" stickyHeader sx={{ minWidth: 640 }}>
            <TableHead>
              <TableRow
                sx={{
                  "& .MuiTableCell-head": {
                    bgcolor: "#F3F7F5",
                    color: textSecondary,
                    fontWeight: 800,
                    fontSize: "0.68rem",
                    textTransform: "uppercase",
                    letterSpacing: "0.1em",
                    borderBottom: `1px solid rgba(15,61,62,0.1)`,
                    py: 1.35,
                  },
                }}
              >
                <TableCell width={48}>#</TableCell>
                <TableCell>User</TableCell>
                <TableCell>Role</TableCell>
                <TableCell>Joined</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {showSkeleton ? (
                <UsersTableSkeletonRows count={Math.min(Math.max(rowsPerPage, 5), 10)} />
              ) : users.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} align="center" sx={{ py: 6 }}>
                    <Typography sx={{ color: textSecondary, fontWeight: 600 }}>{emptyLabel}</Typography>
                    <Button
                      variant="text"
                      startIcon={<PersonAddIcon />}
                      onClick={openCreateUser}
                      sx={{ mt: 1, color: accentGold, fontWeight: 700, textTransform: "none" }}
                    >
                      {createButtonLabel}
                    </Button>
                  </TableCell>
                </TableRow>
              ) : (
                users.map((row, idx) => (
                  <TableRow
                    key={`${dataVersion}-${row.id}`}
                    hover
                    sx={{
                      ...rowEnterSx(idx),
                      transition: "background 0.15s ease",
                      "&:hover": { bgcolor: "rgba(31,107,92,0.04)" },
                      "& td": { borderColor: "rgba(15,61,62,0.06)", py: 1.15 },
                    }}
                  >
                    <TableCell sx={{ fontWeight: 700, color: textMuted, fontSize: "0.8rem" }}>
                      {page * rowsPerPage + idx + 1}
                    </TableCell>
                    <TableCell>
                      <Stack direction="row" spacing={1.25} alignItems="center">
                        <UserAvatar name={row.name} role={row.role} size={40} />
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
                            {row.name || "—"}
                            {row.id === actor?.id ? (
                              <Typography
                                component="span"
                                sx={{ fontFamily: fontBody, fontSize: "0.72rem", fontWeight: 700, color: textMuted, ml: 0.75 }}
                              >
                                (you)
                              </Typography>
                            ) : null}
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
                      <JoinedText user={row} />
                    </TableCell>
                    <TableCell align="right">
                      <Stack direction="row" spacing={0.5} justifyContent="flex-end">
                        {rowActions(row).map((action) => (
                          <Tooltip key={action.title} title={action.title}>
                            <IconButton size="small" onClick={action.onClick} sx={{ ...actionIconSx, color: action.color }}>
                              {action.icon}
                            </IconButton>
                          </Tooltip>
                        ))}
                      </Stack>
                    </TableCell>
                  </TableRow>
                ))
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
            borderTop: `1px solid rgba(15,61,62,0.1)`,
            minHeight: 48,
            bgcolor: "#F6F9F7",
            "& .MuiTablePagination-toolbar": {
              fontFamily: fontBody,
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
        title={selectedUser?.name || "User details"}
        subtitle={`${formatRole(selectedUser?.role)} account overview`}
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
                bgcolor: "#F3F7F5",
                border: "1px solid rgba(15,61,62,0.08)",
              }}
            >
              <Stack direction="row" spacing={1.6} alignItems="center">
                <UserAvatar name={selectedUser.name} role={selectedUser.role} size={68} />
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
                    {selectedUser.name || "—"}
                  </Typography>
                  <Typography sx={{ fontFamily: fontBody, fontSize: "0.8rem", color: textSecondary, mt: 0.15 }}>
                    {selectedUser.email}
                  </Typography>
                  <Stack direction="row" spacing={0.75} alignItems="center" flexWrap="wrap" useFlexGap sx={{ mt: 0.85 }}>
                    <RoleBadge role={selectedUser.role} />
                  </Stack>
                </Box>
              </Stack>
            </Box>

            <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 1.15 }}>
              <DetailField icon={<PersonIcon fontSize="small" />} label="Full name" value={selectedUser.name} />
              <DetailField icon={<EmailIcon fontSize="small" />} label="Email" value={selectedUser.email} />
              <DetailField icon={<PhoneIcon fontSize="small" />} label="Phone" value={selectedUser.phone || "—"} />
              <DetailField icon={<BadgeIcon fontSize="small" />} label="Role" value={formatRole(selectedUser.role)} />
              <DetailField
                icon={<JoinedIcon fontSize="small" />}
                label="Joined"
                value={formatWhen(createdAtOf(selectedUser))}
              />
              <DetailField
                icon={<TimeIcon fontSize="small" />}
                label="Last updated"
                value={formatWhen(updatedAtOf(selectedUser))}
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
        title="Create user"
        subtitle="Add an admin or a field enumerator"
        icon={<PersonAddIcon />}
        maxWidth="md"
        footer={
          <>
            <Button onClick={closeDialogs} sx={ghostBtnSx} disabled={creating}>
              Cancel
            </Button>
            <Button
              variant="contained"
              onClick={handleCreateUser}
              disabled={creating}
              startIcon={creating ? <CircularProgress size={16} color="inherit" /> : <PersonAddIcon />}
              sx={primaryBtnSx}
            >
              {creating ? "Creating…" : `Create ${formatRole(createForm.role).toLowerCase()}`}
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
              bgcolor: "rgba(31,107,92,0.08)",
              border: "1px solid rgba(31,107,92,0.2)",
            }}
          >
            <Typography sx={{ fontFamily: fontBody, fontSize: "0.78rem", fontWeight: 700, color: primaryDark }}>
              {createForm.role === "admin"
                ? "Admins can sign in to this portal and manage every user."
                : "Enumerators collect field data and cannot sign in to this admin portal."}
            </Typography>
          </Box>
          <UserFormFields
            form={createForm}
            onChange={(key, value) => setCreateForm((prev) => ({ ...prev, [key]: value }))}
            showPassword={showPassword}
            onTogglePassword={() => setShowPassword((v) => !v)}
            passwordRequired
            autoCompletePrefix="collect-create-user"
          />
        </Stack>
      </PremiumDialog>

      <PremiumDialog
        open={openEdit}
        onClose={() => {
          if (!savingEdit) closeDialogs();
        }}
        title={selectedUser ? editRoleActionLabel(selectedUser.role) : "Edit user"}
        subtitle="Update the name, email, phone, role or password on this account"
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
              <UserAvatar name={selectedUser.name} role={selectedUser.role} size={44} />
              <Box sx={{ minWidth: 0 }}>
                <Typography sx={{ fontFamily: fontBody, fontWeight: 800, color: textPrimary }}>
                  {selectedUser.name}
                </Typography>
                <Stack direction="row" spacing={0.7} sx={{ mt: 0.45 }}>
                  <RoleBadge role={selectedUser.role} />
                </Stack>
              </Box>
            </Stack>
          ) : null}
          <UserFormFields
            form={editForm}
            onChange={(key, value) => setEditForm((prev) => ({ ...prev, [key]: value }))}
            showPassword={showPassword}
            onTogglePassword={() => setShowPassword((v) => !v)}
            passwordRequired={false}
            roleLocked={selectedUser?.id === actor?.id}
            autoCompletePrefix="collect-edit-user"
          />
        </Stack>
      </PremiumDialog>
    </Box>
  );
}
