import React, { useEffect, useState } from "react";
import {
  Box,
  Button,
  Collapse,
  FormControlLabel,
  IconButton,
  Menu,
  MenuItem,
  Stack,
  Switch,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
  Typography,
} from "@mui/material";
import {
  AddRounded,
  ArrowDownwardRounded,
  ArrowUpwardRounded,
  CallSplitRounded,
  CloseRounded,
  ContentCopyRounded,
  DeleteOutlineRounded,
  ExpandMoreRounded,
} from "@mui/icons-material";
import {
  accentAmber,
  accentGold,
  fontBody,
  inputSx,
  primaryGreen,
  textMuted,
  textPrimary,
  textSecondary,
  warmCream,
} from "../Users/usersShared";
import {
  COLUMN_TYPES,
  FIELD_TYPES,
  RULE_OPS,
  VALUELESS_OPS,
  hasChoices,
  newId,
  optionsFor,
  slugKey,
  typeLabel,
  uniqueKey,
} from "./formLogic";

const smallInputSx = {
  ...inputSx,
  "& .MuiOutlinedInput-root": { ...inputSx["& .MuiOutlinedInput-root"], minHeight: 40, borderRadius: "10px" },
  "& .MuiInputBase-input": { ...inputSx["& .MuiInputBase-input"], fontSize: "0.88rem" },
};
const monoSx = { "& .MuiInputBase-input": { fontFamily: "ui-monospace, Consolas, monospace", fontSize: "0.85rem" } };
const labelSx = {
  fontFamily: fontBody,
  fontSize: "0.7rem",
  fontWeight: 800,
  color: textMuted,
  textTransform: "uppercase",
  letterSpacing: "0.08em",
  mb: 0.75,
};
const linkBtnSx = { fontFamily: fontBody, fontWeight: 700, textTransform: "none", color: accentGold, px: 1 };

export function cleanKeyInput(raw) {
  return String(raw || "")
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, "_")
    .slice(0, 63);
}

/** Removes builder-only properties (prefixed "__") before the schema is saved. */
export function stripBuilderProps(value) {
  if (Array.isArray(value)) return value.map(stripBuilderProps);
  if (value && typeof value === "object") {
    const out = {};
    Object.entries(value).forEach(([k, v]) => {
      if (!k.startsWith("__")) out[k] = stripBuilderProps(v);
    });
    return out;
  }
  return value;
}

/** Gives every field/column a stable `__uid` for React keys and expand state. */
export function withUids(schema) {
  const tag = (field) => ({
    ...field,
    __uid: field.__uid || newId(),
    ...(field.table ? { table: { ...field.table, columns: (field.table.columns || []).map(tag) } } : {}),
  });
  return {
    ...schema,
    sections: (schema?.sections || []).map((s) => ({ ...s, fields: (s.fields || []).map(tag) })),
  };
}

export function newBuilderField(type, taken) {
  const year = new Date().getFullYear();
  const key = uniqueKey(type === "table" ? "table" : "question", taken);
  const field = { key, label: "", type, required: false, __uid: newId(), __new: true };
  if (type === "gps") field.geometry = "point";
  if (type === "image") field.max_photos = 1;
  if (type === "select_one" || type === "select_multiple") {
    field.options = [
      { value: "option_1", label: "Option 1" },
      { value: "option_2", label: "Option 2" },
    ];
  }
  if (type === "table") {
    field.table = {
      rows: {
        mode: "fixed",
        label: "Year",
        items: Array.from({ length: 6 }, (_, i) => ({ value: String(year - 5 + i), label: String(year - 5 + i) })),
      },
      columns: [{ key: "done", label: "Done this year?", type: "yes_no", __uid: newId() }],
    };
  }
  return field;
}

function opsForField(field) {
  if (!field) return RULE_OPS.map((o) => o.value);
  if (field.type === "select_multiple") return ["contains", "answered", "not_answered"];
  if (["select_one", "yes_no"].includes(field.type)) return ["equals", "not_equals", "in", "not_in", "answered", "not_answered"];
  if (["integer", "decimal"].includes(field.type)) return ["equals", "not_equals", "gt", "gte", "lt", "lte", "answered", "not_answered"];
  if (["gps", "image"].includes(field.type)) return ["answered", "not_answered"];
  return ["equals", "not_equals", "answered", "not_answered"];
}

function defaultRuleValue(field, op) {
  if (VALUELESS_OPS.includes(op)) return undefined;
  if (op === "in" || op === "not_in") return [];
  if (hasChoices(field)) return optionsFor(field)[0]?.value ?? "";
  return "";
}

