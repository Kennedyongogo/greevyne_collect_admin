import { getPortalToken } from "../auth/portalAuth";

function buildUrl(path, query) {
  const params = new URLSearchParams();
  Object.entries(query || {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") params.set(key, value);
  });
  const qs = params.toString();
  return `/api${path}${qs ? `?${qs}` : ""}`;
}

/**
 * Calls the Collect API with the admin session token; throws an Error carrying the API message.
 * Validation failures also expose `error.status` and `error.errors` ([{ field, message }]).
 */
export async function apiRequest(path, { method = "GET", body, query } = {}) {
  const response = await fetch(buildUrl(path, query), {
    method,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${getPortalToken() || ""}`,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok || payload.success === false) {
    const error = new Error(payload.message || `Request failed (${response.status})`);
    error.status = response.status;
    error.errors = Array.isArray(payload.errors) ? payload.errors : [];
    throw error;
  }
  return payload;
}

/** Public URL of a stored upload (photo answers keep only the relative `path`). */
export function fileUrl(path) {
  return `/api/files/${path}`;
}

/** Uploads one image file; resolves to { path, mime, size } for use as a photo answer. */
export async function uploadPhoto(file) {
  const response = await fetch(buildUrl("/uploads/photos"), {
    method: "POST",
    headers: {
      "Content-Type": file.type || "application/octet-stream",
      Authorization: `Bearer ${getPortalToken() || ""}`,
    },
    body: file,
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok || payload.success === false) throw new Error(payload.message || `Upload failed (${response.status})`);
  return payload.data;
}

/** Downloads an authenticated file response, using the server's filename when it sends one. */
export async function downloadFile(path, { query, fallbackName = "download" } = {}) {
  const response = await fetch(buildUrl(path, query), {
    headers: { Authorization: `Bearer ${getPortalToken() || ""}` },
  });
  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    throw new Error(payload.message || `Download failed (${response.status})`);
  }
  const disposition = response.headers.get("Content-Disposition") || "";
  const filename = disposition.match(/filename="?([^";]+)"?/i)?.[1] || fallbackName;
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
