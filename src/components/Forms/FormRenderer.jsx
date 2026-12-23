import React, { useEffect, useRef, useState } from "react";
import {
  Box,
  Button,
  Chip,
  IconButton,
  InputAdornment,
  MenuItem,
  Select,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import {
  AddRounded,
  CheckRounded,
  DeleteOutlineRounded,
  InfoOutlined,
  MyLocationRounded,
  DownloadRounded,
  PhotoCameraRounded,
  ZoomInRounded,
} from "@mui/icons-material";
import { fileUrl, uploadPhoto } from "../../lib/api";
import PhotoViewer, { downloadPhoto } from "./PhotoViewer";
import {
  accentGold,
  fontBody,
  inputSx,
  primaryGreen,
  textMuted,
  textPrimary,
  textSecondary,
  warmCream,
} from "../Users/usersShared";
import { alertError, tableHeadSx } from "./formsUi";
import { formatAnswer, isBlank, isRelevant, optionsFor } from "./formLogic";

const CHIP_LIMIT = 8;

const compactInputSx = {
  ...inputSx,
  "& .MuiOutlinedInput-root": { ...inputSx["& .MuiOutlinedInput-root"], minHeight: 38, borderRadius: "10px" },
  "& .MuiInputBase-input": { ...inputSx["& .MuiInputBase-input"], py: 0.85, fontSize: "0.85rem" },
};

/* ------------------------------------------------------------------ */
/* Single inputs                                                       */
/* ------------------------------------------------------------------ */

function ChoiceChips({ options, value, multiple, onChange, compact }) {
  const selected = multiple ? (Array.isArray(value) ? value.map(String) : []) : value == null ? [] : [String(value)];
  const toggle = (optionValue) => {
    const v = String(optionValue);
    if (multiple) {
      onChange(selected.includes(v) ? selected.filter((s) => s !== v) : [...selected, v]);
    } else {
      onChange(selected.includes(v) ? null : v);
    }
  };
  return (
    <Stack direction="row" flexWrap="wrap" useFlexGap gap={compact ? 0.5 : 0.85}>
      {options.map((option) => {
        const active = selected.includes(String(option.value));
        return (
          <Chip
            key={option.value}
            label={option.label}
            icon={active && multiple ? <CheckRounded /> : undefined}
            onClick={() => toggle(option.value)}
            size={compact ? "small" : "medium"}
            sx={{
              fontFamily: fontBody,
              fontWeight: 700,
              borderRadius: compact ? "8px" : "10px",
              height: compact ? 28 : 36,
              px: compact ? 0.25 : 0.75,
              border: `1.5px solid ${active ? accentGold : "rgba(15,61,62,0.18)"}`,
              bgcolor: active ? accentGold : "var(--kd-surface)",
              color: active ? "#fff" : textPrimary,
              "& .MuiChip-icon": { color: "#fff" },
              "&:hover": { bgcolor: active ? "#18574B" : warmCream },
            }}
          />
        );
      })}
    </Stack>
  );
}

function ChoiceSelect({ options, value, multiple, onChange, compact }) {
  const current = multiple ? (Array.isArray(value) ? value.map(String) : []) : value == null ? "" : String(value);
  return (
    <TextField
      select
      fullWidth
      size={compact ? "small" : "medium"}
      value={current}
      onChange={(e) => {
        const next = e.target.value;
        onChange(multiple ? next : next === "" ? null : next);
      }}
      sx={compact ? compactInputSx : inputSx}
      slotProps={{
        select: {
          multiple,
          displayEmpty: true,
          renderValue: (selected) => {
            const list = multiple ? selected : selected ? [selected] : [];
            if (list.length === 0) return <Box component="span" sx={{ color: textMuted }}>Select…</Box>;
            return list.map((v) => options.find((o) => String(o.value) === String(v))?.label || v).join(", ");
          },
        },
      }}
    >
      {!multiple ? (
        <MenuItem value="">
          <em>None</em>
        </MenuItem>
      ) : null}
      {options.map((option) => (
        <MenuItem key={option.value} value={String(option.value)}>
          {option.label}
        </MenuItem>
      ))}
    </TextField>
  );
}

function GpsInput({ value, onChange, error }) {
  const [locating, setLocating] = useState(false);
  const [gpsError, setGpsError] = useState("");
  const current = value && typeof value === "object" ? value : {};
  const autoTried = useRef(false);

  useEffect(() => {
    if (autoTried.current || current.lat != null) return;
    autoTried.current = true;
    capture();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const capture = () => {
    if (!navigator.geolocation) {
      setGpsError("This device or browser cannot read GPS. Enter the coordinates manually.");
      return;
    }
    setLocating(true);
    setGpsError("");
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude, altitude, accuracy } = position.coords;
        onChange({
          lat: Number(latitude.toFixed(7)),
          lng: Number(longitude.toFixed(7)),
          ...(altitude != null ? { alt: Math.round(altitude * 10) / 10 } : {}),
          ...(accuracy != null ? { accuracy: Math.round(accuracy * 10) / 10 } : {}),
          captured_at: new Date().toISOString(),
        });
        setLocating(false);
      },
      (err) => {
        setGpsError(err.message || "Could not read the location.");
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 30000, maximumAge: 0 }
    );
  };

  const setPart = (part, raw) => {
    const next = { ...current, [part]: raw === "" ? undefined : raw };
    onChange(Object.values(next).some((v) => !isBlank(v)) ? next : null);
  };

  return (
    <Stack spacing={1.25}>
      <Box>
        <Button
          variant="outlined"
          startIcon={<MyLocationRounded />}
          onClick={capture}
          disabled={locating}
          sx={{
            fontFamily: fontBody,
            fontWeight: 700,
            textTransform: "none",
            borderRadius: "10px",
            borderColor: accentGold,
            color: accentGold,
          }}
        >
          {locating ? "Reading GPS…" : current.lat != null ? "Capture again" : "Capture location"}
        </Button>
      </Box>
      <Box sx={{ display: "grid", gap: 1, gridTemplateColumns: { xs: "1fr 1fr", md: "repeat(4, minmax(0, 1fr))" } }}>
        {[
          ["lat", "Latitude"],
          ["lng", "Longitude"],
          ["alt", "Altitude (m)"],
          ["accuracy", "Accuracy (m)"],
        ].map(([part, label]) => (
          <TextField
            key={part}
            size="small"
            label={label}
            value={current[part] ?? ""}
            onChange={(e) => setPart(part, e.target.value)}
            error={Boolean(error) && (part === "lat" || part === "lng")}
            slotProps={{ htmlInput: { inputMode: "decimal" } }}
            sx={compactInputSx}
          />
        ))}
      </Box>
      {gpsError ? <Typography sx={{ color: "#9B2C1A", fontSize: "0.8rem", fontWeight: 600 }}>{gpsError}</Typography> : null}
    </Stack>
  );
}