function opLabel(op) {
  return RULE_OPS.find((o) => o.value === op)?.label || op;
}

/** Human-readable summary, e.g. `Shown when "Coffee species" is Other`. */
export function describeCondition(relevant, fieldsByKey) {
  if (!relevant?.rules?.length) return "";
  const parts = relevant.rules.map((rule) => {
    const field = fieldsByKey[rule.field];
    const name = field?.label ? `"${field.label}"` : rule.field;
    if (VALUELESS_OPS.includes(rule.op)) return `${name} ${opLabel(rule.op)}`;
    const show = (v) => optionsFor(field).find((o) => String(o.value) === String(v))?.label || v;
    const value = Array.isArray(rule.value) ? rule.value.map(show).join(" / ") : show(rule.value);
    return `${name} ${opLabel(rule.op)} ${value}`;
  });
  return `Shown when ${parts.join(relevant.match === "any" ? " OR " : " AND ")}`;
}

/* ------------------------------------------------------------------ */
/* Choices                                                             */
/* ------------------------------------------------------------------ */

function OptionsEditor({ options, onChange }) {
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkText, setBulkText] = useState("");
  const list = options || [];

  const update = (idx, patch) => onChange(list.map((o, i) => (i === idx ? { ...o, ...patch } : o)));
  const taken = () => new Set(list.map((o) => String(o.value)));

  const addBulk = () => {
    const used = taken();
    const added = bulkText
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
      .map((label) => {
        const value = uniqueKey(slugKey(label, "option"), used);
        used.add(value);
        return { value, label };
      });
    onChange([...list, ...added]);
    setBulkText("");
    setBulkOpen(false);
  };

  return (
    <Box>
      <Typography sx={labelSx}>Choices (label shown to enumerator · code saved in data)</Typography>
      <Stack spacing={0.75}>
        {list.map((option, idx) => (
          <Stack key={idx} direction="row" spacing={0.75} alignItems="center">
            <TextField
              size="small"
              placeholder="Label"
              value={option.label}
              onChange={(e) => {
                const label = e.target.value;
                const auto = !option.value || option.value === slugKey(option.label, "option") || /^option_\d+$/.test(option.value);
                const others = new Set(list.filter((_, i) => i !== idx).map((o) => String(o.value)));
                update(idx, auto ? { label, value: uniqueKey(slugKey(label, "option"), others) } : { label });
              }}
              sx={{ ...smallInputSx, flex: 2 }}
            />
            <TextField
              size="small"
              placeholder="code"
              value={option.value}
              onChange={(e) => update(idx, { value: cleanKeyInput(e.target.value) })}
              sx={{ ...smallInputSx, ...monoSx, flex: 1, minWidth: 90 }}
            />
            <IconButton size="small" onClick={() => onChange(list.filter((_, i) => i !== idx))} aria-label="Remove choice">
              <CloseRounded fontSize="small" />
            </IconButton>
          </Stack>
        ))}
      </Stack>
      <Stack direction="row" spacing={1} sx={{ mt: 0.75 }}>
        <Button
          size="small"
          startIcon={<AddRounded />}
          sx={linkBtnSx}
          onClick={() => {
            const value = uniqueKey(`option_${list.length + 1}`, taken());
            onChange([...list, { value, label: `Option ${list.length + 1}` }]);
          }}
        >
          Add choice
        </Button>
        <Button size="small" sx={{ ...linkBtnSx, color: textSecondary }} onClick={() => setBulkOpen((v) => !v)}>
          Paste a list
        </Button>
      </Stack>
      <Collapse in={bulkOpen} unmountOnExit>
        <Stack spacing={1} sx={{ mt: 1 }}>
          <TextField
            multiline
            minRows={3}
            placeholder={"One choice per line, e.g.\nLight\nModerate\nSevere"}
            value={bulkText}
            onChange={(e) => setBulkText(e.target.value)}
            sx={smallInputSx}
          />
          <Box>
            <Button size="small" variant="outlined" onClick={addBulk} sx={{ ...linkBtnSx, borderColor: accentGold }}>
              Add these choices
            </Button>
          </Box>
        </Stack>
      </Collapse>
    </Box>
  );
}

/* ------------------------------------------------------------------ */
/* Display conditions                                                  */
/* ------------------------------------------------------------------ */

