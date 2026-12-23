import React, { useCallback, useEffect, useState } from "react";
import { Box, CircularProgress, Dialog, IconButton, Stack, Tooltip, Typography } from "@mui/material";
import {
  ChevronLeftRounded,
  ChevronRightRounded,
  CloseRounded,
  DownloadRounded,
  OpenInNewRounded,
  ZoomInRounded,
  ZoomOutRounded,
} from "@mui/icons-material";
import { fileUrl } from "../../lib/api";
import { alertError } from "./formsUi";

function fileNameFor(photo, index, baseName) {
  const ext = photo.path.split(".").pop() || "jpg";
  const stem = String(baseName || "photo").replace(/[^a-z0-9_-]+/gi, "_").replace(/^_+|_+$/g, "") || "photo";
  return `${stem}_${index + 1}.${ext}`;
}

export async function downloadPhoto(photo, index = 0, baseName = "photo") {
  const response = await fetch(fileUrl(photo.path));
  if (!response.ok) throw new Error(`Download failed (${response.status})`);
  const url = URL.createObjectURL(await response.blob());
  const link = document.createElement("a");
  link.href = url;
  link.download = fileNameFor(photo, index, baseName);
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function formatTaken(value) {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

const toolSx = { color: "#fff", bgcolor: "rgba(255,255,255,0.1)", "&:hover": { bgcolor: "rgba(255,255,255,0.22)" } };

/** Full-screen photo viewer with zoom, previous/next (buttons, arrow keys) and download. */
export default function PhotoViewer({ photos, index, onIndexChange, onClose, title }) {
  const open = index != null && photos?.[index] != null;
  const photo = open ? photos[index] : null;
  const [zoom, setZoom] = useState(1);
  const [loaded, setLoaded] = useState(false);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    setZoom(1);
    setLoaded(false);
  }, [index]);

  const go = useCallback(
    (step) => {
      if (!open || photos.length < 2) return;
      onIndexChange((index + step + photos.length) % photos.length);
    },
    [open, photos, index, onIndexChange]
  );

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, go]);

  const download = async () => {
    setDownloading(true);
    try {
      await downloadPhoto(photo, index, title);
    } catch (e) {
      alertError("Download failed", e.message);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} fullScreen slotProps={{ paper: { sx: { bgcolor: "rgba(8,20,20,0.97)" } } }}>
      {photo ? (
        <Box sx={{ display: "flex", flexDirection: "column", height: "100%" }}>
          <Stack direction="row" alignItems="center" spacing={1} sx={{ px: { xs: 1, sm: 2 }, py: 1, color: "#fff" }}>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography sx={{ fontWeight: 800, fontSize: "0.95rem", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {title || "Photo"}
              </Typography>
              <Typography sx={{ fontSize: "0.75rem", opacity: 0.7 }}>
                {photos.length > 1 ? `${index + 1} of ${photos.length}` : "1 photo"}
                {formatTaken(photo.captured_at) ? ` · taken ${formatTaken(photo.captured_at)}` : ""}
                {photo.size ? ` · ${(photo.size / 1024 / 1024).toFixed(1)} MB` : ""}
              </Typography>
            </Box>
            <Tooltip title="Zoom out">
              <span>
                <IconButton onClick={() => setZoom((z) => Math.max(1, z - 0.5))} disabled={zoom <= 1} sx={toolSx}>
                  <ZoomOutRounded />
                </IconButton>
              </span>
            </Tooltip>
            <Tooltip title="Zoom in">
              <span>
                <IconButton onClick={() => setZoom((z) => Math.min(4, z + 0.5))} disabled={zoom >= 4} sx={toolSx}>
                  <ZoomInRounded />
                </IconButton>
              </span>
            </Tooltip>
            <Tooltip title="Open original in a new tab">
              <IconButton component="a" href={fileUrl(photo.path)} target="_blank" rel="noreferrer" sx={{ ...toolSx, display: { xs: "none", sm: "inline-flex" } }}>
                <OpenInNewRounded />
              </IconButton>
            </Tooltip>
            <Tooltip title="Download">
              <span>
                <IconButton onClick={download} disabled={downloading} sx={{ ...toolSx, bgcolor: "rgba(224,161,6,0.85)", "&:hover": { bgcolor: "#E0A106" } }}>
                  {downloading ? <CircularProgress size={20} sx={{ color: "#fff" }} /> : <DownloadRounded />}
                </IconButton>
              </span>
            </Tooltip>
            <Tooltip title="Close">
              <IconButton onClick={onClose} sx={toolSx}>
                <CloseRounded />
              </IconButton>
            </Tooltip>
          </Stack>

          <Box sx={{ flex: 1, minHeight: 0, position: "relative", overflow: zoom > 1 ? "auto" : "hidden" }}>
            {!loaded ? (
              <CircularProgress sx={{ position: "absolute", top: "50%", left: "50%", mt: -2.5, ml: -2.5, color: "#E0A106" }} />
            ) : null}
            <Box
              sx={{
                minWidth: "100%",
                minHeight: "100%",
                width: zoom > 1 ? `${zoom * 100}%` : "100%",
                height: zoom > 1 ? `${zoom * 100}%` : "100%",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                p: { xs: 1, sm: 3 },
                boxSizing: "border-box",
              }}
            >
              <Box
                component="img"
                key={photo.path}
                src={fileUrl(photo.path)}
                alt={`Photo ${index + 1}`}
                onLoad={() => setLoaded(true)}
                onDoubleClick={() => setZoom((z) => (z > 1 ? 1 : 2))}
                sx={{
                  maxWidth: "100%",
                  maxHeight: "100%",
                  objectFit: "contain",
                  borderRadius: "8px",
                  boxShadow: "0 20px 60px rgba(0,0,0,0.5)",
                  opacity: loaded ? 1 : 0,
                  transition: "opacity 0.2s ease",
                  cursor: zoom > 1 ? "zoom-out" : "zoom-in",
                  userSelect: "none",
                }}
              />
            </Box>
            {photos.length > 1 ? (
              <>
                <IconButton onClick={() => go(-1)} aria-label="Previous photo" sx={{ ...toolSx, position: "absolute", left: { xs: 6, sm: 16 }, top: "50%", transform: "translateY(-50%)" }}>
                  <ChevronLeftRounded fontSize="large" />
                </IconButton>
                <IconButton onClick={() => go(1)} aria-label="Next photo" sx={{ ...toolSx, position: "absolute", right: { xs: 6, sm: 16 }, top: "50%", transform: "translateY(-50%)" }}>
                  <ChevronRightRounded fontSize="large" />
                </IconButton>
              </>
            ) : null}
          </Box>

          {photos.length > 1 ? (
            <Stack direction="row" spacing={1} justifyContent="center" sx={{ p: 1.25, overflowX: "auto" }}>
              {photos.map((p, i) => (
                <Box
                  key={p.path}
                  component="img"
                  src={fileUrl(p.path)}
                  alt={`Thumbnail ${i + 1}`}
                  onClick={() => onIndexChange(i)}
                  sx={{
                    width: 56,
                    height: 56,
                    flexShrink: 0,
                    objectFit: "cover",
                    borderRadius: "8px",
                    cursor: "pointer",
                    border: i === index ? "2px solid #E0A106" : "2px solid transparent",
                    opacity: i === index ? 1 : 0.6,
                    "&:hover": { opacity: 1 },
                  }}
                />
              ))}
            </Stack>
          ) : null}
        </Box>
      ) : null}
    </Dialog>
  );
}
