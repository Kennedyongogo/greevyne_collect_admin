import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Alert, Box, Button, IconButton, Skeleton, Stack, Typography } from "@mui/material";
import {
  ArrowBackRounded,
  CheckCircleRounded,
  ChevronLeftRounded,
  ChevronRightRounded,
  FactCheckRounded,
  RestartAltRounded,
} from "@mui/icons-material";
import Swal from "sweetalert2";
import { apiRequest } from "../../lib/api";
import {
  accentGold,
  fontBody,
  ghostBtnSx,
  primaryBtnSx,
  primaryGreen,
  textMuted,
  textPrimary,
  textSecondary,
  warmCream,
} from "../Users/usersShared";
import { StatusChip, accentTopSx, formsPageSx, panelSx } from "./formsUi";
import { SectionFields } from "./FormRenderer";
import { isRelevant, sectionErrors, visibleValues } from "./formLogic";

/** Admin preview: walks through the form exactly as the mobile app will, without saving anything. */
export default function FormFill() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [form, setForm] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [data, setData] = useState({});
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState({});
  const topRef = useRef(null);

  useEffect(() => {
    let alive = true;
    apiRequest(`/forms/${id}`)
      .then((res) => alive && setForm(res.data))
      .catch((e) => alive && setLoadError(e.message));
    return () => {
      alive = false;
    };
  }, [id]);

  const sections = useMemo(() => form?.schema?.sections || [], [form]);
  const context = useMemo(() => visibleValues(form?.schema, data), [form, data]);

  const scrollTop = () => topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });

  if (loadError) {
    return (
      <Box sx={formsPageSx}>
        <Alert severity="error" sx={{ borderRadius: "12px" }}>
          {loadError}
        </Alert>
      </Box>
    );
  }
  if (!form) {
    return (
      <Box sx={formsPageSx}>
        <Skeleton variant="rounded" height={72} sx={{ borderRadius: "18px", mb: 1.5 }} />
        <Skeleton variant="rounded" height={46} sx={{ borderRadius: "14px", mb: 1.5 }} />
        <Skeleton variant="rounded" height={420} sx={{ borderRadius: "18px" }} />
      </Box>
    );
  }

  const section = sections[step];
  const isLast = step === sections.length - 1;

  const setAnswer = (key, value) => {
    setData((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const checkSection = (idx) => sectionErrors(sections[idx], data, context);

  const showErrors = (found) => {
    setErrors(found);
    setTimeout(() => document.getElementById(`q-${Object.keys(found)[0]}`)?.scrollIntoView({ behavior: "smooth", block: "center" }), 80);
  };

  const goTo = (idx) => {
    setErrors({});
    setStep(idx);
    scrollTop();
  };

  const next = () => {
    const found = checkSection(step);
    if (Object.keys(found).length) showErrors(found);
    else goTo(step + 1);
  };

  const finish = () => {
    for (let i = 0; i < sections.length; i += 1) {
      const found = checkSection(i);
      if (Object.keys(found).length) {
        setStep(i);
        showErrors(found);
        return;
      }
    }
    Swal.fire({
      icon: "success",
      title: "Everything checks out",
      text: "This is a preview, so nothing was saved. Enumerators collect data in the mobile app.",
      confirmButtonColor: primaryGreen,
    });
  };

  const resetAll = () => {
    setData({});
    setErrors({});
    setStep(0);
    scrollTop();
  };

  const answeredIn = (s) =>
    (s.fields || []).filter((f) => f.type !== "note" && isRelevant(f, context) && context[f.key] !== undefined).length;

  return (
    <Box sx={formsPageSx}>
      <Box ref={topRef} sx={{ scrollMarginTop: 16 }}>
        <Box sx={{ ...panelSx, ...accentTopSx, px: { xs: 1.25, sm: 2 }, py: 1.25, mb: 1.5 }}>
          <Stack direction="row" spacing={1} alignItems="center">
            <IconButton onClick={() => navigate("/forms")} aria-label="Back to forms">
              <ArrowBackRounded />
            </IconButton>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Stack direction="row" spacing={1} alignItems="center">
                <Typography sx={{ fontFamily: fontBody, fontWeight: 800, color: textPrimary, fontSize: "1.05rem", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {form.title}
                </Typography>
                <StatusChip status={form.status} />
              </Stack>
              <Typography sx={{ color: textMuted, fontSize: "0.78rem", fontWeight: 600 }}>
                {form.code ? `${form.code} · ` : ""}v{form.version} · Section {step + 1} of {sections.length}
              </Typography>
            </Box>
            <Button startIcon={<RestartAltRounded />} onClick={resetAll} sx={{ ...ghostBtnSx, display: { xs: "none", sm: "inline-flex" } }}>
              Clear answers
            </Button>
          </Stack>
        </Box>

        <Alert severity="info" sx={{ mb: 1.5, borderRadius: "12px" }}>
          Preview — try the questions and conditions here; nothing is saved. Assigned enumerators collect data in the mobile app.
        </Alert>

        <Stack direction="row" spacing={0.75} sx={{ overflowX: "auto", pb: 0.75, mb: 1 }}>
          {sections.map((s, i) => {
            const active = i === step;
            return (
              <Box
                key={s.id}
                component="button"
                type="button"
                onClick={() => goTo(i)}
                sx={{
                  appearance: "none",
                  border: `1.5px solid ${active ? primaryGreen : "rgba(15,61,62,0.12)"}`,
                  cursor: "pointer",
                  flexShrink: 0,
                  maxWidth: 220,
                  px: 1.25,
                  py: 0.6,
                  borderRadius: "10px",
                  bgcolor: active ? primaryGreen : "var(--kd-surface)",
                  color: active ? "#fff" : textSecondary,
                  fontFamily: fontBody,
                  fontWeight: 700,
                  fontSize: "0.8rem",
                  display: "flex",
                  alignItems: "center",
                  gap: 0.6,
                  "&:hover": { bgcolor: active ? primaryGreen : warmCream },
                }}
              >
                {answeredIn(s) > 0 && !active ? <CheckCircleRounded sx={{ fontSize: "0.95rem", color: accentGold }} /> : null}
                <Box component="span" sx={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {s.title}
                </Box>
              </Box>
            );
          })}
        </Stack>

        <Box sx={{ ...panelSx, p: { xs: 1.75, sm: 2.5 } }}>
          <Typography sx={{ fontFamily: fontBody, fontWeight: 800, color: primaryGreen, fontSize: "1.1rem" }}>{section?.title}</Typography>
          {section?.description ? <Typography sx={{ color: textSecondary, fontSize: "0.86rem", mt: 0.5 }}>{section.description}</Typography> : null}
          <Box sx={{ mt: 2 }}>
            {section ? <SectionFields section={section} data={data} context={context} onFieldChange={setAnswer} errors={errors} /> : null}
          </Box>
        </Box>

        <Stack direction="row" spacing={1} sx={{ mt: 1.5 }}>
          <Button startIcon={<ChevronLeftRounded />} disabled={step === 0} onClick={() => goTo(step - 1)} sx={ghostBtnSx}>
            Back
          </Button>
          <Box sx={{ flex: 1 }} />
          {isLast ? (
            <Button variant="contained" endIcon={<FactCheckRounded />} onClick={finish} sx={primaryBtnSx}>
              Check answers
            </Button>
          ) : (
            <Button variant="contained" endIcon={<ChevronRightRounded />} onClick={next} sx={primaryBtnSx}>
              Next
            </Button>
          )}
        </Stack>
      </Box>
    </Box>
  );
}