function RuleValueInput({ source, rule, onChange }) {
  if (!source || VALUELESS_OPS.includes(rule.op)) return null;
  if (hasChoices(source)) {
    const multiple = rule.op === "in" || rule.op === "not_in";
    const value = multiple ? (Array.isArray(rule.value) ? rule.value : []) : rule.value ?? "";
    return (
      <TextField
        select
        size="small"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        slotProps={{ select: { multiple, renderValue: multiple ? (sel) => sel.map((v) => optionsFor(source).find((o) => o.value === v)?.label || v).join(", ") : undefined } }}
        sx={{ ...smallInputSx, flex: 1, minWidth: 140 }}
      >
        {optionsFor(source).map((o) => (
          <MenuItem key={o.value} value={o.value}>
            {o.label}
          </MenuItem>
        ))}
      </TextField>
    );
  }
  return (
    <TextField
      size="small"
      placeholder="value"
      value={rule.value ?? ""}
      onChange={(e) => onChange(e.target.value)}
      slotProps={{ htmlInput: { inputMode: ["integer", "decimal"].includes(source.type) ? "decimal" : "text" } }}
      sx={{ ...smallInputSx, flex: 1, minWidth: 120 }}
    />
  );
}

function ConditionEditor({ relevant, onChange, scopeFields }) {
  const enabled = Boolean(relevant);
  const byKey = Object.fromEntries(scopeFields.map((f) => [f.key, f]));

  const makeRule = (field) => {
    const op = opsForField(field)[0];
    return { field: field?.key || "", op, value: defaultRuleValue(field, op) };
  };

  const setRule = (idx, patch) => {
    const rules = relevant.rules.map((r, i) => {
      if (i !== idx) return r;
      const next = { ...r, ...patch };
      if (patch.field !== undefined) return makeRule(byKey[patch.field]);
      if (patch.op !== undefined) {
        const sourceField = byKey[next.field];
        const wasList = Array.isArray(r.value);
        const isList = next.op === "in" || next.op === "not_in";
        if (VALUELESS_OPS.includes(next.op)) delete next.value;
        else if (wasList !== isList || next.value === undefined) next.value = defaultRuleValue(sourceField, next.op);
      }
      return next;
    });
    onChange({ ...relevant, rules });
  };

  if (scopeFields.length === 0) {
    return (
      <Typography sx={{ color: textMuted, fontSize: "0.8rem" }}>
        Conditions can use questions asked earlier in the form. Add questions above this one to make it conditional.
      </Typography>
    );
  }

  return (
    <Box>
      <FormControlLabel
        control={
          <Switch
            checked={enabled}
            onChange={(e) => onChange(e.target.checked ? { match: "all", rules: [makeRule(scopeFields[scopeFields.length - 1])] } : undefined)}
            sx={{ "& .Mui-checked": { color: `${accentGold} !important` }, "& .Mui-checked + .MuiSwitch-track": { bgcolor: `${accentGold} !important` } }}
          />
        }
        label={<Typography sx={{ fontFamily: fontBody, fontWeight: 700, fontSize: "0.88rem", color: textPrimary }}>Only show this when…</Typography>}
      />
      <Collapse in={enabled} unmountOnExit>
        <Box sx={{ mt: 1, p: 1.25, borderRadius: "12px", bgcolor: "rgba(224,161,6,0.07)", border: "1px solid rgba(224,161,6,0.3)" }}>
          {relevant?.rules?.length > 1 ? (
            <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 1 }}>
              <Typography sx={{ fontSize: "0.82rem", fontWeight: 600, color: textSecondary }}>Match</Typography>
              <ToggleButtonGroup
                size="small"
                exclusive
                value={relevant.match || "all"}
                onChange={(_, v) => v && onChange({ ...relevant, match: v })}
              >
                <ToggleButton value="all" sx={{ textTransform: "none", fontWeight: 700, py: 0.25 }}>
                  all rules
                </ToggleButton>
                <ToggleButton value="any" sx={{ textTransform: "none", fontWeight: 700, py: 0.25 }}>
                  any rule
                </ToggleButton>
              </ToggleButtonGroup>
            </Stack>
          ) : null}
          <Stack spacing={1}>
            {(relevant?.rules || []).map((rule, idx) => {
              const source = byKey[rule.field];
              return (
                <Stack key={idx} direction={{ xs: "column", sm: "row" }} spacing={0.75} alignItems={{ sm: "center" }}>
                  <TextField
                    select
                    size="small"
                    value={source ? rule.field : ""}
                    onChange={(e) => setRule(idx, { field: e.target.value })}
                    error={!source}
                    helperText={!source ? `"${rule.field}" is not an earlier question` : undefined}
                    sx={{ ...smallInputSx, flex: 2, minWidth: 0 }}
                    slotProps={{ select: { renderValue: (v) => byKey[v]?.label || v } }}
                  >
                    {scopeFields.map((f) => (
                      <MenuItem key={f.key} value={f.key} sx={{ whiteSpace: "normal" }}>
                        <Box>
                          <Typography sx={{ fontSize: "0.86rem", fontWeight: 600 }}>{f.label || "(untitled)"}</Typography>
                          <Typography sx={{ fontSize: "0.72rem", color: textMuted, fontFamily: "monospace" }}>{f.key}</Typography>
                        </Box>
                      </MenuItem>
                    ))}
                  </TextField>
                  <TextField
                    select
                    size="small"
                    value={rule.op}
                    onChange={(e) => setRule(idx, { op: e.target.value })}
                    sx={{ ...smallInputSx, width: { xs: "100%", sm: 150 }, flexShrink: 0 }}
                  >
                    {opsForField(source).map((op) => (
                      <MenuItem key={op} value={op}>
                        {opLabel(op)}
                      </MenuItem>
                    ))}
                  </TextField>
                  <RuleValueInput source={source} rule={rule} onChange={(value) => setRule(idx, { value })} />
                  <IconButton
                    size="small"
                    aria-label="Remove rule"
                    onClick={() => {
                      const rules = relevant.rules.filter((_, i) => i !== idx);
                      onChange(rules.length ? { ...relevant, rules } : undefined);
                    }}
                  >
                    <CloseRounded fontSize="small" />
                  </IconButton>
                </Stack>
              );
            })}
          </Stack>
          <Button
            size="small"
            startIcon={<AddRounded />}
            sx={{ ...linkBtnSx, mt: 0.75 }}
            onClick={() => onChange({ ...relevant, rules: [...relevant.rules, makeRule(scopeFields[scopeFields.length - 1])] })}
          >
            Add rule
          </Button>
        </Box>
      </Collapse>
    </Box>
  );
}

