import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  Alert,
  Box,
  Button,
  Checkbox,
  Collapse,
  Divider,
  FormControlLabel,
  IconButton,
  ListItemIcon,
  ListItemText,
  ListSubheader,
  Menu,
  MenuItem,
  Skeleton,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import {
  ArrowBackRounded,
  DataObjectRounded,
  DeleteOutlineRounded,
  DownloadRounded,
  EditRounded,
  ExpandMoreRounded,
  GridOnRounded,
  HelpOutlineRounded,
  MapRounded,
  TableViewRounded,
  TextSnippetRounded,
  ScienceRounded,
  VisibilityRounded,
} from "@mui/icons-material";
import { apiRequest, downloadFile } from "../../lib/api";
import { PremiumDialog } from "../Users/usersUi";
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
  StatusChip,
  accentTopSx,
  alertError,
  confirmDanger,
  formatDateTime,
  formsPageSx,
  panelSx,
  tableHeadSx,
  toastSuccess,
} from "./formsUi";
import { SectionFields } from "./FormRenderer";
import { formatAnswer, isBlank, visibleValues } from "./formLogic";

const PREVIEW_TYPES = ["text", "integer", "decimal", "date", "month", "select_one", "yes_no"];

function submittedAt(s) {
  return s.createdAt || s.created_at;
}

