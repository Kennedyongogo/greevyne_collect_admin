import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Alert,
  Box,
  Button,
  Divider,
  IconButton,
  InputAdornment,
  ListItemIcon,
  Menu,
  MenuItem,
  Skeleton,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import {
  AddRounded,
  ArchiveRounded,
  ContentCopyRounded,
  DeleteOutlineRounded,
  DescriptionRounded,
  EditNoteRounded,
  GroupAddRounded,
  MoreVertRounded,
  PublishRounded,
  SearchRounded,
  TableViewRounded,
  UnpublishedRounded,
  VisibilityRounded,
} from "@mui/icons-material";
import { apiRequest } from "../../lib/api";
import useLiveRefresh from "../../lib/useLiveRefresh";
import { RoleTabs, PremiumDialog } from "../Users/usersUi";
import AssignDialog from "./AssignDialog";
import {
  accentGold,
  fontBody,
  ghostBtnSx,
  inputSx,
  primaryBtnSx,
  primaryGreen,
  textMuted,
  textPrimary,
  textSecondary,
} from "../Users/usersShared";
import {
  STATUS_TABS,
  StatusChip,
  accentTopSx,
  alertError,
  confirmDanger,
  formatDateTime,
  formsPageSx,
  panelSx,
  toastSuccess,
} from "./formsUi";

const EMPTY_FORM = { title: "", code: "", description: "" };

function Stat({ label, value }) {
  return (
    <Box sx={{ minWidth: 0 }}>
      <Typography sx={{ fontFamily: fontBody, fontWeight: 800, color: textPrimary, fontSize: "1.05rem", lineHeight: 1.1 }}>{value}</Typography>
      <Typography sx={{ fontFamily: fontBody, color: textMuted, fontSize: "0.7rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em" }}>
        {label}
      </Typography>
    </Box>
  );
}

function FormCardSkeleton() {
  return (
    <Box sx={{ ...panelSx, p: 2 }}>
      <Stack direction="row" spacing={1} sx={{ mb: 1.5 }}>
        <Skeleton variant="rounded" width={70} height={24} sx={{ borderRadius: 99 }} />
        <Skeleton variant="rounded" width={34} height={24} sx={{ borderRadius: 99 }} />
      </Stack>
      <Skeleton width="80%" height={28} />
      <Skeleton width="40%" height={18} />
      <Skeleton width="95%" height={18} sx={{ mt: 1 }} />
      <Stack direction="row" spacing={3} sx={{ mt: 2 }}>
        <Skeleton width={50} height={36} />
        <Skeleton width={50} height={36} />
        <Skeleton width={50} height={36} />
      </Stack>
      <Skeleton variant="rounded" height={36} sx={{ mt: 2, borderRadius: "10px" }} />
    </Box>
  );
}

function FormCard({ form, onOpenMenu, onAssign, navigate }) {
  return (
    <Box sx={{ ...panelSx, ...accentTopSx, p: 2, display: "flex", flexDirection: "column", minWidth: 0 }}>
      <Stack direction="row" alignItems="center" spacing={0.75} sx={{ mb: 1 }}>
        <StatusChip status={form.status} />
        <Typography sx={{ fontFamily: fontBody, fontSize: "0.75rem", fontWeight: 700, color: textMuted }}>v{form.version}</Typography>
        <Box sx={{ flex: 1 }} />
        <IconButton size="small" onClick={(e) => onOpenMenu(e.currentTarget, form)} aria-label="More actions">
          <MoreVertRounded fontSize="small" />
        </IconButton>
      </Stack>
      <Typography
        sx={{ fontFamily: fontBody, fontWeight: 800, color: textPrimary, fontSize: "1rem", lineHeight: 1.3, cursor: "pointer" }}
        onClick={() => navigate(`/forms/${form.id}/edit`)}
      >
        {form.title}
      </Typography>
      {form.code ? (
        <Typography sx={{ fontFamily: "monospace", fontSize: "0.78rem", color: accentGold, fontWeight: 700, mt: 0.25 }}>{form.code}</Typography>
      ) : null}
      {form.description ? (
        <Typography
          sx={{
            color: textSecondary,
            fontSize: "0.82rem",
            mt: 0.75,
            display: "-webkit-box",
            WebkitLineClamp: 2,
            WebkitBoxOrient: "vertical",
            overflow: "hidden",
          }}
        >
          {form.description}
        </Typography>
      ) : null}
      <Stack direction="row" spacing={3} sx={{ mt: 1.75 }}>
        <Stat label="Questions" value={form.question_count} />
        <Box onClick={() => onAssign(form)} sx={{ cursor: "pointer", "&:hover p:first-of-type": { color: accentGold } }}>
          <Stat label="Enumerators" value={form.assigned_count ?? 0} />
        </Box>
        <Stat label="Submissions" value={form.submission_count} />
      </Stack>
      {form.status === "published" && !form.assigned_count ? (
        <Typography sx={{ color: "#A87800", fontSize: "0.75rem", fontWeight: 700, mt: 1 }}>
          Published but not assigned — no enumerator can see it yet.
        </Typography>
      ) : null}
      <Typography sx={{ color: textMuted, fontSize: "0.74rem", mt: 1.25 }}>Updated {formatDateTime(form.updated_at)}</Typography>
      <Box sx={{ flex: 1 }} />
      <Divider sx={{ my: 1.5, borderColor: "rgba(15,61,62,0.08)" }} />
      <Stack direction="row" spacing={1}>
        <Button
          size="small"
          startIcon={<EditNoteRounded />}
          onClick={() => navigate(`/forms/${form.id}/edit`)}
          sx={{ ...ghostBtnSx, color: primaryGreen, flex: 1 }}
        >
          Build
        </Button>
        <Button
          size="small"
          startIcon={<VisibilityRounded />}
          onClick={() => navigate(`/forms/${form.id}/fill`)}
          sx={{ ...ghostBtnSx, color: primaryGreen, flex: 1 }}
        >
          Preview
        </Button>
        <Button
          size="small"
          startIcon={<TableViewRounded />}
          onClick={() => navigate(`/forms/${form.id}/data`)}
          sx={{ ...ghostBtnSx, color: primaryGreen, flex: 1 }}
        >
          Data
        </Button>
      </Stack>
    </Box>
  );
}