/* ------------------------------------------------------------------ */
/* Tables                                                              */
/* ------------------------------------------------------------------ */

function rowsToText(items) {
  return (items || []).map((i) => (i.label && i.label !== i.value ? `${i.value}=${i.label}` : i.value)).join(", ");
}

function textToRows(text) {
  const seen = new Set();
  return text
    .split(/[,\n]/)
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      const [value, ...rest] = part.split("=");
      return { value: value.trim(), label: rest.join("=").trim() || value.trim() };
    })
    .filter((item) => (seen.has(item.value) ? false : seen.add(item.value)));
}

function TableEditor({ table, onChange, scopeFields, formKeysTaken }) {
  const rows = table.rows || { mode: "fixed", items: [] };
  const columns = table.columns || [];
  const [rowsText, setRowsText] = useState(rowsToText(rows.items));
  const [from, setFrom] = useState(String(new Date().getFullYear() - 5));
  const [to, setTo] = useState(String(new Date().getFullYear()));
  const [expanded, setExpanded] = useState(null);
  const [addAnchor, setAddAnchor] = useState(null);

  useEffect(() => {
    setRowsText(rowsToText(rows.items));
  }, [rows.items]);

  const setRows = (patch) => onChange({ ...table, rows: { ...rows, ...patch } });
  const setColumns = (next) => onChange({ ...table, columns: next });

  const updateColumn = (idx, nextColumn) => {
    const old = columns[idx];
    let next = columns.map((c, i) => (i === idx ? nextColumn : c));
    if (old.key !== nextColumn.key) next = renameInFields(next, old.key, nextColumn.key);
    setColumns(next);
  };

  const moveColumn = (idx, dir) => {
    const target = idx + dir;
    if (target < 0 || target >= columns.length) return;
    const next = [...columns];
    [next[idx], next[target]] = [next[target], next[idx]];
    setColumns(next);
  };

  return (
    <Box sx={{ p: 1.5, borderRadius: "12px", bgcolor: "rgba(15,61,62,0.035)", border: "1px solid rgba(15,61,62,0.1)" }}>
      <Typography sx={labelSx}>Rows</Typography>
      <ToggleButtonGroup
        size="small"
        exclusive
        value={rows.mode}
        onChange={(_, mode) => {
          if (!mode) return;
          if (mode === "fixed") setRows({ mode, label: rows.label || "Year", items: rows.items?.length ? rows.items : [] , min: undefined, max: undefined });
          else setRows({ mode, label: rows.label === "Year" ? "Row" : rows.label || "Row", items: undefined });
        }}
        sx={{ mb: 1.25, flexWrap: "wrap" }}
      >
        <ToggleButton value="fixed" sx={{ textTransform: "none", fontWeight: 700 }}>
          Fixed rows (years, plots…)
        </ToggleButton>
        <ToggleButton value="repeat" sx={{ textTransform: "none", fontWeight: 700 }}>
          Enumerator adds rows
        </ToggleButton>
      </ToggleButtonGroup>

      <Stack direction={{ xs: "column", sm: "row" }} spacing={1} sx={{ mb: 1 }}>
        <TextField
          size="small"
          label="Row heading"
          value={rows.label || ""}
          onChange={(e) => setRows({ label: e.target.value })}
          sx={{ ...smallInputSx, width: { sm: 180 } }}
        />
        {rows.mode === "repeat" ? (
          <>
            <TextField
              size="small"
              label="Min rows"
              value={rows.min ?? ""}
              onChange={(e) => setRows({ min: e.target.value === "" ? undefined : Number(e.target.value) || 0 })}
              sx={{ ...smallInputSx, width: { sm: 110 } }}
            />
            <TextField
              size="small"
              label="Max rows"
              value={rows.max ?? ""}
              onChange={(e) => setRows({ max: e.target.value === "" ? undefined : Number(e.target.value) || 1 })}
              sx={{ ...smallInputSx, width: { sm: 110 } }}
            />
          </>
        ) : null}
      </Stack>

      {rows.mode === "fixed" ? (
        <Box sx={{ mb: 1.5 }}>
          <TextField
            fullWidth
            size="small"
            multiline
            label="Row values (comma separated)"
            helperText='Use "code=Label" for a different display label, e.g. "p1=Plot 1"'
            value={rowsText}
            onChange={(e) => setRowsText(e.target.value)}
            onBlur={() => setRows({ items: textToRows(rowsText) })}
            sx={smallInputSx}
          />
          <Stack direction="row" spacing={0.75} alignItems="center" sx={{ mt: 1 }} flexWrap="wrap" useFlexGap>
            <Typography sx={{ fontSize: "0.8rem", fontWeight: 600, color: textSecondary }}>Quick fill years</Typography>
            <TextField size="small" value={from} onChange={(e) => setFrom(e.target.value)} sx={{ ...smallInputSx, width: 90 }} />
            <Typography sx={{ color: textMuted }}>to</Typography>
            <TextField size="small" value={to} onChange={(e) => setTo(e.target.value)} sx={{ ...smallInputSx, width: 90 }} />
            <Button
              size="small"
              sx={linkBtnSx}
              onClick={() => {
                const a = Number(from);
                const b = Number(to);
                if (!Number.isInteger(a) || !Number.isInteger(b) || b < a || b - a > 100) return;
                setRows({ label: rows.label || "Year", items: Array.from({ length: b - a + 1 }, (_, i) => ({ value: String(a + i), label: String(a + i) })) });
              }}
            >
              Apply
            </Button>
          </Stack>
        </Box>
      ) : null}

      <Typography sx={labelSx}>Columns (asked for every row)</Typography>
      <Stack spacing={1}>
        {columns.map((column, idx) => (
          <FieldCard
            key={column.__uid || column.key}
            field={column}
            index={idx}
            count={columns.length}
            isColumn
            expanded={expanded === (column.__uid || column.key)}
            onToggle={() => setExpanded((cur) => (cur === (column.__uid || column.key) ? null : column.__uid || column.key))}
            onChange={(next) => updateColumn(idx, next)}
            onMove={(dir) => moveColumn(idx, dir)}
            onDuplicate={() => {
              const taken = new Set(columns.map((c) => c.key));
              const copy = { ...column, key: uniqueKey(`${column.key}_copy`, taken), __uid: newId() };
              setColumns([...columns.slice(0, idx + 1), copy, ...columns.slice(idx + 1)]);
            }}
            onDelete={() => setColumns(removeRuleRefs(columns.filter((_, i) => i !== idx), column.key))}
            scopeFields={[...scopeFields, ...columns.slice(0, idx)]}
            takenKeys={new Set(columns.filter((_, i) => i !== idx).map((c) => c.key))}
            formKeysTaken={formKeysTaken}
            fieldsByKey={Object.fromEntries([...scopeFields, ...columns].map((f) => [f.key, f]))}
          />
        ))}
      </Stack>
      <Button size="small" startIcon={<AddRounded />} sx={{ ...linkBtnSx, mt: 1 }} onClick={(e) => setAddAnchor(e.currentTarget)}>
        Add column
      </Button>
      <Menu anchorEl={addAnchor} open={Boolean(addAnchor)} onClose={() => setAddAnchor(null)}>
        {COLUMN_TYPES.map((t) => (
          <MenuItem
            key={t.value}
            onClick={() => {
              setAddAnchor(null);
              const column = newBuilderField(t.value, new Set(columns.map((c) => c.key)));
              column.key = uniqueKey("column", new Set(columns.map((c) => c.key)));
              setColumns([...columns, column]);
              setExpanded(column.__uid);
            }}
          >
            {t.label}
          </MenuItem>
        ))}
      </Menu>
    </Box>
  );
}