/** Thumbnails of photo answers; clicking one opens the full-screen viewer (zoom, browse, download). */
export function PhotoGallery({ photos, onRemove, size = 96, title }) {
  const list = Array.isArray(photos) ? photos : [];
  const [viewing, setViewing] = useState(null);
  return (
    <Stack direction="row" flexWrap="wrap" useFlexGap gap={1}>
      {list.map((photo, idx) => (
        <Box
          key={photo.path}
          sx={{
            position: "relative",
            width: size,
            height: size,
            borderRadius: "12px",
            overflow: "hidden",
            border: "1px solid rgba(15,61,62,0.14)",
            bgcolor: warmCream,
            "&:hover .photo-actions": { opacity: 1 },
          }}
        >
          <Box
            component="button"
            type="button"
            onClick={() => setViewing(idx)}
            aria-label={`View photo ${idx + 1}`}
            sx={{ display: "block", width: "100%", height: "100%", p: 0, border: 0, cursor: "zoom-in", bgcolor: "transparent" }}
          >
            <Box component="img" src={fileUrl(photo.path)} alt={`Photo ${idx + 1}`} loading="lazy" sx={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
          </Box>
          {!onRemove ? (
            <Stack
              className="photo-actions"
              direction="row"
              spacing={0.5}
              sx={{ position: "absolute", left: 4, bottom: 4, opacity: { xs: 1, md: 0 }, transition: "opacity 0.15s ease" }}
            >
              <Tooltip title="View full size">
                <IconButton size="small" onClick={() => setViewing(idx)} sx={{ bgcolor: "rgba(0,0,0,0.55)", color: "#fff", p: 0.4, "&:hover": { bgcolor: "rgba(0,0,0,0.75)" } }}>
                  <ZoomInRounded sx={{ fontSize: "1rem" }} />
                </IconButton>
              </Tooltip>
              <Tooltip title="Download">
                <IconButton
                  size="small"
                  onClick={() => downloadPhoto(photo, idx, title).catch((e) => alertError("Download failed", e.message))}
                  sx={{ bgcolor: "rgba(224,161,6,0.9)", color: "#fff", p: 0.4, "&:hover": { bgcolor: "#E0A106" } }}
                >
                  <DownloadRounded sx={{ fontSize: "1rem" }} />
                </IconButton>
              </Tooltip>
            </Stack>
          ) : null}
          {onRemove ? (
            <IconButton
              size="small"
              aria-label="Remove photo"
              onClick={() => onRemove(idx)}
              sx={{ position: "absolute", top: 4, right: 4, bgcolor: "rgba(0,0,0,0.55)", color: "#fff", p: 0.35, "&:hover": { bgcolor: "rgba(155,44,26,0.9)" } }}
            >
              <DeleteOutlineRounded sx={{ fontSize: "1rem" }} />
            </IconButton>
          ) : null}
        </Box>
      ))}
      <PhotoViewer photos={list} index={viewing} onIndexChange={setViewing} onClose={() => setViewing(null)} title={title} />
    </Stack>
  );
}

function ImageInput({ field, value, onChange }) {
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const inputRef = useRef(null);
  const photos = Array.isArray(value) ? value : [];
  const max = Number(field.max_photos) || 1;

  const addFiles = async (files) => {
    const room = max - photos.length;
    const chosen = Array.from(files || []).slice(0, Math.max(room, 0));
    if (!chosen.length) return;
    setUploading(true);
    setUploadError("");
    const added = [];
    try {
      for (const file of chosen) {
        const stored = await uploadPhoto(file);
        added.push({ path: stored.path, size: stored.size, captured_at: new Date(file.lastModified || Date.now()).toISOString() });
      }
    } catch (e) {
      setUploadError(e.message);
    } finally {
      if (added.length) onChange([...photos, ...added]);
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  return (
    <Stack spacing={1.25}>
      {photos.length ? (
        <PhotoGallery
          photos={photos}
          onRemove={(idx) => {
            const next = photos.filter((_, i) => i !== idx);
            onChange(next.length ? next : null);
          }}
        />
      ) : null}
      {photos.length < max ? (
        <Box>
          <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp" capture="environment" multiple={max - photos.length > 1} hidden onChange={(e) => addFiles(e.target.files)} />
          <Button
            variant="outlined"
            startIcon={<PhotoCameraRounded />}
            disabled={uploading}
            onClick={() => inputRef.current?.click()}
            sx={{ fontFamily: fontBody, fontWeight: 700, textTransform: "none", borderRadius: "10px", borderColor: accentGold, color: accentGold }}
          >
            {uploading ? "Uploading…" : photos.length ? "Add another photo" : "Add photo"}
          </Button>
          <Typography component="span" sx={{ ml: 1.25, color: textMuted, fontSize: "0.78rem" }}>
            {photos.length}/{max}
          </Typography>
        </Box>
      ) : null}
      {uploadError ? <Typography sx={{ color: "#9B2C1A", fontSize: "0.8rem", fontWeight: 600 }}>{uploadError}</Typography> : null}
    </Stack>
  );
}

/** Input for any non-table question type. `compact` is used inside table cells. */
export function FieldInput({ field, value, onChange, error, compact = false }) {
  const sx = compact ? compactInputSx : inputSx;
  const size = compact ? "small" : "medium";
  const unitAdornment = field.unit
    ? { input: { endAdornment: <InputAdornment position="end">{field.unit}</InputAdornment> } }
    : undefined;

  switch (field.type) {
    case "text":
    case "textarea":
      return (
        <TextField
          fullWidth
          size={size}
          multiline={field.type === "textarea"}
          minRows={field.type === "textarea" && !compact ? 3 : undefined}
          value={value ?? ""}
          onChange={(e) => onChange(e.target.value)}
          error={Boolean(error)}
          sx={sx}
        />
      );
    case "integer":
    case "decimal":
      return (
        <TextField
          fullWidth
          size={size}
          value={value ?? ""}
          onChange={(e) => onChange(e.target.value.replace(",", "."))}
          error={Boolean(error)}
          placeholder={field.min != null && field.max != null ? `${field.min}–${field.max}` : field.max != null ? `max ${field.max}` : undefined}
          slotProps={{
            ...(compact ? {} : unitAdornment),
            htmlInput: { inputMode: field.type === "integer" ? "numeric" : "decimal" },
          }}
          sx={sx}
        />
      );
    case "date":
    case "month":
      return (
        <TextField
          fullWidth
          size={size}
          type={field.type}
          value={value ?? ""}
          onChange={(e) => onChange(e.target.value)}
          error={Boolean(error)}
          sx={sx}
        />
      );
    case "select_one":
    case "select_multiple":
    case "yes_no": {
      const options = optionsFor(field);
      const multiple = field.type === "select_multiple";
      const useChips = !compact ? options.length <= CHIP_LIMIT : field.type === "yes_no";
      return useChips ? (
        <ChoiceChips options={options} value={value} multiple={multiple} onChange={onChange} compact={compact} />
      ) : (
        <ChoiceSelect options={options} value={value} multiple={multiple} onChange={onChange} compact={compact} />
      );
    }
    case "gps":
      return <GpsInput value={value} onChange={onChange} error={error} />;
    case "image":
      return <ImageInput field={field} value={value} onChange={onChange} />;
    default:
      return null;
  }
}

/* ------------------------------------------------------------------ */
/* Tables                                                              */
/* ------------------------------------------------------------------ */

/** Which columns are shown for one row, applying row-level conditions in column order. */
function visibleColumns(columns, row, context) {
  const rowContext = { ...context };
  const shown = new Set();
  for (const column of columns) {
    if (!isRelevant(column, rowContext)) continue;
    shown.add(column.key);
    if (!isBlank(row?.[column.key])) rowContext[column.key] = row[column.key];
  }
  return shown;
}

function TableInput({ field, value, onChange, context, readOnly }) {
  const { rows, columns } = field.table;
  const list = Array.isArray(value) ? value : [];
  const fixed = rows.mode === "fixed";

  const rowEntries = fixed
    ? rows.items.map((item) => ({ id: String(item.value), label: item.label || item.value, row: list.find((r) => String(r._row) === String(item.value)) || {} }))
    : list.map((row, idx) => ({ id: idx, label: `${rows.label || "Row"} ${idx + 1}`, row }));

  const setCell = (entryId, key, cellValue) => {
    if (fixed) {
      const others = list.filter((r) => String(r._row) !== entryId);
      const existing = list.find((r) => String(r._row) === entryId) || { _row: entryId };
      const nextRow = { ...existing, [key]: cellValue };
      const order = rows.items.map((i) => String(i.value));
      onChange([...others, nextRow].sort((a, b) => order.indexOf(String(a._row)) - order.indexOf(String(b._row))));
    } else {
      onChange(list.map((r, idx) => (idx === entryId ? { ...r, [key]: cellValue } : r)));
    }
  };

  const maxRows = Number(rows.max) || 500;
  const shownEntries = readOnly
    ? rowEntries.filter(({ row }) => Object.entries(row).some(([k, v]) => k !== "_row" && !isBlank(v)))
    : rowEntries;

  if (readOnly && shownEntries.length === 0) {
    return <Typography sx={{ color: textMuted, fontSize: "0.85rem", fontStyle: "italic" }}>No rows answered</Typography>;
  }

  return (
    <Box>
      <TableContainer
        sx={{
          border: "1px solid rgba(15,61,62,0.1)",
          borderRadius: "12px",
          overflowX: "auto",
          bgcolor: "var(--kd-surface)",
        }}
      >
        <Table size="small" sx={{ minWidth: Math.max(480, 140 + columns.length * (readOnly ? 130 : 170)) }}>
          <TableHead>
            <TableRow
              sx={{
                ...tableHeadSx,
                "& .MuiTableCell-head": {
                  ...tableHeadSx["& .MuiTableCell-head"],
                  textTransform: "none",
                  letterSpacing: 0,
                  fontSize: "0.78rem",
                  lineHeight: 1.35,
                },
              }}
            >
              <TableCell sx={{ position: "sticky", left: 0, zIndex: 2, minWidth: 90 }}>{rows.label || (fixed ? "Row" : "#")}</TableCell>
              {columns.map((column) => (
                <TableCell key={column.key} sx={{ whiteSpace: "normal !important", minWidth: readOnly ? 110 : 150, verticalAlign: "bottom" }}>
                  {column.label}
                  {column.unit ? <Box component="span" sx={{ textTransform: "none", color: textMuted }}> ({column.unit})</Box> : null}
                  {column.required ? <Box component="span" sx={{ color: "#9B2C1A" }}> *</Box> : null}
                </TableCell>
              ))}
              {!fixed && !readOnly ? <TableCell width={48} /> : null}
            </TableRow>
          </TableHead>
          <TableBody>
            {shownEntries.map(({ id, label, row }) => {
              const shown = visibleColumns(columns, row, context);
              return (
                <TableRow key={id} sx={{ "& td": { borderColor: "rgba(15,61,62,0.06)", py: 0.75, verticalAlign: "top" } }}>
                  <TableCell
                    sx={{
                      position: "sticky",
                      left: 0,
                      zIndex: 1,
                      bgcolor: "#F3F7F5",
                      fontWeight: 800,
                      color: primaryGreen,
                      fontSize: "0.85rem",
                      pt: "14px !important",
                    }}
                  >
                    {label}
                  </TableCell>
                  {columns.map((column) => (
                    <TableCell key={column.key}>
                      {!shown.has(column.key) ? (
                        <Typography sx={{ color: "rgba(15,61,62,0.25)", textAlign: "center", pt: 0.75 }}>—</Typography>
                      ) : readOnly ? (
                        <Typography sx={{ fontSize: "0.85rem", fontWeight: 600, color: textPrimary, pt: 0.5 }}>
                          {formatAnswer(column, row[column.key]) || <Box component="span" sx={{ color: textMuted }}>—</Box>}
                        </Typography>
                      ) : (
                        <FieldInput field={column} value={row[column.key]} onChange={(v) => setCell(id, column.key, v)} compact />
                      )}
                    </TableCell>
                  ))}
                  {!fixed && !readOnly ? (
                    <TableCell>
                      <Tooltip title="Remove row">
                        <IconButton size="small" onClick={() => onChange(list.filter((_, idx) => idx !== id))}>
                          <DeleteOutlineRounded fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </TableCell>
                  ) : null}
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </TableContainer>
      {!fixed && !readOnly ? (
        <Button
          startIcon={<AddRounded />}
          onClick={() => onChange([...list, {}])}
          disabled={list.length >= maxRows}
          sx={{ mt: 1, fontFamily: fontBody, fontWeight: 700, textTransform: "none", color: accentGold }}
        >
          Add {String(rows.label || "row").toLowerCase()}
        </Button>
      ) : null}
    </Box>
  );
}

/* ------------------------------------------------------------------ */
/* Questions and sections                                              */
/* ------------------------------------------------------------------ */

function QuestionBlock({ field, value, onChange, error, context, readOnly }) {
  if (field.type === "note") {
    return (
      <Stack
        direction="row"
        spacing={1}
        sx={{ p: 1.5, borderRadius: "12px", bgcolor: "rgba(224,161,6,0.1)", border: "1px solid rgba(224,161,6,0.35)" }}
      >
        <InfoOutlined sx={{ color: "#A87800", fontSize: "1.15rem", mt: 0.1 }} />
        <Box>
          <Typography sx={{ fontFamily: fontBody, fontWeight: 700, color: textPrimary, fontSize: "0.9rem" }}>{field.label}</Typography>
          {field.hint ? <Typography sx={{ color: textSecondary, fontSize: "0.82rem", mt: 0.25 }}>{field.hint}</Typography> : null}
        </Box>
      </Stack>
    );
  }

  return (
    <Box>
      <Typography sx={{ fontFamily: fontBody, fontWeight: 700, color: textPrimary, fontSize: "0.92rem", lineHeight: 1.4 }}>
        {field.label}
        {field.required ? <Box component="span" sx={{ color: "#9B2C1A" }}> *</Box> : null}
      </Typography>
      {field.hint && !readOnly ? (
        <Typography sx={{ color: textMuted, fontSize: "0.8rem", mt: 0.25, lineHeight: 1.4 }}>{field.hint}</Typography>
      ) : null}
      <Box sx={{ mt: 1 }}>
        {field.type === "table" ? (
          <TableInput field={field} value={value} onChange={onChange} context={context} readOnly={readOnly} />
        ) : readOnly && field.type === "image" && !isBlank(value) ? (
          <PhotoGallery photos={value} size={120} title={field.label} />
        ) : readOnly ? (
          <Typography sx={{ fontWeight: 600, color: isBlank(value) ? textMuted : textSecondary, fontSize: "0.9rem", whiteSpace: "pre-wrap" }}>
            {isBlank(value) ? "Not answered" : formatAnswer(field, value)}
          </Typography>
        ) : (
          <FieldInput field={field} value={value} onChange={onChange} error={error} />
        )}
      </Box>
      {error ? <Typography sx={{ color: "#9B2C1A", fontSize: "0.8rem", fontWeight: 600, mt: 0.6 }}>{error}</Typography> : null}
    </Box>
  );
}

/**
 * Renders the visible questions of one section.
 * `context` = answers that count for conditions (see visibleValues), `data` = raw answers being edited.
 */
export function SectionFields({ section, data, context, onFieldChange, errors = {}, readOnly = false, hideUnanswered = false }) {
  const fields = (section.fields || []).filter((field) => {
    if (!isRelevant(field, context)) return false;
    if (hideUnanswered && field.type !== "note" && isBlank(data[field.key])) return false;
    if (hideUnanswered && field.type === "note") return false;
    return true;
  });

  if (fields.length === 0) {
    return (
      <Typography sx={{ color: textMuted, fontSize: "0.88rem", fontStyle: "italic" }}>
        {readOnly ? "No answers in this section." : "No questions apply here based on earlier answers."}
      </Typography>
    );
  }

  return (
    <Stack spacing={2.25}>
      {fields.map((field) => (
        <Box
          key={field.key}
          id={`q-${field.key}`}
          sx={{
            pl: 1.5,
            borderLeft: `3px solid ${errors[field.key] ? "#9B2C1A" : field.relevant ? "rgba(224,161,6,0.6)" : "rgba(15,61,62,0.12)"}`,
          }}
        >
          <QuestionBlock
            field={field}
            value={data[field.key]}
            onChange={(v) => onFieldChange?.(field.key, v)}
            error={errors[field.key]}
            context={context}
            readOnly={readOnly}
          />
        </Box>
      ))}
    </Stack>
  );
}
