/** Client mirror of collect_api/src/lib/formSchema.js display-condition rules; keep the two in sync. */

export const FIELD_TYPES = [
  { value: "text", label: "Short text" },
  { value: "textarea", label: "Long text" },
  { value: "integer", label: "Whole number" },
  { value: "decimal", label: "Decimal number" },
  { value: "date", label: "Date" },
  { value: "month", label: "Month" },
  { value: "select_one", label: "Single choice" },
  { value: "select_multiple", label: "Multiple choice" },
  { value: "yes_no", label: "Yes / No" },
  { value: "gps", label: "Geometry · Point" },
  { value: "image", label: "Photo / Image" },
  { value: "note", label: "Note (no answer)" },
  { value: "table", label: "Table / yearly record" },
];
export const COLUMN_TYPES = FIELD_TYPES.filter((t) =>
  ["text", "textarea", "integer", "decimal", "date", "month", "select_one", "select_multiple", "yes_no"].includes(t.value)
);
export const RULE_OPS = [
  { value: "equals", label: "is" },
  { value: "not_equals", label: "is not" },
  { value: "in", label: "is one of" },
  { value: "not_in", label: "is not one of" },
  { value: "contains", label: "includes" },
  { value: "answered", label: "is answered" },
  { value: "not_answered", label: "is not answered" },
  { value: "gt", label: ">" },
  { value: "gte", label: "≥" },
  { value: "lt", label: "<" },
  { value: "lte", label: "≤" },
];
export const VALUELESS_OPS = ["answered", "not_answered"];
export const YES_NO_OPTIONS = [
  { value: "yes", label: "Yes" },
  { value: "no", label: "No" },
];

export function typeLabel(type) {
  return FIELD_TYPES.find((t) => t.value === type)?.label || type;
}

export function isBlank(value) {
  if (value === undefined || value === null) return true;
  if (typeof value === "string") return value.trim() === "";
  if (Array.isArray(value)) return value.length === 0;
  return false;
}

export function optionsFor(field) {
  return field?.type === "yes_no" ? YES_NO_OPTIONS : field?.options || [];
}

export function hasChoices(field) {
  return ["select_one", "select_multiple", "yes_no"].includes(field?.type);
}

function compareNumber(a, b, op) {
  const x = Number(a);
  const y = Number(b);
  if (Number.isNaN(x) || Number.isNaN(y)) return false;
  if (op === "gt") return x > y;
  if (op === "gte") return x >= y;
  if (op === "lt") return x < y;
  return x <= y;
}

function ruleMatches(rule, values) {
  const actual = values[rule.field];
  const expected = rule.value;
  const list = Array.isArray(expected) ? expected.map(String) : [String(expected ?? "")];
  switch (rule.op) {
    case "answered":
      return !isBlank(actual);
    case "not_answered":
      return isBlank(actual);
    case "equals":
      return !isBlank(actual) && String(actual) === String(expected);
    case "not_equals":
      return isBlank(actual) || String(actual) !== String(expected);
    case "in":
      return !isBlank(actual) && list.includes(String(actual));
    case "not_in":
      return isBlank(actual) || !list.includes(String(actual));
    case "contains":
      return Array.isArray(actual) && actual.map(String).includes(String(expected));
    case "gt":
    case "gte":
    case "lt":
    case "lte":
      return !isBlank(actual) && compareNumber(actual, expected, rule.op);
    default:
      return false;
  }
}

export function isRelevant(field, values) {
  const relevant = field?.relevant;
  if (!relevant || !Array.isArray(relevant.rules) || relevant.rules.length === 0) return true;
  const results = relevant.rules.map((rule) => ruleMatches(rule, values));
  return relevant.match === "any" ? results.some(Boolean) : results.every(Boolean);
}

/**
 * Answers that count for conditions: values of questions hidden by their own conditions are ignored,
 * so a stale answer behind a hidden question never reveals follow-ups (matches server behaviour).
 */
export function visibleValues(schema, data) {
  const context = {};
  for (const section of schema?.sections || []) {
    for (const field of section.fields || []) {
      if (field.type === "note" || !isRelevant(field, context)) continue;
      if (!isBlank(data?.[field.key])) context[field.key] = data[field.key];
    }
  }
  return context;
}

/** Turns question text into a valid variable name, e.g. "Total farm area (ha)" → "total_farm_area_ha". */
export function slugKey(label, fallback = "question") {
  const slug = String(label || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 40);
  const key = slug || fallback;
  return /^[a-z]/.test(key) ? key : `q_${key}`.slice(0, 40);
}

