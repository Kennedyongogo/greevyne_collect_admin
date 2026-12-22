import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Box,
  Typography,
  Button,
  TextField,
  Stack,
  IconButton,
  Tooltip,
  InputAdornment,
  CircularProgress,
} from "@mui/material";
import {
  ArrowBack as ArrowBackIcon,
  Visibility,
  VisibilityOff,
  PersonAdd as PersonAddIcon,
  Person as PersonIcon,
  Email as EmailIcon,
  Phone as PhoneIcon,
  Lock as LockIcon,
} from "@mui/icons-material";
import Swal from "sweetalert2";
import {
  formatRole,
  getActorFromStorage,
  getPortalToken,
  creatableRolesForKind,
  createRoleActionLabel,
  isAdminPortalRole,
  roleTabFor,
  primaryGreen,
  textSecondary,
  inputSx,
  primaryBtnSx,
  ghostBtnSx,
  pageShellSx,
} from "./usersShared";
import { UsersHero, FormSection, fadeUp } from "./usersUi";

const initialForm = (lockedRole = null) => ({
  email: "",
  password: "",
  full_name: "",
  phone: "",
  role: lockedRole || "admin",
});

export default function UsersCreate() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const roleParam = String(searchParams.get("role") || "").trim().toLowerCase();
  const lockedRole = isAdminPortalRole(roleParam) ? roleParam : "admin";

  const [form, setForm] = useState(() => initialForm(lockedRole));
  const [showPassword, setShowPassword] = useState(false);
  const [saving, setSaving] = useState(false);

  const actor = getActorFromStorage();
  const creatableRoles = useMemo(() => creatableRolesForKind(actor?.role), [actor?.role]);
  const allowedRoles = useMemo(() => {
    if (lockedRole && creatableRoles.includes(lockedRole)) return [lockedRole];
    return creatableRoles;
  }, [creatableRoles, lockedRole]);
  const createLabel = createRoleActionLabel(form.role || lockedRole || "admin");
  const lockedRoleTab = roleTabFor(form.role || lockedRole);

  useEffect(() => {
    setForm(initialForm(lockedRole));
  }, [lockedRole]);

  useEffect(() => {
    if (!allowedRoles.length) return;
    if (!allowedRoles.includes(form.role)) {
      setForm((prev) => ({ ...prev, role: allowedRoles[0] }));
    }
  }, [allowedRoles, form.role]);

  const listPath = `/users?role=${encodeURIComponent(lockedRole)}`;
  const goBack = () => navigate(listPath);

  const handleSubmit = async (e) => {
    e.preventDefault();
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
    if (!allowedRoles.includes(form.role)) {
      Swal.fire({
        icon: "error",
        title: "Invalid role",
        text: `This page creates ${formatRole(lockedRole)} accounts only.`,
        confirmButtonColor: primaryGreen,
      });
      return;
    }
    if (!form.email?.trim() || !form.password || !form.full_name?.trim() || !form.role) {
      Swal.fire({
        icon: "error",
        title: "Missing fields",
        text: "Email, password, full name, and role are required.",
        confirmButtonColor: primaryGreen,
      });
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          email: form.email.trim(),
          password: form.password,
          full_name: form.full_name.trim(),
          phone: form.phone?.trim() || "",
          role: form.role,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Could not create user");
      }

      await Swal.fire({
        icon: "success",
        title: `${lockedRoleTab?.label || formatRole(form.role)} created`,
        text: data.data?.full_name
          ? `${data.data.full_name} was added successfully.`
          : "The account was created.",
        confirmButtonColor: primaryGreen,
        timer: 2000,
        showConfirmButton: false,
      });

      navigate(listPath, { replace: true });
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Create failed",
        text: err.message,
        confirmButtonColor: primaryGreen,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Box component="form" onSubmit={handleSubmit} sx={pageShellSx}>
      <UsersHero
        title={createLabel}
        subtitle={`Add a new ${lockedRoleTab?.label || formatRole(lockedRole)} account`}
        icon={<PersonAddIcon sx={{ fontSize: 22, color: "#fff" }} />}
        actions={
          <Tooltip title="Back to users">
            <IconButton
              onClick={goBack}
              type="button"
              aria-label="Back to users"
              sx={{
                color: "#fff",
                bgcolor: "rgba(255,255,255,0.15)",
                border: "1px solid rgba(255,255,255,0.22)",
                "&:hover": { bgcolor: "rgba(255,255,255,0.28)" },
              }}
            >
              <ArrowBackIcon />
            </IconButton>
          </Tooltip>
        }
      />

      <Stack
        spacing={2}
        component={motion.div}
        variants={fadeUp}
        custom={1}
        initial="hidden"
        animate="visible"
        sx={{ maxWidth: 720, width: "100%", mx: "auto" }}
      >
        <FormSection title="Account details">
          <Stack spacing={2}>
            <TextField
              label="Email address"
              type="email"
              required
              fullWidth
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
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
              label="Password"
              required
              fullWidth
              type={showPassword ? "text" : "password"}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <LockIcon sx={{ color: primaryGreen, fontSize: 20 }} />
                  </InputAdornment>
                ),
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton
                      onClick={() => setShowPassword((v) => !v)}
                      edge="end"
                      sx={{ color: textSecondary }}
                    >
                      {showPassword ? <VisibilityOff fontSize="small" /> : <Visibility fontSize="small" />}
                    </IconButton>
                  </InputAdornment>
                ),
              }}
              sx={inputSx}
            />
            <TextField
              label="Full name"
              required
              fullWidth
              value={form.full_name}
              onChange={(e) => setForm({ ...form, full_name: e.target.value })}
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
              label="Phone"
              fullWidth
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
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
              label="Role"
              fullWidth
              value={formatRole(form.role)}
              InputProps={{ readOnly: true }}
              helperText="Role is fixed from the users tab you came from."
              sx={inputSx}
            />
          </Stack>
        </FormSection>

        <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} justifyContent="flex-end">
          <Button type="button" onClick={goBack} sx={ghostBtnSx}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="contained"
            disabled={saving || !allowedRoles.length}
            startIcon={saving ? <CircularProgress size={16} color="inherit" /> : <PersonAddIcon />}
            sx={primaryBtnSx}
          >
            {saving ? "Creating…" : createLabel}
          </Button>
        </Stack>

        {!allowedRoles.length ? (
          <Typography sx={{ color: textSecondary, fontSize: "0.85rem", textAlign: "center" }}>
            You do not have permission to create this role.
          </Typography>
        ) : null}
      </Stack>
    </Box>
  );
}
