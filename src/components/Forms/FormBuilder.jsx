import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  Alert,
  Box,
  Button,
  IconButton,
  Skeleton,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import {
  AddRounded,
  ArrowBackRounded,
  ArrowDownwardRounded,
  ArrowUpwardRounded,
  DeleteOutlineRounded,
  DescriptionRounded,
  GroupAddRounded,
  PublishRounded,
  SaveRounded,
  TuneRounded,
  VisibilityRounded,
} from "@mui/icons-material";
import { apiRequest } from "../../lib/api";
import { PremiumDialog } from "../Users/usersUi";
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
  warmCream,
} from "../Users/usersShared";
import { StatusChip, alertError, confirmDanger, formsPageSx, panelSx, accentTopSx, toastSuccess } from "./formsUi";
import { countQuestions, earlierFields, formKeys, newId, typeLabel, uniqueKey } from "./formLogic";
import {
  ADD_TYPE_GROUPS,
  FieldCard,
  newBuilderField,
  removeRuleRefs,
  renameInFields,
  stripBuilderProps,
  withUids,
} from "./builderParts";

function dropNewFlags(schema) {
  const clear = (field) => {
    const next = { ...field };
    delete next.__new;
    if (next.table) next.table = { ...next.table, columns: next.table.columns.map(clear) };
    return next;
  };
  return { ...schema, sections: schema.sections.map((s) => ({ ...s, fields: s.fields.map(clear) })) };
}

/** Applies `fn` to every top-level field list and every table's column list. */
function mapAllFieldLists(schema, fn) {
  return {
    ...schema,
    sections: schema.sections.map((s) => ({
      ...s,
      fields: fn(s.fields).map((f) => (f.table ? { ...f, table: { ...f.table, columns: fn(f.table.columns) } } : f)),
    })),
  };
}

function dependentsOf(schema, key) {
  const out = [];
  schema.sections.forEach((s) =>
    s.fields.forEach((f) => {
      if (f.relevant?.rules?.some((r) => r.field === key)) out.push(f.label || f.key);
      (f.table?.columns || []).forEach((c) => {
        if (c.relevant?.rules?.some((r) => r.field === key)) out.push(`${f.label || f.key} › ${c.label || c.key}`);
      });
    })
  );
  return out;
}

function BuilderSkeleton() {
  return (
    <Box sx={formsPageSx}>
      <Skeleton variant="rounded" height={64} sx={{ borderRadius: "18px", mb: 1.5 }} />
      <Box sx={{ display: "grid", gap: 1.5, gridTemplateColumns: { xs: "1fr", md: "280px minmax(0, 1fr)" } }}>
        <Skeleton variant="rounded" height={320} sx={{ borderRadius: "18px" }} />
        <Skeleton variant="rounded" height={480} sx={{ borderRadius: "18px" }} />
      </Box>
    </Box>
  );
}