/** Updates condition rules in `fields` that point at `oldKey`. */
export function renameInFields(fields, oldKey, newKey) {
  return fields.map((f) =>
    f.relevant?.rules?.some((r) => r.field === oldKey)
      ? { ...f, relevant: { ...f.relevant, rules: f.relevant.rules.map((r) => (r.field === oldKey ? { ...r, field: newKey } : r)) } }
      : f
  );
}

/** Drops condition rules in `fields` that point at `key` (used when a question is deleted). */
export function removeRuleRefs(fields, key) {
  return fields.map((f) => {
    if (!f.relevant?.rules?.some((r) => r.field === key)) return f;
    const rules = f.relevant.rules.filter((r) => r.field !== key);
    const next = { ...f };
    if (rules.length) next.relevant = { ...f.relevant, rules };
    else delete next.relevant;
    return next;
  });
}

/* ------------------------------------------------------------------ */
/* Question card                                                       */
/* ------------------------------------------------------------------ */

function retype(field, type) {
  const next = { ...field, type };
  if (["select_one", "select_multiple"].includes(type) && !next.options?.length) {
    next.options = [
      { value: "option_1", label: "Option 1" },
      { value: "option_2", label: "Option 2" },
    ];
  }
  if (!["select_one", "select_multiple"].includes(type)) delete next.options;
  if (!["integer", "decimal"].includes(type)) {
    delete next.min;
    delete next.max;
  }
  if (type === "table" && !next.table) next.table = newBuilderField("table", new Set()).table;
  if (type !== "table") delete next.table;
  if (type === "note") delete next.required;
  if (type === "gps") next.geometry = "point";
  else delete next.geometry;
  if (type === "image") next.max_photos = next.max_photos || 1;
  else delete next.max_photos;
  return next;
}