function DataGuide({ form, tables, hasGps }) {
  const [open, setOpen] = useState(false);
  const item = (title, text) => (
    <Box>
      <Typography sx={{ fontWeight: 800, color: textPrimary, fontSize: "0.86rem" }}>{title}</Typography>
      <Typography sx={{ color: textSecondary, fontSize: "0.82rem", lineHeight: 1.5 }}>{text}</Typography>
    </Box>
  );
  return (
    <Box sx={{ ...panelSx, mb: 1.5 }}>
      <Stack direction="row" alignItems="center" spacing={1} onClick={() => setOpen((v) => !v)} sx={{ px: 2, py: 1.1, cursor: "pointer" }}>
        <HelpOutlineRounded sx={{ color: accentGold }} />
        <Typography sx={{ flex: 1, fontFamily: fontBody, fontWeight: 800, color: textPrimary, fontSize: "0.9rem" }}>
          What is in each download?
        </Typography>
        <ExpandMoreRounded sx={{ color: textMuted, transform: open ? "rotate(180deg)" : "none", transition: "transform 0.2s ease" }} />
      </Stack>
      <Collapse in={open}>
        <Divider sx={{ borderColor: "rgba(15,61,62,0.08)" }} />
        <Box sx={{ p: 2, display: "grid", gap: 1.75, gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" } }}>
          {item(
            "Excel workbook (.xlsx) — recommended",
            `Sheet "About" describes the form and export. Sheet "Data" has one row per submission: row 1 holds the variable names, row 2 the full question text. ${
              tables.length ? `Each of the ${tables.length} table question(s) also gets its own sheet with one row per year/row (long format), linked by submission_id. ` : ""
            }Sheet "Codebook" lists every variable with its section, question, type, unit, allowed range, choice codes and display condition.`
          )}
          {item(
            "CSV (main)",
            "One row per submission, every question as a column. Yearly/fixed tables are spread across columns named table_row_column (e.g. b19_replanting_2020_replanted_count). Opens in Excel, R, Stata, SPSS and Python."
          )}
          {item(
            "R / Python analysis pack (.zip)",
            "Tidy files for analysis: submissions.csv (one row per submission), one table_*.csv per table question, choices.csv (one row per selected option), photos.csv (photo links), codebook.csv, and README.txt with the R and Python commands to load and join them. Choice answers stay as codes; labels are in the codebook and choices file."
          )}
          {item(
            "CSV per table",
            "Long format for one table: submission_id, row (e.g. year) and one column per table question. Best for analysing yearly records over time."
          )}
          {item(
            "Codes or labels",
            'By default choices are exported as codes (e.g. "full_sun"). Tick "Use choice labels" to write the text instead ("Full sun"). Multiple-choice questions get one 0/1 column per choice plus the full answer.'
          )}
          {item(
            "JSON",
            "The complete form definition plus every submission exactly as stored, including nested tables. Use for backups or for loading into other systems."
          )}
          {hasGps
            ? item(
                "GeoJSON (map)",
                "One point per submission from the GPS question, with the other answers as properties. Opens directly in QGIS, ArcGIS, Google Earth (via conversion) and geojson.io."
              )
            : null}
          {item(
            "Hidden questions",
            "Questions skipped by a condition are left blank, never filled with a stale answer. GPS is split into latitude, longitude, altitude and accuracy columns."
          )}
          {item("Form version", `Every submission records the form version it was collected with (current: v${form.version}).`)}
        </Box>
      </Collapse>
    </Box>
  );
}

function EmptySubmissions({ form, filtered }) {
  return (
    <Box sx={{ textAlign: "center", py: 6, px: 2 }}>
      <TableViewRounded sx={{ fontSize: 40, color: "rgba(15,61,62,0.25)" }} />
      <Typography sx={{ color: textSecondary, fontWeight: 600, mt: 1 }}>
        {filtered ? "No submissions in this date range." : "No submissions yet."}
      </Typography>
      {!filtered ? (
        <Typography sx={{ color: textMuted, fontSize: "0.82rem", mt: 0.5 }}>
          {form?.status !== "published"
            ? "Publish the form and assign enumerators to start collecting in the mobile app."
            : form?.assigned_count
              ? "Uploads from assigned enumerators' mobile apps will appear here."
              : "Assign enumerators so they can collect this form in the mobile app."}
        </Typography>
      ) : null}
    </Box>
  );
}

const mobileCardSx = {
  p: 1.5,
  borderRadius: "18px",
  border: "1px solid rgba(15,61,62,0.1)",
  bgcolor: "var(--kd-surface)",
  boxShadow: "0 12px 24px -18px rgba(15,61,62,0.35)",
  position: "relative",
  overflow: "hidden",
  "&::before": { content: '""', position: "absolute", left: 0, top: 0, bottom: 0, width: 3, bgcolor: accentGold },
};

function SubmissionCardSkeletonList({ count = 4 }) {
  return (
    <Stack spacing={1.25} sx={{ p: { xs: 1.25, sm: 1.5 } }}>
      {Array.from({ length: count }, (_, i) => (
        <Box key={i} sx={mobileCardSx}>
          <Skeleton width="55%" height={22} />
          <Skeleton width="35%" height={16} />
          <Skeleton variant="rounded" height={54} sx={{ borderRadius: "12px", mt: 1.25 }} />
          <Skeleton variant="rounded" height={32} sx={{ borderRadius: "10px", mt: 1.25 }} />
        </Box>
      ))}
    </Stack>
  );
}

function SubmissionMobileCard({ row, index, previewFields, onView, onDelete }) {
  return (
    <Box sx={mobileCardSx}>
      <Stack direction="row" spacing={1} alignItems="flex-start" onClick={onView} sx={{ cursor: "pointer" }}>
        <Box sx={{ minWidth: 0, flex: 1 }}>
          <Typography sx={{ fontFamily: fontBody, fontWeight: 800, color: textPrimary, fontSize: "0.95rem", lineHeight: 1.3 }}>
            {formatDateTime(submittedAt(row))}
          </Typography>
          <Typography sx={{ fontFamily: fontBody, fontSize: "0.78rem", color: textSecondary, mt: 0.2, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            By {row.submitter?.name || "—"}
          </Typography>
        </Box>
        <Stack direction="row" spacing={0.5} sx={{ flexShrink: 0 }}>
          <Box sx={{ px: 0.9, py: 0.2, borderRadius: 99, bgcolor: "rgba(15,61,62,0.06)", color: textMuted, fontSize: "0.72rem", fontWeight: 800 }}>
            #{index}
          </Box>
          <Box sx={{ px: 0.9, py: 0.2, borderRadius: 99, bgcolor: "rgba(201,154,46,0.14)", color: accentGold, fontSize: "0.72rem", fontWeight: 800 }}>
            v{row.form_version}
          </Box>
        </Stack>
      </Stack>

      {previewFields.length ? (
        <Box sx={{ mt: 1.2, p: 1.1, borderRadius: "12px", bgcolor: "rgba(15,61,62,0.035)", display: "grid", gap: 0.8 }}>
          {previewFields.map((f) => (
            <Box key={f.key} sx={{ minWidth: 0 }}>
              <Typography sx={{ fontSize: "0.68rem", fontWeight: 800, color: textMuted, textTransform: "uppercase", letterSpacing: "0.05em", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {f.label}
              </Typography>
              <Typography sx={{ fontSize: "0.85rem", color: textPrimary, fontWeight: 600, wordBreak: "break-word" }}>
                {isBlank(row.data?.[f.key]) ? <Box component="span" sx={{ color: textMuted, fontWeight: 400 }}>—</Box> : formatAnswer(f, row.data[f.key])}
              </Typography>
            </Box>
          ))}
        </Box>
      ) : null}

      <Stack direction="row" spacing={1} sx={{ mt: 1.2 }}>
        <Button size="small" startIcon={<VisibilityRounded />} onClick={onView} sx={{ ...ghostBtnSx, color: primaryGreen, flex: 1 }}>
          View
        </Button>
        <Tooltip title="Delete">
          <IconButton size="small" onClick={onDelete} sx={{ color: "#9B2C1A", border: "1px solid rgba(155,44,26,0.2)", borderRadius: "10px" }}>
            <DeleteOutlineRounded fontSize="small" />
          </IconButton>
        </Tooltip>
      </Stack>
    </Box>
  );
}

export default function FormData() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [form, setForm] = useState(null);
  const [rows, setRows] = useState(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(20);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [exportAnchor, setExportAnchor] = useState(null);
  const [useLabels, setUseLabels] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [viewing, setViewing] = useState(null);
  const [editing, setEditing] = useState(false);
  const [editData, setEditData] = useState({});
  const [editErrors, setEditErrors] = useState([]);
  const [savingEdit, setSavingEdit] = useState(false);
  const requestId = useRef(0);

  useEffect(() => {
    apiRequest(`/forms/${id}`)
      .then((res) => setForm(res.data))
      .catch((e) => setError(e.message));
  }, [id]);

  const loadRows = useCallback(async () => {
    const current = ++requestId.current;
    setRefreshing(true);
    try {
      const res = await apiRequest(`/forms/${id}/submissions`, { query: { page: page + 1, limit: rowsPerPage, from, to } });
      if (current !== requestId.current) return;
      setRows(res.data || []);
      setTotal(res.pagination?.total || 0);
      setError("");
    } catch (e) {
      if (current === requestId.current) {
        setError(e.message);
        setRows((prev) => prev || []);
      }
    } finally {
      if (current === requestId.current) setRefreshing(false);
    }
  }, [id, page, rowsPerPage, from, to]);

  useEffect(() => {
    loadRows();
  }, [loadRows]);

  const schema = form?.schema;
  const allFields = useMemo(() => (schema?.sections || []).flatMap((s) => s.fields || []), [schema]);
  const tables = useMemo(() => allFields.filter((f) => f.type === "table"), [allFields]);
  const hasGps = useMemo(() => allFields.some((f) => f.type === "gps"), [allFields]);
  const previewFields = useMemo(() => allFields.filter((f) => PREVIEW_TYPES.includes(f.type)).slice(0, 3), [allFields]);

  const runExport = async (format, table) => {
    setExportAnchor(null);
    setDownloading(true);
    try {
      await downloadFile(`/forms/${id}/export`, {
        query: { format, table, labels: useLabels ? 1 : undefined, from, to },
        fallbackName: `export.${format}`,
      });
    } catch (e) {
      alertError("Download failed", e.message);
    } finally {
      setDownloading(false);
    }
  };

  const openView = async (row) => {
    setViewing(row);
    setEditing(false);
    setEditErrors([]);
    try {
      const res = await apiRequest(`/forms/${id}/submissions/${row.id}`);
      setViewing(res.data);
    } catch {
      /* keep the list copy */
    }
  };

  const remove = async (row) => {
    const ok = await confirmDanger("Delete submission?", `The submission from ${formatDateTime(submittedAt(row))} will be permanently removed.`);
    if (!ok) return;
    try {
      await apiRequest(`/forms/${id}/submissions/${row.id}`, { method: "DELETE" });
      toastSuccess("Submission deleted");
      setViewing(null);
      setForm((prev) => (prev ? { ...prev, submission_count: Math.max(0, prev.submission_count - 1) } : prev));
      loadRows();
    } catch (e) {
      alertError("Delete failed", e.message);
    }
  };

  const saveEdit = async () => {
    setSavingEdit(true);
    setEditErrors([]);
    try {
      const res = await apiRequest(`/forms/${id}/submissions/${viewing.id}`, { method: "PUT", body: { data: editData } });
      setViewing(res.data);
      setEditing(false);
      toastSuccess("Submission updated");
      loadRows();
    } catch (e) {
      if (e.errors?.length) setEditErrors(e.errors);
      else alertError("Update failed", e.message);
    } finally {
      setSavingEdit(false);
    }
  };

  const viewData = editing ? editData : viewing?.data || {};
  const viewContext = useMemo(() => visibleValues(schema, viewData), [schema, viewData]);
  const showSkeleton = rows == null || !form;

  return (
    <Box sx={formsPageSx}>
      <Box sx={{ ...panelSx, ...accentTopSx, px: { xs: 1.25, sm: 2 }, py: 1.25, mb: 1.5 }}>
        <Stack direction={{ xs: "column", md: "row" }} spacing={1.25} alignItems={{ md: "center" }}>
          <Stack direction="row" spacing={1} alignItems="center" sx={{ flex: 1, minWidth: 0 }}>
            <IconButton onClick={() => navigate("/forms")} aria-label="Back to forms">
              <ArrowBackRounded />
            </IconButton>
            <Box sx={{ minWidth: 0 }}>
              {form ? (
                <>
                  <Stack direction="row" spacing={1} alignItems="center">
                    <Typography sx={{ fontFamily: fontBody, fontWeight: 800, color: textPrimary, fontSize: "1.05rem", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {form.title}
                    </Typography>
                    <StatusChip status={form.status} />
                  </Stack>
                  <Typography sx={{ color: textMuted, fontSize: "0.78rem", fontWeight: 600 }}>
                    {form.code ? `${form.code} · ` : ""}v{form.version} · {form.submission_count} submission{form.submission_count === 1 ? "" : "s"} in total
                  </Typography>
                </>
              ) : (
                <>
                  <Skeleton width={220} height={26} />
                  <Skeleton width={160} height={18} />
                </>
              )}
            </Box>
          </Stack>
          <Stack direction={{ xs: "column", sm: "row" }} spacing={1} alignItems={{ sm: "center" }}>
            <Stack direction="row" spacing={1}>
              <TextField
                size="small"
                type="date"
                label="From"
                value={from}
                onChange={(e) => {
                  setFrom(e.target.value);
                  setPage(0);
                }}
                slotProps={{ inputLabel: { shrink: true } }}
                sx={{ ...inputSx, flex: 1, "& .MuiOutlinedInput-root": { ...inputSx["& .MuiOutlinedInput-root"], minHeight: 40 } }}
              />
              <TextField
                size="small"
                type="date"
                label="To"
                value={to}
                onChange={(e) => {
                  setTo(e.target.value);
                  setPage(0);
                }}
                slotProps={{ inputLabel: { shrink: true } }}
                sx={{ ...inputSx, flex: 1, "& .MuiOutlinedInput-root": { ...inputSx["& .MuiOutlinedInput-root"], minHeight: 40 } }}
              />
            </Stack>
            <Button
              variant="contained"
              startIcon={<DownloadRounded />}
              endIcon={<ExpandMoreRounded />}
              disabled={!form || downloading}
              onClick={(e) => setExportAnchor(e.currentTarget)}
              sx={{ ...primaryBtnSx, py: 0.85, px: 2, whiteSpace: "nowrap" }}
            >
              {downloading ? "Preparing…" : "Download"}
            </Button>
          </Stack>
        </Stack>
      </Box>

      {form ? <DataGuide form={form} tables={tables} hasGps={hasGps} /> : null}

      {error ? (
        <Alert severity="error" sx={{ mb: 1.5, borderRadius: "12px" }} onClose={() => setError("")}>
          {error}
        </Alert>
      ) : null}

      <Box sx={{ ...panelSx, ...accentTopSx }}>
        <Box
          sx={{
            display: { xs: "block", md: "none" },
            opacity: refreshing && !showSkeleton ? 0.55 : 1,
            transition: "opacity 0.2s ease",
          }}
        >
          {showSkeleton ? (
            <SubmissionCardSkeletonList />
          ) : rows.length === 0 ? (
            <EmptySubmissions form={form} filtered={Boolean(from || to)} />
          ) : (
            <Stack spacing={1.35} sx={{ p: { xs: 1.25, sm: 1.5 } }}>
              {rows.map((row, idx) => (
                <SubmissionMobileCard
                  key={row.id}
                  row={row}
                  index={page * rowsPerPage + idx + 1}
                  previewFields={previewFields}
                  onView={() => openView(row)}
                  onDelete={() => remove(row)}
                />
              ))}
            </Stack>
          )}
        </Box>

        <TableContainer
          sx={{
            display: { xs: "none", md: "block" },
            "& .MuiTableBody-root": { opacity: refreshing && !showSkeleton ? 0.55 : 1, transition: "opacity 0.2s ease" },
          }}
        >
          <Table size="small" sx={{ minWidth: 720 }}>
            <TableHead>
              <TableRow sx={tableHeadSx}>
                <TableCell width={48}>#</TableCell>
                <TableCell>Submitted</TableCell>
                <TableCell>By</TableCell>
                <TableCell>Ver.</TableCell>
                {previewFields.map((f) => (
                  <TableCell key={f.key} sx={{ maxWidth: 200, overflow: "hidden", textOverflow: "ellipsis" }}>
                    <Tooltip title={f.label}>
                      <span>{f.label}</span>
                    </Tooltip>
                  </TableCell>
                ))}
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {showSkeleton ? (
                Array.from({ length: 6 }, (_, i) => (
                  <TableRow key={i}>
                    {Array.from({ length: 5 + Math.max(previewFields.length, 2) }, (__, j) => (
                      <TableCell key={j}>
                        <Skeleton height={22} />
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              ) : rows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5 + previewFields.length} sx={{ p: 0 }}>
                    <EmptySubmissions form={form} filtered={Boolean(from || to)} />
                  </TableCell>
                </TableRow>
              ) : (
                rows.map((row, idx) => (
                  <TableRow key={row.id} hover sx={{ "& td": { borderColor: "rgba(15,61,62,0.06)", py: 1 } }}>
                    <TableCell sx={{ fontWeight: 700, color: textMuted, fontSize: "0.8rem" }}>{page * rowsPerPage + idx + 1}</TableCell>
                    <TableCell sx={{ whiteSpace: "nowrap", fontWeight: 600, color: textPrimary, fontSize: "0.85rem" }}>{formatDateTime(submittedAt(row))}</TableCell>
                    <TableCell sx={{ fontSize: "0.85rem", color: textSecondary }}>{row.submitter?.name || "—"}</TableCell>
                    <TableCell sx={{ fontSize: "0.85rem", color: textSecondary }}>v{row.form_version}</TableCell>
                    {previewFields.map((f) => (
                      <TableCell key={f.key} sx={{ fontSize: "0.85rem", color: textPrimary, maxWidth: 200, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {isBlank(row.data?.[f.key]) ? <Box component="span" sx={{ color: textMuted }}>—</Box> : formatAnswer(f, row.data[f.key])}
                      </TableCell>
                    ))}
                    <TableCell align="right" sx={{ whiteSpace: "nowrap" }}>
                      <Tooltip title="View">
                        <IconButton size="small" onClick={() => openView(row)}>
                          <VisibilityRounded fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Delete">
                        <IconButton size="small" onClick={() => remove(row)}>
                          <DeleteOutlineRounded fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
        <TablePagination
          component="div"
          count={total}
          page={page}
          onPageChange={(_, p) => setPage(p)}
          rowsPerPage={rowsPerPage}
          onRowsPerPageChange={(e) => {
            setRowsPerPage(Number(e.target.value));
            setPage(0);
          }}
          rowsPerPageOptions={[10, 20, 50, 100]}
          labelRowsPerPage="Per page"
          sx={{
            borderTop: "1px solid rgba(15,61,62,0.08)",
            "& .MuiTablePagination-toolbar": { flexWrap: "wrap", justifyContent: "flex-end", px: { xs: 1, sm: 2 } },
            "& .MuiTablePagination-spacer": { display: { xs: "none", sm: "block" } },
          }}
        />
      </Box>

      <Menu
        anchorEl={exportAnchor}
        open={Boolean(exportAnchor)}
        onClose={() => setExportAnchor(null)}
        slotProps={{ paper: { sx: { borderRadius: "14px", minWidth: 300, maxHeight: 520 } } }}
      >
        <MenuItem onClick={() => runExport("xlsx")}>
          <ListItemIcon>
            <GridOnRounded fontSize="small" sx={{ color: primaryGreen }} />
          </ListItemIcon>
          <ListItemText primary="Excel workbook (.xlsx)" secondary="Data, one sheet per table, codebook" />
        </MenuItem>
        <MenuItem onClick={() => runExport("csv")}>
          <ListItemIcon>
            <TextSnippetRounded fontSize="small" sx={{ color: primaryGreen }} />
          </ListItemIcon>
          <ListItemText primary="CSV — all questions" secondary="One row per submission" />
        </MenuItem>
        <MenuItem onClick={() => runExport("analysis")}>
          <ListItemIcon>
            <ScienceRounded fontSize="small" sx={{ color: primaryGreen }} />
          </ListItemIcon>
          <ListItemText primary="R / Python analysis pack" secondary="Zip of tidy CSVs, codebook and README" />
        </MenuItem>
        {tables.length ? <ListSubheader sx={{ lineHeight: "32px", fontWeight: 800 }}>CSV per table (long format)</ListSubheader> : null}
        {tables.map((t) => (
          <MenuItem key={t.key} onClick={() => runExport("csv", t.key)} sx={{ pl: 2.5 }}>
            <ListItemText
              primary={t.label}
              secondary={t.key}
              slotProps={{ primary: { sx: { fontSize: "0.85rem", whiteSpace: "normal" } }, secondary: { sx: { fontFamily: "monospace", fontSize: "0.72rem" } } }}
            />
          </MenuItem>
        ))}
        <Divider />
        <MenuItem onClick={() => runExport("json")}>
          <ListItemIcon>
            <DataObjectRounded fontSize="small" sx={{ color: primaryGreen }} />
          </ListItemIcon>
          <ListItemText primary="JSON" secondary="Form definition + raw submissions" />
        </MenuItem>
        {hasGps ? (
          <MenuItem onClick={() => runExport("geojson")}>
            <ListItemIcon>
              <MapRounded fontSize="small" sx={{ color: primaryGreen }} />
            </ListItemIcon>
            <ListItemText primary="GeoJSON (map points)" secondary="For QGIS / ArcGIS" />
          </MenuItem>
        ) : null}
        <Divider />
        <Box sx={{ px: 2, py: 0.5 }}>
          <FormControlLabel
            control={<Checkbox size="small" checked={useLabels} onChange={(e) => setUseLabels(e.target.checked)} sx={{ "&.Mui-checked": { color: accentGold } }} />}
            label={<Typography sx={{ fontSize: "0.85rem", fontWeight: 600 }}>Use choice labels instead of codes</Typography>}
          />
          {from || to ? (
            <Typography sx={{ fontSize: "0.75rem", color: textMuted, pb: 0.5 }}>Only submissions in the selected date range are exported. The R / Python pack always uses choice codes.</Typography>
          ) : null}
        </Box>
      </Menu>

      <PremiumDialog
        open={Boolean(viewing)}
        onClose={() => setViewing(null)}
        maxWidth="md"
        title={editing ? "Edit submission" : "Submission"}
        subtitle={viewing ? `${formatDateTime(submittedAt(viewing))} · ${viewing.submitter?.name || "Unknown"} · v${viewing.form_version}` : ""}
        icon={<TableViewRounded />}
        footer={
          editing ? (
            <>
              <Button onClick={() => setEditing(false)} sx={ghostBtnSx}>
                Cancel
              </Button>
              <Button variant="contained" onClick={saveEdit} disabled={savingEdit} sx={primaryBtnSx}>
                {savingEdit ? "Saving…" : "Save changes"}
              </Button>
            </>
          ) : (
            <>
              <Button startIcon={<DeleteOutlineRounded />} onClick={() => remove(viewing)} sx={{ ...ghostBtnSx, color: "#9B2C1A", mr: "auto" }}>
                Delete
              </Button>
              <Button
                startIcon={<EditRounded />}
                onClick={() => {
                  setEditData(JSON.parse(JSON.stringify(viewing?.data || {})));
                  setEditErrors([]);
                  setEditing(true);
                }}
                sx={ghostBtnSx}
              >
                Edit answers
              </Button>
              <Button variant="contained" onClick={() => setViewing(null)} sx={primaryBtnSx}>
                Close
              </Button>
            </>
          )
        }
      >
        {viewing && schema ? (
          <Stack spacing={2.5}>
            {editErrors.length ? (
              <Alert severity="error" sx={{ borderRadius: "12px" }}>
                {editErrors.map((err, i) => (
                  <Typography key={i} sx={{ fontSize: "0.85rem" }}>
                    • {err.message?.startsWith(err.field) ? err.message : `${err.field}: ${err.message}`}
                  </Typography>
                ))}
              </Alert>
            ) : null}
            {viewing.form_version !== form.version ? (
              <Alert severity="info" sx={{ borderRadius: "12px" }}>
                Collected with form v{viewing.form_version}; shown with the current v{form.version} questions.
              </Alert>
            ) : null}
            {schema.sections.map((section) => (
              <Box key={section.id}>
                <Typography sx={{ fontFamily: fontBody, fontWeight: 800, color: primaryGreen, fontSize: "0.98rem", mb: 1.25 }}>{section.title}</Typography>
                <SectionFields
                  section={section}
                  data={viewData}
                  context={viewContext}
                  readOnly={!editing}
                  hideUnanswered={!editing}
                  onFieldChange={(key, value) => setEditData((prev) => ({ ...prev, [key]: value }))}
                />
              </Box>
            ))}
            {viewing.device_info ? (
              <Typography sx={{ color: textMuted, fontSize: "0.75rem" }}>Device: {viewing.device_info}</Typography>
            ) : null}
          </Stack>
        ) : null}
      </PremiumDialog>
    </Box>
  );
}
