import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Alert, Box, Button, Checkbox, InputAdornment, Skeleton, Stack, TextField, Typography } from "@mui/material";
import { GroupAddRounded, PersonAddRounded, SearchRounded } from "@mui/icons-material";
import { apiRequest } from "../../lib/api";
import { PremiumDialog, UserAvatar } from "../Users/usersUi";
import { accentGold, fontBody, ghostBtnSx, inputSx, primaryBtnSx, textMuted, textPrimary, textSecondary, warmCream } from "../Users/usersShared";
import { alertError, toastSuccess } from "./formsUi";

/** Picks which enumerators can download and fill a form in the mobile app. */
export default function AssignDialog({ form, open, onClose, onSaved }) {
  const navigate = useNavigate();
  const [enumerators, setEnumerators] = useState(null);
  const [selected, setSelected] = useState(new Set());
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open || !form?.id) return undefined;
    let alive = true;
    setEnumerators(null);
    setSearch("");
    setError("");
    apiRequest(`/forms/${form.id}/assignments`)
      .then((res) => {
        if (!alive) return;
        setEnumerators(res.data.enumerators || []);
        setSelected(new Set(res.data.assigned_ids || []));
      })
      .catch((e) => alive && setError(e.message));
    return () => {
      alive = false;
    };
  }, [open, form?.id]);

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase();
    return (enumerators || []).filter(
      (u) => !term || [u.name, u.email, u.phone].some((v) => String(v || "").toLowerCase().includes(term))
    );
  }, [enumerators, search]);

  const toggle = (id) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const allVisibleSelected = visible.length > 0 && visible.every((u) => selected.has(u.id));
  const toggleAllVisible = () =>
    setSelected((prev) => {
      const next = new Set(prev);
      visible.forEach((u) => (allVisibleSelected ? next.delete(u.id) : next.add(u.id)));
      return next;
    });

  const save = async () => {
    setSaving(true);
    try {
      const res = await apiRequest(`/forms/${form.id}/assignments`, { method: "PUT", body: { user_ids: [...selected] } });
      toastSuccess(res.message);
      onSaved?.(selected.size);
      onClose();
    } catch (e) {
      alertError("Could not save assignments", e.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <PremiumDialog
      open={open}
      onClose={onClose}
      title="Assign enumerators"
      subtitle={form?.title}
      icon={<GroupAddRounded />}
      footer={
        <>
          <Typography sx={{ mr: "auto", fontFamily: fontBody, fontWeight: 700, fontSize: "0.85rem", color: textSecondary }}>
            {selected.size} selected
          </Typography>
          <Button onClick={onClose} sx={ghostBtnSx}>
            Cancel
          </Button>
          <Button variant="contained" onClick={save} disabled={saving || enumerators == null} sx={primaryBtnSx}>
            {saving ? "Saving…" : "Save"}
          </Button>
        </>
      }
    >
      <Typography sx={{ color: textSecondary, fontSize: "0.84rem", mb: 1.5 }}>
        Only the enumerators ticked here will see this form in the mobile app
        {form?.status === "published" ? "." : ", once it is published."}
      </Typography>

      {error ? (
        <Alert severity="error" sx={{ borderRadius: "12px", mb: 1.5 }}>
          {error}
        </Alert>
      ) : null}

      {enumerators != null && enumerators.length === 0 ? (
        <Stack alignItems="center" sx={{ py: 4 }}>
          <Typography sx={{ color: textSecondary, fontWeight: 600, textAlign: "center" }}>There are no enumerator accounts yet.</Typography>
          <Button
            startIcon={<PersonAddRounded />}
            onClick={() => {
              onClose();
              navigate("/users");
            }}
            sx={{ mt: 1, color: accentGold, fontWeight: 700, textTransform: "none" }}
          >
            Create an enumerator
          </Button>
        </Stack>
      ) : (
        <>
          <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }}>
            <TextField
              fullWidth
              size="small"
              placeholder="Search by name, email or phone"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              sx={{ ...inputSx, "& .MuiOutlinedInput-root": { ...inputSx["& .MuiOutlinedInput-root"], minHeight: 42 } }}
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchRounded sx={{ color: textMuted }} />
                    </InputAdornment>
                  ),
                },
              }}
            />
            <Button onClick={toggleAllVisible} disabled={!visible.length} sx={{ ...ghostBtnSx, whiteSpace: "nowrap", flexShrink: 0 }}>
              {allVisibleSelected ? "Clear" : "Select all"}
            </Button>
          </Stack>

          <Box sx={{ maxHeight: 360, overflowY: "auto", border: "1px solid rgba(15,61,62,0.1)", borderRadius: "14px" }}>
            {enumerators == null
              ? Array.from({ length: 4 }, (_, i) => (
                  <Stack key={i} direction="row" spacing={1.25} alignItems="center" sx={{ px: 1.5, py: 1.1 }}>
                    <Skeleton variant="circular" width={36} height={36} />
                    <Box sx={{ flex: 1 }}>
                      <Skeleton width="45%" height={20} />
                      <Skeleton width="65%" height={16} />
                    </Box>
                  </Stack>
                ))
              : visible.map((user) => {
                  const checked = selected.has(user.id);
                  return (
                    <Stack
                      key={user.id}
                      direction="row"
                      spacing={1.25}
                      alignItems="center"
                      onClick={() => toggle(user.id)}
                      sx={{
                        px: 1.5,
                        py: 0.9,
                        cursor: "pointer",
                        borderBottom: "1px solid rgba(15,61,62,0.06)",
                        bgcolor: checked ? "rgba(31,107,92,0.06)" : "transparent",
                        "&:hover": { bgcolor: checked ? "rgba(31,107,92,0.1)" : warmCream },
                        "&:last-of-type": { borderBottom: "none" },
                      }}
                    >
                      <UserAvatar name={user.name} role="enumerator" size={36} />
                      <Box sx={{ flex: 1, minWidth: 0 }}>
                        <Typography sx={{ fontFamily: fontBody, fontWeight: 700, color: textPrimary, fontSize: "0.9rem" }}>{user.name}</Typography>
                        <Typography sx={{ color: textMuted, fontSize: "0.78rem", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                          {[user.email, user.phone].filter(Boolean).join(" · ")}
                        </Typography>
                      </Box>
                      <Checkbox checked={checked} tabIndex={-1} sx={{ "&.Mui-checked": { color: accentGold } }} />
                    </Stack>
                  );
                })}
            {enumerators != null && visible.length === 0 ? (
              <Typography sx={{ color: textMuted, textAlign: "center", py: 3, fontSize: "0.85rem" }}>No enumerators match “{search}”.</Typography>
            ) : null}
          </Box>
        </>
      )}
    </PremiumDialog>
  );
}