function numberOrUndefined(raw) {
  if (raw === "" || raw == null) return undefined;
  const n = Number(raw);
  return Number.isFinite(n) ? n : undefined;
}

function FieldEditor({ field, onChange, isColumn, scopeFields, takenKeys, formKeysTaken, sections, sectionIdx, onMoveToSection }) {
  const types = isColumn ? COLUMN_TYPES : FIELD_TYPES;
  const set = (patch) => {
    const next = { ...field, ...patch };
    Object.keys(patch).forEach((k) => patch[k] === undefined && delete next[k]);
    onChange(next);
  };
  const keyTaken = takenKeys.has(field.key);

  return (
    <Stack spacing={1.75} sx={{ pt: 1.5 }}>
      <TextField
        label={field.type === "note" ? "Note text" : isColumn ? "Column heading / question" : "Question text"}
        multiline
        value={field.label || ""}
        onChange={(e) => {
          const label = e.target.value;
          if (field.__new) set({ label, key: uniqueKey(slugKey(label, isColumn ? "column" : "question"), takenKeys) });
          else set({ label });
        }}
        sx={smallInputSx}
        autoFocus={Boolean(field.__new && !field.label)}
      />
      <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
        <TextField
          label="Variable name (column in exports)"
          value={field.key}
          onChange={(e) => set({ key: cleanKeyInput(e.target.value), __new: undefined })}
          error={keyTaken || !/^[a-z][a-z0-9_]*$/.test(field.key || "")}
          helperText={keyTaken ? "Already used — choose another name" : "Lowercase letters, numbers and _; must start with a letter"}
          sx={{ ...smallInputSx, ...monoSx, flex: 1 }}
        />
        <TextField select label="Answer type" value={field.type} onChange={(e) => onChange(retype(field, e.target.value))} sx={{ ...smallInputSx, flex: 1 }}>
          {types.map((t) => (
            <MenuItem key={t.value} value={t.value}>
              {t.label}
            </MenuItem>
          ))}
        </TextField>
      </Stack>

      {field.type !== "note" ? (
        <FormControlLabel
          control={
            <Switch
              checked={Boolean(field.required)}
              onChange={(e) => set({ required: e.target.checked || undefined })}
              sx={{ "& .Mui-checked": { color: `${accentGold} !important` }, "& .Mui-checked + .MuiSwitch-track": { bgcolor: `${accentGold} !important` } }}
            />
          }
          label={
            <Typography sx={{ fontFamily: fontBody, fontWeight: 700, fontSize: "0.88rem", color: textPrimary }}>
              {field.type === "table" ? "At least one row must be filled" : "Answer required"}
            </Typography>
          }
        />
      ) : null}

      <TextField
        label={field.type === "note" ? "Extra detail (optional)" : "Hint for the enumerator (optional)"}
        value={field.hint || ""}
        onChange={(e) => set({ hint: e.target.value || undefined })}
        sx={smallInputSx}
      />

      {["integer", "decimal"].includes(field.type) ? (
        <Stack direction="row" spacing={1}>
          <TextField label="Unit" placeholder="e.g. ha, kg, %" value={field.unit || ""} onChange={(e) => set({ unit: e.target.value || undefined })} sx={{ ...smallInputSx, flex: 1 }} />
          <TextField label="Minimum" value={field.min ?? ""} onChange={(e) => set({ min: numberOrUndefined(e.target.value) })} sx={{ ...smallInputSx, flex: 1 }} />
          <TextField label="Maximum" value={field.max ?? ""} onChange={(e) => set({ max: numberOrUndefined(e.target.value) })} sx={{ ...smallInputSx, flex: 1 }} />
        </Stack>
      ) : null}

      {field.type === "gps" ? (
        <Typography sx={{ fontFamily: fontBody, fontSize: "0.8rem", color: textMuted }}>
          The mobile app captures this point automatically when the question opens.
        </Typography>
      ) : null}

      {field.type === "image" ? (
        <Stack direction={{ xs: "column", sm: "row" }} spacing={1.25} alignItems={{ sm: "center" }}>
          <TextField
            select
            label="Photos allowed"
            value={field.max_photos || 1}
            onChange={(e) => set({ max_photos: Number(e.target.value) })}
            sx={{ ...smallInputSx, width: { xs: "100%", sm: 180 } }}
          >
            {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
              <MenuItem key={n} value={n}>
                {n === 1 ? "1 photo" : `Up to ${n} photos`}
              </MenuItem>
            ))}
          </TextField>
          <Typography sx={{ fontFamily: fontBody, fontSize: "0.8rem", color: textMuted }}>
            Enumerators take the photo with the phone camera (or pick one from the gallery).
          </Typography>
        </Stack>
      ) : null}

      {["select_one", "select_multiple"].includes(field.type) ? (
        <OptionsEditor options={field.options} onChange={(options) => set({ options })} />
      ) : null}

      {field.type === "table" ? (
        <TableEditor table={field.table} onChange={(table) => set({ table })} scopeFields={scopeFields} formKeysTaken={formKeysTaken} />
      ) : null}

      <ConditionEditor relevant={field.relevant} onChange={(relevant) => set({ relevant })} scopeFields={scopeFields} />

      {!isColumn && sections?.length > 1 ? (
        <TextField
          select
          size="small"
          label="Section"
          value={sectionIdx}
          onChange={(e) => onMoveToSection(Number(e.target.value))}
          sx={{ ...smallInputSx, maxWidth: 360 }}
        >
          {sections.map((s, i) => (
            <MenuItem key={s.id} value={i}>
              {s.title || `Section ${i + 1}`}
            </MenuItem>
          ))}
        </TextField>
      ) : null}
    </Stack>
  );
}