export function uniqueKey(base, taken) {
  let key = base;
  let n = 2;
  while (taken.has(key)) {
    key = `${base}_${n}`;
    n += 1;
  }
  return key;
}

export function newId() {
  return Math.random().toString(36).slice(2, 10);
}

export function newField(type, taken, { label = "" } = {}) {
  const key = uniqueKey(slugKey(label, type === "table" ? "table" : "question"), taken);
  const field = { key, label, type, required: false };
  if (type === "select_one" || type === "select_multiple") {
    field.options = [
      { value: "option_1", label: "Option 1" },
      { value: "option_2", label: "Option 2" },
    ];
  }
  if (type === "image") field.max_photos = 1;
  if (type === "table") {
    const year = new Date().getFullYear();
    field.table = {
      rows: {
        mode: "fixed",
        label: "Year",
        items: Array.from({ length: 6 }, (_, i) => ({ value: String(year - 5 + i), label: String(year - 5 + i) })),
      },
      columns: [{ key: "answered", label: "Done this year?", type: "yes_no" }],
    };
  }
  return field;
}

/** Every variable name already used in the form (top-level keys). */
export function formKeys(schema) {
  const keys = new Set();
  for (const section of schema?.sections || []) for (const field of section.fields || []) keys.add(field.key);
  return keys;
}

/** Questions that can drive a condition for the field at (sectionIdx, fieldIdx): everything asked before it. */
export function earlierFields(schema, sectionIdx, fieldIdx) {
  const out = [];
  (schema?.sections || []).forEach((section, s) => {
    (section.fields || []).forEach((field, f) => {
      if (s < sectionIdx || (s === sectionIdx && f < fieldIdx)) {
        if (!["note", "table"].includes(field.type)) out.push(field);
      }
    });
  });
  return out;
}

export function countQuestions(schema) {
  return (schema?.sections || []).reduce(
    (sum, section) => sum + (section.fields || []).filter((f) => f.type !== "note").length,
    0
  );
}

export function formatAnswer(field, value) {
  if (isBlank(value)) return "";
  if (field.type === "select_multiple") {
    return value.map((v) => optionsFor(field).find((o) => String(o.value) === String(v))?.label || v).join(", ");
  }
  if (field.type === "select_one" || field.type === "yes_no") {
    return optionsFor(field).find((o) => String(o.value) === String(value))?.label || String(value);
  }
  if (field.type === "gps") {
    const parts = [`${Number(value.lat).toFixed(6)}, ${Number(value.lng).toFixed(6)}`];
    if (value.alt != null) parts.push(`alt ${value.alt} m`);
    if (value.accuracy != null) parts.push(`±${Math.round(value.accuracy)} m`);
    return parts.join(" · ");
  }
  if (field.type === "image") {
    const n = Array.isArray(value) ? value.length : 0;
    return `${n} photo${n === 1 ? "" : "s"}`;
  }
  return `${value}${field.unit && ["integer", "decimal"].includes(field.type) ? ` ${field.unit}` : ""}`;
}

/** Client-side required check for the visible questions of one section; returns { [key]: message }. */
export function sectionErrors(section, data, context) {
  const errors = {};
  for (const field of section.fields || []) {
    if (field.type === "note" || !isRelevant(field, context)) continue;
    const value = data[field.key];
    if (field.type === "table") {
      const rows = Array.isArray(value) ? value : [];
      const answered = rows.filter((row) => Object.entries(row).some(([k, v]) => k !== "_row" && !isBlank(v)));
      if (field.required && answered.length === 0) errors[field.key] = "Fill in at least one row";
      continue;
    }
    if (field.type === "gps") {
      if (field.required && (isBlank(value?.lat) || isBlank(value?.lng))) errors[field.key] = "Capture or enter the location";
      continue;
    }
    if (field.required && isBlank(value)) {
      errors[field.key] = field.type === "image" ? "Add at least one photo" : "This question is required";
      continue;
    }
    if (!isBlank(value) && ["integer", "decimal"].includes(field.type)) {
      const n = Number(value);
      if (!Number.isFinite(n)) errors[field.key] = "Enter a number";
      else if (field.type === "integer" && !Number.isInteger(n)) errors[field.key] = "Enter a whole number";
      else if (field.min != null && n < Number(field.min)) errors[field.key] = `Must be at least ${field.min}`;
      else if (field.max != null && n > Number(field.max)) errors[field.key] = `Must be at most ${field.max}`;
    }
  }
  return errors;
}