export default function FormBuilder() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [form, setForm] = useState(null);
  const [schema, setSchema] = useState(null);
  const [sectionIdx, setSectionIdx] = useState(0);
  const [expanded, setExpanded] = useState(null);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [assignOpen, setAssignOpen] = useState(false);
  const [meta, setMeta] = useState({ title: "", code: "", description: "" });

  useEffect(() => {
    let alive = true;
    apiRequest(`/forms/${id}`)
      .then((res) => {
        if (!alive) return;
        setForm(res.data);
        setMeta({ title: res.data.title || "", code: res.data.code || "", description: res.data.description || "" });
        const loaded = withUids(res.data.schema?.sections?.length ? res.data.schema : { sections: [{ id: "s1", title: "Section 1", fields: [] }] });
        setSchema(loaded);
      })
      .catch((e) => alive && setLoadError(e.message));
    return () => {
      alive = false;
    };
  }, [id]);

  useEffect(() => {
    if (!dirty) return undefined;
    const warn = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const change = useCallback((updater) => {
    setSchema((prev) => updater(prev));
    setDirty(true);
  }, []);

  const fieldsByKey = useMemo(() => {
    const map = {};
    (schema?.sections || []).forEach((s) => s.fields.forEach((f) => (map[f.key] = f)));
    return map;
  }, [schema]);

  if (loadError) {
    return (
      <Box sx={formsPageSx}>
        <Alert severity="error" sx={{ borderRadius: "12px" }}>
          {loadError}
        </Alert>
      </Box>
    );
  }
  if (!schema || !form) return <BuilderSkeleton />;

  const section = schema.sections[sectionIdx] || schema.sections[0];
  const allKeys = formKeys(schema);

  /* ---------------- section actions ---------------- */
  const updateSection = (patch) =>
    change((prev) => ({ ...prev, sections: prev.sections.map((s, i) => (i === sectionIdx ? { ...s, ...patch } : s)) }));

  const addSection = () => {
    change((prev) => ({
      ...prev,
      sections: [...prev.sections, { id: newId(), title: `Section ${prev.sections.length + 1}`, fields: [] }],
    }));
    setSectionIdx(schema.sections.length);
  };

  const moveSection = (dir) => {
    const target = sectionIdx + dir;
    if (target < 0 || target >= schema.sections.length) return;
    change((prev) => {
      const sections = [...prev.sections];
      [sections[sectionIdx], sections[target]] = [sections[target], sections[sectionIdx]];
      return { ...prev, sections };
    });
    setSectionIdx(target);
  };

  const deleteSection = async () => {
    if (schema.sections.length === 1) {
      alertError("Cannot delete", "A form needs at least one section.");
      return;
    }
    if (section.fields.length) {
      const ok = await confirmDanger("Delete section?", `"${section.title}" and its ${section.fields.length} question(s) will be removed from the form.`);
      if (!ok) return;
    }
    change((prev) => {
      let next = { ...prev, sections: prev.sections.filter((_, i) => i !== sectionIdx) };
      section.fields.forEach((f) => {
        next = mapAllFieldLists(next, (list) => removeRuleRefs(list, f.key));
      });
      return next;
    });
    setSectionIdx(Math.max(0, sectionIdx - 1));
  };

  /* ---------------- field actions ---------------- */
  const setFields = (updater) =>
    change((prev) => ({
      ...prev,
      sections: prev.sections.map((s, i) => (i === sectionIdx ? { ...s, fields: updater(s.fields) } : s)),
    }));

  const updateField = (fIdx, next) => {
    const old = section.fields[fIdx];
    change((prev) => {
      let out = {
        ...prev,
        sections: prev.sections.map((s, i) => (i === sectionIdx ? { ...s, fields: s.fields.map((f, j) => (j === fIdx ? next : f)) } : s)),
      };
      if (old.key !== next.key) out = mapAllFieldLists(out, (list) => renameInFields(list, old.key, next.key));
      return out;
    });
  };

  const addField = (type) => {
    const field = newBuilderField(type, allKeys);
    setFields((fields) => [...fields, field]);
    setExpanded(field.__uid);
    setTimeout(() => document.getElementById(`field-${field.__uid}`)?.scrollIntoView({ behavior: "smooth", block: "center" }), 60);
  };

  const moveField = (fIdx, dir) => {
    const target = fIdx + dir;
    if (target < 0 || target >= section.fields.length) return;
    setFields((fields) => {
      const next = [...fields];
      [next[fIdx], next[target]] = [next[target], next[fIdx]];
      return next;
    });
  };

  const moveToSection = (fIdx, target) => {
    if (target === sectionIdx) return;
    const field = section.fields[fIdx];
    change((prev) => ({
      ...prev,
      sections: prev.sections.map((s, i) => {
        if (i === sectionIdx) return { ...s, fields: s.fields.filter((_, j) => j !== fIdx) };
        if (i === target) return { ...s, fields: [...s.fields, field] };
        return s;
      }),
    }));
    setSectionIdx(target);
  };

  const duplicateField = (fIdx) => {
    const field = section.fields[fIdx];
    const copy = {
      ...JSON.parse(JSON.stringify(field)),
      key: uniqueKey(`${field.key}_copy`.slice(0, 60), allKeys),
      label: field.label ? `${field.label} (copy)` : "",
      __uid: newId(),
    };
    if (copy.table) copy.table.columns = copy.table.columns.map((c) => ({ ...c, __uid: newId() }));
    setFields((fields) => [...fields.slice(0, fIdx + 1), copy, ...fields.slice(fIdx + 1)]);
    setExpanded(copy.__uid);
  };

  const deleteField = async (fIdx) => {
    const field = section.fields[fIdx];
    const dependents = dependentsOf(schema, field.key);
    if (dependents.length || field.label) {
      const text = dependents.length
        ? `These questions are shown based on "${field.label || field.key}": ${dependents.join("; ")}. Their conditions on it will be removed.`
        : `"${field.label}" will be removed from the form.`;
      const ok = await confirmDanger("Delete question?", text);
      if (!ok) return;
    }
    change((prev) => {
      const out = {
        ...prev,
        sections: prev.sections.map((s, i) => (i === sectionIdx ? { ...s, fields: s.fields.filter((_, j) => j !== fIdx) } : s)),
      };
      return mapAllFieldLists(out, (list) => removeRuleRefs(list, field.key));
    });
  };

  /* ---------------- persistence ---------------- */
  const save = async ({ quiet = false } = {}) => {
    if (form.status !== "draft" && dirty && !quiet) {
      const ok = await confirmDanger(
        "Save changes to a live form?",
        `This form is ${form.status}. Saving creates version ${form.version + 1}; data already collected keeps its original version.`,
        "Save new version"
      );
      if (!ok) return false;
    }
    setSaving(true);
    try {
      const res = await apiRequest(`/forms/${id}`, {
        method: "PUT",
        body: {
          title: meta.title,
          code: meta.code || null,
          description: meta.description || null,
          schema: stripBuilderProps(schema),
        },
      });
      setForm((prev) => ({ ...prev, ...res.data }));
      setSchema((prev) => dropNewFlags(prev));
      setDirty(false);
      if (!quiet) toastSuccess(res.message);
      return true;
    } catch (e) {
      alertError("Could not save", e.message);
      return false;
    } finally {
      setSaving(false);
    }
  };

  const publish = async () => {
    if (dirty && !(await save({ quiet: true }))) return;
    try {
      const res = await apiRequest(`/forms/${id}/status`, { method: "PATCH", body: { status: "published" } });
      setForm((prev) => ({ ...prev, ...res.data }));
      toastSuccess(
        res.message,
        form.assigned_count ? "Assigned enumerators will see it in the mobile app." : "Assign enumerators so they can see it in the mobile app."
      );
    } catch (e) {
      alertError("Could not publish", e.message);
    }
  };

  const preview = async () => {
    if (dirty && !(await save({ quiet: true }))) return;
    navigate(`/forms/${id}/fill`);
  };

  const goBack = async () => {
    if (dirty) {
      const ok = await confirmDanger("Leave without saving?", "Your unsaved changes will be lost.", "Leave");
      if (!ok) return;
    }
    navigate("/forms");
  };

  const sectionIdxSafe = schema.sections[sectionIdx] ? sectionIdx : 0;

  return (
    <Box sx={formsPageSx}>
      {/* Header */}
      <Box sx={{ ...panelSx, ...accentTopSx, px: { xs: 1.25, sm: 2 }, py: 1.25, mb: 1.5 }}>
        <Stack direction={{ xs: "column", md: "row" }} spacing={1.25} alignItems={{ md: "center" }}>
          <Stack direction="row" spacing={1} alignItems="center" sx={{ flex: 1, minWidth: 0 }}>
            <IconButton onClick={goBack} aria-label="Back to forms">
              <ArrowBackRounded />
            </IconButton>
            <Box sx={{ minWidth: 0 }}>
              <Stack direction="row" spacing={1} alignItems="center">
                <Typography
                  sx={{ fontFamily: fontBody, fontWeight: 800, color: textPrimary, fontSize: "1.05rem", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}
                >
                  {meta.title || "Untitled form"}
                </Typography>
                <StatusChip status={form.status} />
              </Stack>
              <Typography sx={{ color: textMuted, fontSize: "0.78rem", fontWeight: 600 }}>
                {meta.code ? `${meta.code} · ` : ""}v{form.version} · {schema.sections.length} sections · {countQuestions(schema)} questions
                {dirty ? <Box component="span" sx={{ color: "#A87800", fontWeight: 800 }}> · Unsaved changes</Box> : null}
              </Typography>
            </Box>
          </Stack>
          <Stack direction="row" spacing={1} sx={{ flexShrink: 0 }} flexWrap="wrap" useFlexGap>
            <Button startIcon={<TuneRounded />} onClick={() => setSettingsOpen(true)} sx={ghostBtnSx}>
              Details
            </Button>
            <Button startIcon={<GroupAddRounded />} onClick={() => setAssignOpen(true)} sx={ghostBtnSx}>
              Assign{form.assigned_count ? ` (${form.assigned_count})` : ""}
            </Button>
            <Button startIcon={<VisibilityRounded />} onClick={preview} sx={ghostBtnSx}>
              Preview
            </Button>
            {form.status === "draft" ? (
              <Button startIcon={<PublishRounded />} onClick={publish} sx={{ ...ghostBtnSx, color: accentGold }}>
                Publish
              </Button>
            ) : null}
            <Button
              variant="contained"
              startIcon={<SaveRounded />}
              onClick={() => save()}
              disabled={!dirty || saving}
              sx={{ ...primaryBtnSx, py: 0.75, px: 2 }}
            >
              {saving ? "Saving…" : "Save"}
            </Button>
          </Stack>
        </Stack>
      </Box>

      <Box sx={{ display: "grid", gap: 1.5, gridTemplateColumns: { xs: "1fr", md: "280px minmax(0, 1fr)" }, alignItems: "start" }}>
        {/* Sections */}
        <Box sx={{ ...panelSx, p: 1.25, position: { md: "sticky" }, top: { md: 0 } }}>
          <Typography sx={{ fontFamily: fontBody, fontSize: "0.7rem", fontWeight: 800, color: textMuted, textTransform: "uppercase", letterSpacing: "0.08em", px: 0.5, mb: 0.75 }}>
            Sections
          </Typography>
          <Stack direction={{ xs: "row", md: "column" }} spacing={0.5} sx={{ overflowX: { xs: "auto", md: "visible" }, pb: { xs: 0.5, md: 0 } }}>
            {schema.sections.map((s, i) => {
              const active = i === sectionIdxSafe;
              return (
                <Box
                  key={s.id}
                  component="button"
                  type="button"
                  onClick={() => setSectionIdx(i)}
                  sx={{
                    appearance: "none",
                    border: "none",
                    cursor: "pointer",
                    textAlign: "left",
                    display: "flex",
                    alignItems: "center",
                    gap: 1,
                    px: 1,
                    py: 0.85,
                    borderRadius: "10px",
                    flexShrink: 0,
                    maxWidth: { xs: 220, md: "none" },
                    bgcolor: active ? primaryGreen : "transparent",
                    color: active ? "#fff" : textPrimary,
                    boxShadow: active ? `inset 0 -3px 0 ${accentGold}` : "none",
                    "&:hover": { bgcolor: active ? primaryGreen : warmCream },
                  }}
                >
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography sx={{ fontFamily: fontBody, fontWeight: 700, fontSize: "0.84rem", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {s.title || `Section ${i + 1}`}
                    </Typography>
                  </Box>
                  <Box
                    component="span"
                    sx={{
                      minWidth: 22,
                      height: 20,
                      px: 0.6,
                      borderRadius: 99,
                      fontSize: "0.72rem",
                      fontWeight: 800,
                      lineHeight: "20px",
                      textAlign: "center",
                      bgcolor: active ? "rgba(255,255,255,0.18)" : "rgba(15,61,62,0.08)",
                    }}
                  >
                    {s.fields.length}
                  </Box>
                </Box>
              );
            })}
          </Stack>
          <Button startIcon={<AddRounded />} onClick={addSection} sx={{ ...ghostBtnSx, color: accentGold, mt: 0.75, width: "100%", justifyContent: "flex-start" }}>
            Add section
          </Button>
        </Box>

        {/* Section content */}
        <Box sx={{ minWidth: 0 }}>
          <Box sx={{ ...panelSx, p: { xs: 1.5, sm: 2 }, mb: 1.5 }}>
            <Stack direction="row" spacing={1} alignItems="flex-start">
              <Stack spacing={1.25} sx={{ flex: 1, minWidth: 0 }}>
                <TextField
                  label="Section title"
                  value={section.title}
                  onChange={(e) => updateSection({ title: e.target.value })}
                  sx={inputSx}
                />
                <TextField
                  label="Section description (optional)"
                  value={section.description || ""}
                  onChange={(e) => updateSection({ description: e.target.value || undefined })}
                  multiline
                  sx={inputSx}
                />
              </Stack>
              <Stack>
                <Tooltip title="Move section up">
                  <span>
                    <IconButton size="small" disabled={sectionIdxSafe === 0} onClick={() => moveSection(-1)}>
                      <ArrowUpwardRounded fontSize="small" />
                    </IconButton>
                  </span>
                </Tooltip>
                <Tooltip title="Move section down">
                  <span>
                    <IconButton size="small" disabled={sectionIdxSafe === schema.sections.length - 1} onClick={() => moveSection(1)}>
                      <ArrowDownwardRounded fontSize="small" />
                    </IconButton>
                  </span>
                </Tooltip>
                <Tooltip title="Delete section">
                  <IconButton size="small" onClick={deleteSection}>
                    <DeleteOutlineRounded fontSize="small" />
                  </IconButton>
                </Tooltip>
              </Stack>
            </Stack>
          </Box>

          <Stack spacing={1}>
            {section.fields.map((field, fIdx) => {
              const scope = earlierFields(schema, sectionIdxSafe, fIdx);
              const taken = new Set([...allKeys].filter((k) => k !== field.key));
              return (
                <Box key={field.__uid} id={`field-${field.__uid}`}>
                  <FieldCard
                    field={field}
                    index={fIdx}
                    count={section.fields.length}
                    expanded={expanded === field.__uid}
                    onToggle={() => setExpanded((cur) => (cur === field.__uid ? null : field.__uid))}
                    onChange={(next) => updateField(fIdx, next)}
                    onMove={(dir) => moveField(fIdx, dir)}
                    onDuplicate={() => duplicateField(fIdx)}
                    onDelete={() => deleteField(fIdx)}
                    scopeFields={scope}
                    takenKeys={taken}
                    formKeysTaken={allKeys}
                    fieldsByKey={fieldsByKey}
                    sections={schema.sections}
                    sectionIdx={sectionIdxSafe}
                    onMoveToSection={(target) => moveToSection(fIdx, target)}
                  />
                </Box>
              );
            })}
          </Stack>

          {section.fields.length === 0 ? (
            <Typography sx={{ color: textSecondary, fontWeight: 600, textAlign: "center", py: 3 }}>
              This section has no questions yet. Add one below.
            </Typography>
          ) : null}

          <Box sx={{ ...panelSx, p: { xs: 1.5, sm: 2 }, mt: 1.5, borderStyle: "dashed" }}>
            <Typography sx={{ fontFamily: fontBody, fontWeight: 800, color: textPrimary, fontSize: "0.92rem", mb: 1 }}>Add a question</Typography>
            <Box sx={{ display: "grid", gap: 1.25, gridTemplateColumns: { xs: "1fr", sm: "repeat(2, minmax(0, 1fr))", lg: "repeat(4, minmax(0, 1fr))" } }}>
              {ADD_TYPE_GROUPS.map((group) => (
                <Box key={group.title}>
                  <Typography sx={{ fontSize: "0.68rem", fontWeight: 800, color: textMuted, textTransform: "uppercase", letterSpacing: "0.08em", mb: 0.5 }}>
                    {group.title}
                  </Typography>
                  <Stack direction="row" flexWrap="wrap" useFlexGap gap={0.75}>
                    {group.types.map((type) => (
                      <Button
                        key={type}
                        size="small"
                        startIcon={<AddRounded />}
                        onClick={() => addField(type)}
                        sx={{
                          fontFamily: fontBody,
                          fontWeight: 700,
                          textTransform: "none",
                          borderRadius: "10px",
                          border: "1.5px solid rgba(15,61,62,0.14)",
                          color: primaryGreen,
                          px: 1.25,
                          "&:hover": { borderColor: accentGold, bgcolor: "rgba(31,107,92,0.06)" },
                        }}
                      >
                        {typeLabel(type)}
                      </Button>
                    ))}
                  </Stack>
                </Box>
              ))}
            </Box>
          </Box>
        </Box>
      </Box>

      <AssignDialog
        form={form}
        open={assignOpen}
        onClose={() => setAssignOpen(false)}
        onSaved={(count) => setForm((prev) => ({ ...prev, assigned_count: count }))}
      />

      <PremiumDialog
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        title="Form details"
        subtitle="Shown to enumerators and used in export file names"
        icon={<DescriptionRounded />}
        footer={
          <Button variant="contained" onClick={() => setSettingsOpen(false)} sx={primaryBtnSx}>
            Done
          </Button>
        }
      >
        <Stack spacing={2}>
          <TextField
            label="Form title"
            value={meta.title}
            onChange={(e) => {
              setMeta({ ...meta, title: e.target.value });
              setDirty(true);
            }}
            sx={inputSx}
          />
          <TextField
            label="Form code"
            helperText="Letters, numbers, - and _ (e.g. CAF2014)"
            value={meta.code}
            onChange={(e) => {
              setMeta({ ...meta, code: e.target.value.replace(/\s+/g, "_") });
              setDirty(true);
            }}
            sx={inputSx}
          />
          <TextField
            label="Description"
            multiline
            minRows={3}
            value={meta.description}
            onChange={(e) => {
              setMeta({ ...meta, description: e.target.value });
              setDirty(true);
            }}
            sx={inputSx}
          />
        </Stack>
      </PremiumDialog>
    </Box>
  );
}