export function FieldCard({
  field,
  index,
  count,
  isColumn = false,
  expanded,
  onToggle,
  onChange,
  onMove,
  onDuplicate,
  onDelete,
  scopeFields,
  takenKeys,
  formKeysTaken,
  fieldsByKey,
  sections,
  sectionIdx,
  onMoveToSection,
}) {
  const condition = describeCondition(field.relevant, fieldsByKey || {});
  const stop = (fn) => (e) => {
    e.stopPropagation();
    fn();
  };

  return (
    <Box
      sx={{
        borderRadius: isColumn ? "12px" : "14px",
        border: `1.5px solid ${expanded ? accentGold : "rgba(15,61,62,0.1)"}`,
        bgcolor: "var(--kd-surface)",
        boxShadow: expanded ? "0 10px 24px -16px rgba(31,107,92,0.6)" : "none",
        transition: "border-color 0.2s ease, box-shadow 0.2s ease",
      }}
    >
      <Stack
        direction="row"
        alignItems="center"
        spacing={1}
        onClick={onToggle}
        sx={{ px: 1.25, py: isColumn ? 0.75 : 1, cursor: "pointer", "&:hover": { bgcolor: warmCream }, borderRadius: "inherit" }}
      >
        <Box
          sx={{
            width: 26,
            height: 26,
            borderRadius: "8px",
            flexShrink: 0,
            display: "grid",
            placeItems: "center",
            bgcolor: field.type === "table" ? primaryGreen : "rgba(15,61,62,0.08)",
            color: field.type === "table" ? "#fff" : primaryGreen,
            fontSize: "0.75rem",
            fontWeight: 800,
          }}
        >
          {index + 1}
        </Box>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography
            sx={{
              fontFamily: fontBody,
              fontWeight: 700,
              fontSize: isColumn ? "0.85rem" : "0.9rem",
              color: field.label ? textPrimary : textMuted,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: expanded ? "normal" : "nowrap",
            }}
          >
            {field.label || "Untitled question"}
            {field.required ? <Box component="span" sx={{ color: "#9B2C1A" }}> *</Box> : null}
          </Typography>
          <Stack direction="row" spacing={0.75} alignItems="center" sx={{ mt: 0.25, minWidth: 0 }} flexWrap="wrap" useFlexGap>
            <Typography sx={{ fontSize: "0.72rem", fontWeight: 700, color: accentGold }}>{typeLabel(field.type)}</Typography>
            <Typography sx={{ fontSize: "0.72rem", color: textMuted, fontFamily: "ui-monospace, Consolas, monospace" }}>{field.key}</Typography>
            {field.type === "table" ? (
              <Typography sx={{ fontSize: "0.72rem", color: textMuted }}>
                {field.table?.columns?.length || 0} columns ·{" "}
                {field.table?.rows?.mode === "fixed" ? `${field.table.rows.items?.length || 0} rows` : "rows added in the field"}
              </Typography>
            ) : null}
          </Stack>
          {condition ? (
            <Stack direction="row" spacing={0.5} alignItems="flex-start" sx={{ mt: 0.4 }}>
              <CallSplitRounded sx={{ fontSize: "0.9rem", color: accentAmber, mt: "1px" }} />
              <Typography sx={{ fontSize: "0.74rem", color: "#8A6300", fontWeight: 600, lineHeight: 1.35 }}>{condition}</Typography>
            </Stack>
          ) : null}
        </Box>
        <Stack direction="row" spacing={0} sx={{ flexShrink: 0 }}>
          <Tooltip title="Move up">
            <span>
              <IconButton size="small" disabled={index === 0} onClick={stop(() => onMove(-1))}>
                <ArrowUpwardRounded fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>
          <Tooltip title="Move down">
            <span>
              <IconButton size="small" disabled={index === count - 1} onClick={stop(() => onMove(1))}>
                <ArrowDownwardRounded fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>
          <Tooltip title="Duplicate">
            <IconButton size="small" onClick={stop(onDuplicate)} sx={{ display: { xs: "none", sm: "inline-flex" } }}>
              <ContentCopyRounded fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip title="Delete">
            <IconButton size="small" onClick={stop(onDelete)}>
              <DeleteOutlineRounded fontSize="small" />
            </IconButton>
          </Tooltip>
          <ExpandMoreRounded
            sx={{ color: textMuted, alignSelf: "center", transform: expanded ? "rotate(180deg)" : "none", transition: "transform 0.2s ease" }}
          />
        </Stack>
      </Stack>
      <Collapse in={expanded} unmountOnExit>
        <Box sx={{ px: 1.5, pb: 1.75, borderTop: "1px solid rgba(15,61,62,0.08)" }}>
          <FieldEditor
            field={field}
            onChange={onChange}
            isColumn={isColumn}
            scopeFields={scopeFields}
            takenKeys={takenKeys}
            formKeysTaken={formKeysTaken}
            sections={sections}
            sectionIdx={sectionIdx}
            onMoveToSection={onMoveToSection}
          />
        </Box>
      </Collapse>
    </Box>
  );
}

export const ADD_TYPE_GROUPS = [
  { title: "Text & numbers", types: ["text", "textarea", "integer", "decimal"] },
  { title: "Choices", types: ["yes_no", "select_one", "select_multiple"] },
  { title: "Date, place & media", types: ["date", "month", "gps", "image"] },
  { title: "Layout", types: ["table", "note"] },
];