export default function FormsList() {
  const navigate = useNavigate();
  const [forms, setForms] = useState(null);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState(0);
  const [search, setSearch] = useState("");
  const [menu, setMenu] = useState(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [draft, setDraft] = useState(EMPTY_FORM);
  const [busy, setBusy] = useState(false);
  const [assignForm, setAssignForm] = useState(null);

  const load = useCallback(async ({ silent = false } = {}) => {
    try {
      const res = await apiRequest("/forms");
      setForms(res.data || []);
      setError("");
    } catch (e) {
      if (silent) return;
      setError(e.message);
      setForms((prev) => prev || []);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useLiveRefresh(load);

  const counts = useMemo(() => {
    if (!forms) return null;
    const out = { all: forms.length, draft: 0, published: 0, closed: 0 };
    forms.forEach((f) => {
      out[f.status] = (out[f.status] || 0) + 1;
    });
    return out;
  }, [forms]);

  const visible = useMemo(() => {
    const status = STATUS_TABS[activeTab].value;
    const term = search.trim().toLowerCase();
    return (forms || []).filter(
      (f) =>
        (!status || f.status === status) &&
        (!term || f.title.toLowerCase().includes(term) || String(f.code || "").toLowerCase().includes(term))
    );
  }, [forms, activeTab, search]);

  const closeMenu = () => setMenu(null);

  const runAction = async (action) => {
    const form = menu?.form;
    closeMenu();
    if (!form) return;
    try {
      if (action === "delete") {
        const ok = await confirmDanger(
          "Delete form?",
          `"${form.title}" and its ${form.submission_count} submission(s) will be permanently removed.`
        );
        if (!ok) return;
        await apiRequest(`/forms/${form.id}`, { method: "DELETE" });
        toastSuccess("Form deleted");
      } else if (action === "duplicate") {
        const res = await apiRequest(`/forms/${form.id}/duplicate`, { method: "POST" });
        toastSuccess("Form duplicated", `"${res.data.title}" was created as a draft.`);
      } else if (action === "assign") {
        setAssignForm(form);
        return;
      } else {
        const res = await apiRequest(`/forms/${form.id}/status`, { method: "PATCH", body: { status: action } });
        toastSuccess(
          res.message,
          action === "published" && !form.assigned_count ? "Assign enumerators so they can see it in the mobile app." : undefined
        );
      }
      load();
    } catch (e) {
      alertError("Action failed", e.message);
    }
  };

  const createForm = async () => {
    if (!draft.title.trim()) {
      alertError("Title required", "Give the form a title.");
      return;
    }
    setBusy(true);
    try {
      const res = await apiRequest("/forms", {
        method: "POST",
        body: {
          title: draft.title.trim(),
          code: draft.code.trim() || null,
          description: draft.description.trim() || null,
          schema: { sections: [{ id: "s1", title: "Section 1", fields: [] }] },
        },
      });
      setCreateOpen(false);
      setDraft(EMPTY_FORM);
      navigate(`/forms/${res.data.id}/edit`);
    } catch (e) {
      alertError("Could not create form", e.message);
    } finally {
      setBusy(false);
    }
  };

  const menuForm = menu?.form;

  return (
    <Box sx={formsPageSx}>
      <Stack direction={{ xs: "column", sm: "row" }} spacing={1} alignItems={{ xs: "stretch", sm: "center" }} sx={{ mb: 1.25 }}>
        <Box sx={{ flex: 1, minWidth: 0, "& > *": { mb: "0 !important" } }}>
          <RoleTabs activeTab={activeTab} onChange={(_, i) => setActiveTab(i)} tabs={STATUS_TABS} counts={counts} />
        </Box>
        <Button
          variant="contained"
          startIcon={<AddRounded />}
          onClick={() => setCreateOpen(true)}
          sx={{ ...primaryBtnSx, minHeight: 42, px: 2, py: 0.85, flexShrink: 0, width: { xs: "100%", sm: "auto" } }}
        >
          New form
        </Button>
      </Stack>

      <TextField
        fullWidth
        size="small"
        placeholder="Search forms by title or code"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        sx={{ ...inputSx, mb: 1.5, "& .MuiOutlinedInput-root": { ...inputSx["& .MuiOutlinedInput-root"], minHeight: 42 } }}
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

      {error ? (
        <Alert severity="error" sx={{ mb: 1.5, borderRadius: "12px" }} onClose={() => setError("")}>
          {error}
        </Alert>
      ) : null}

      <Box sx={{ display: "grid", gap: 1.5, gridTemplateColumns: { xs: "1fr", sm: "repeat(2, minmax(0, 1fr))", lg: "repeat(3, minmax(0, 1fr))" } }}>
        {forms == null
          ? Array.from({ length: 3 }, (_, i) => <FormCardSkeleton key={i} />)
          : visible.map((form) => (
              <FormCard
                key={form.id}
                form={form}
                navigate={navigate}
                onAssign={setAssignForm}
                onOpenMenu={(anchor, f) => setMenu({ anchor, form: f })}
              />
            ))}
      </Box>

      {forms != null && visible.length === 0 ? (
        <Stack alignItems="center" sx={{ ...panelSx, py: 6, px: 2 }}>
          <DescriptionRounded sx={{ fontSize: 40, color: "rgba(15,61,62,0.25)" }} />
          <Typography sx={{ color: textSecondary, fontWeight: 600, mt: 1, textAlign: "center" }}>
            {forms.length === 0 ? "No forms yet. Create your first questionnaire." : "No forms match this filter."}
          </Typography>
          {forms.length === 0 ? (
            <Button startIcon={<AddRounded />} onClick={() => setCreateOpen(true)} sx={{ mt: 1, color: accentGold, fontWeight: 700, textTransform: "none" }}>
              New form
            </Button>
          ) : null}
        </Stack>
      ) : null}

      <Menu anchorEl={menu?.anchor} open={Boolean(menu)} onClose={closeMenu} slotProps={{ paper: { sx: { borderRadius: "12px", minWidth: 200 } } }}>
        <MenuItem onClick={() => runAction("assign")}>
          <ListItemIcon>
            <GroupAddRounded fontSize="small" />
          </ListItemIcon>
          Assign enumerators
        </MenuItem>
        {menuForm?.status !== "published" ? (
          <MenuItem onClick={() => runAction("published")}>
            <ListItemIcon>
              <PublishRounded fontSize="small" />
            </ListItemIcon>
            {menuForm?.status === "closed" ? "Reopen (publish)" : "Publish"}
          </MenuItem>
        ) : null}
        {menuForm?.status === "published" ? (
          <MenuItem onClick={() => runAction("closed")}>
            <ListItemIcon>
              <ArchiveRounded fontSize="small" />
            </ListItemIcon>
            Close to new data
          </MenuItem>
        ) : null}
        {menuForm?.status !== "draft" ? (
          <MenuItem onClick={() => runAction("draft")}>
            <ListItemIcon>
              <UnpublishedRounded fontSize="small" />
            </ListItemIcon>
            Move back to draft
          </MenuItem>
        ) : null}
        <MenuItem onClick={() => runAction("duplicate")}>
          <ListItemIcon>
            <ContentCopyRounded fontSize="small" />
          </ListItemIcon>
          Duplicate
        </MenuItem>
        <Divider />
        <MenuItem onClick={() => runAction("delete")} sx={{ color: "#9B2C1A" }}>
          <ListItemIcon>
            <DeleteOutlineRounded fontSize="small" sx={{ color: "#9B2C1A" }} />
          </ListItemIcon>
          Delete
        </MenuItem>
      </Menu>

      <AssignDialog
        form={assignForm}
        open={Boolean(assignForm)}
        onClose={() => setAssignForm(null)}
        onSaved={(count) => setForms((prev) => prev.map((f) => (f.id === assignForm?.id ? { ...f, assigned_count: count } : f)))}
      />

      <PremiumDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="New form"
        subtitle="You will add sections and questions next"
        icon={<DescriptionRounded />}
        footer={
          <>
            <Button onClick={() => setCreateOpen(false)} sx={ghostBtnSx}>
              Cancel
            </Button>
            <Button variant="contained" onClick={createForm} disabled={busy} sx={primaryBtnSx}>
              {busy ? "Creating…" : "Create and build"}
            </Button>
          </>
        }
      >
        <Stack spacing={2}>
          <TextField label="Form title" value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} sx={inputSx} autoFocus />
          <TextField
            label="Form code (optional)"
            helperText="Short ID used in exports, e.g. CAF2014"
            value={draft.code}
            onChange={(e) => setDraft({ ...draft, code: e.target.value.replace(/\s+/g, "_") })}
            sx={inputSx}
          />
          <TextField
            label="Description (optional)"
            multiline
            minRows={2}
            value={draft.description}
            onChange={(e) => setDraft({ ...draft, description: e.target.value })}
            sx={inputSx}
          />
        </Stack>
      </PremiumDialog>
    </Box>
  );
}
