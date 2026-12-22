import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  Avatar,
  Box,
  Button,
  Chip,
  IconButton,
  InputAdornment,
  Skeleton,
  Snackbar,
  Stack,
  TextField,
  Typography,
  keyframes,
} from "@mui/material";
import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import MailOutlineRoundedIcon from "@mui/icons-material/MailOutlineRounded";
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import InboxRoundedIcon from "@mui/icons-material/InboxRounded";
import SendRoundedIcon from "@mui/icons-material/SendRounded";
import SupportAgentRoundedIcon from "@mui/icons-material/SupportAgentRounded";
import ForumRoundedIcon from "@mui/icons-material/ForumRounded";
import { getPortalToken } from "../auth/portalAuth";

const BRAND = {
  navy: "#0B1F3A",
  navyDeep: "#071426",
  navyMid: "#16355F",
  gold: "#F15A22",
  goldSoft: "rgba(241, 90, 34, 0.12)",
  cream: "#F4F7FB",
  canvas: "#EEF3F9",
  muted: "rgba(11, 31, 58, 0.62)",
  soft: "rgba(11, 31, 58, 0.44)",
  border: "rgba(11, 31, 58, 0.08)",
  white: "#fff",
};

const dotPulse = keyframes`
  0%, 80%, 100% { transform: scale(0.65); opacity: 0.35; }
  40% { transform: scale(1); opacity: 1; }
`;

function ProgressiveDots({ size = 7, color = BRAND.navyMid, label = "Loading" }) {
  return (
    <Stack
      direction="row"
      spacing={0.55}
      alignItems="center"
      justifyContent="center"
      aria-label={label}
      role="status"
    >
      {[0, 1, 2].map((i) => (
        <Box
          key={i}
          sx={{
            width: size,
            height: size,
            borderRadius: "50%",
            bgcolor: color,
            animation: `${dotPulse} 1s ease-in-out infinite`,
            animationDelay: `${i * 0.16}s`,
          }}
        />
      ))}
    </Stack>
  );
}

const MAILBOX_POLL_MS = 10_000;
const CACHE_KEY = "lodit_admin_mailbox_inbox";

function listFingerprint(messages = []) {
  return messages
    .map((item) => `${item.uid}:${item.seen ? 1 : 0}:${item.answered ? 1 : 0}:${item.date || ""}`)
    .join("|");
}

function threadFingerprint(thread) {
  if (!thread?.messages?.length) return "";
  return thread.messages
    .map((item) => `${item.folder}:${item.uid}:${item.date || ""}`)
    .join("|");
}

function initialsOf(name = "") {
  const parts = String(name || "?")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (!parts.length) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function avatarTone(seed = "") {
  const tones = [
    { bg: "rgba(241,90,34,0.14)", color: "#c2410c" },
    { bg: "rgba(22,53,95,0.12)", color: "#16355F" },
    { bg: "rgba(22,163,74,0.14)", color: "#15803d" },
    { bg: "rgba(37,99,235,0.12)", color: "#1d4ed8" },
  ];
  let hash = 0;
  const text = String(seed);
  for (let i = 0; i < text.length; i += 1) hash = (hash + text.charCodeAt(i) * (i + 1)) % tones.length;
  return tones[hash];
}

async function mailboxFetch(path, { method = "GET", body } = {}) {
  const token = getPortalToken();
  const res = await fetch(`/api/admin/mailbox${path}`, {
    method,
    headers: {
      Accept: "application/json",
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.success === false) {
    throw new Error(json.message || "Mailbox request failed");
  }
  return json.data;
}

function formatWhen(value, { withDate = false } = {}) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const now = new Date();
  const sameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();
  if (sameDay && !withDate) {
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }
  if (sameDay) {
    return `Today · ${date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`;
  }
  return date.toLocaleString([], {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function dayKey(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toDateString();
}

function dayLabel(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (date.toDateString() === today.toDateString()) return "Today";
  if (date.toDateString() === yesterday.toDateString()) return "Yesterday";
  return date.toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" });
}

function readInboxCache() {
  try {
    const raw = sessionStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.messages)) return null;
    return parsed;
  } catch {
    return null;
  }
}

function writeInboxCache(data) {
  try {
    sessionStorage.setItem(
      CACHE_KEY,
      JSON.stringify({
        mailbox: data.mailbox || "",
        total: data.total || 0,
        messages: Array.isArray(data.messages) ? data.messages : [],
        at: Date.now(),
      })
    );
  } catch {
    /* ignore */
  }
}

function PersonAvatar({ name, size = 42, support = false }) {
  const tone = support
    ? { bg: BRAND.navy, color: "#fff" }
    : avatarTone(name);
  return (
    <Avatar
      sx={{
        width: size,
        height: size,
        fontSize: size * 0.34,
        fontWeight: 800,
        bgcolor: tone.bg,
        color: tone.color,
        flexShrink: 0,
        border: support ? `2px solid ${BRAND.gold}` : "none",
      }}
    >
      {support ? <SupportAgentRoundedIcon sx={{ fontSize: size * 0.48 }} /> : initialsOf(name)}
    </Avatar>
  );
}

function ConversationRow({ item, selected, onClick }) {
  return (
    <Box
      component="button"
      type="button"
      onClick={onClick}
      sx={{
        all: "unset",
        boxSizing: "border-box",
        display: "block",
        width: "100%",
        cursor: "pointer",
        px: 1.75,
        py: 1.35,
        borderBottom: `1px solid ${BRAND.border}`,
        bgcolor: selected ? "rgba(241,90,34,0.08)" : item.seen ? "transparent" : "rgba(22,53,95,0.035)",
        borderLeft: selected ? `3px solid ${BRAND.gold}` : "3px solid transparent",
        transition: "background-color 0.15s ease",
        "&:hover": {
          bgcolor: selected ? "rgba(241,90,34,0.11)" : "rgba(11,31,58,0.035)",
        },
      }}
    >
      <Stack direction="row" spacing={1.25} alignItems="flex-start">
        <Box sx={{ position: "relative" }}>
          <PersonAvatar name={item.fromDisplay} size={44} />
          {!item.seen ? (
            <Box
              sx={{
                position: "absolute",
                right: -1,
                top: -1,
                width: 10,
                height: 10,
                borderRadius: "50%",
                bgcolor: BRAND.gold,
                border: `2px solid ${BRAND.white}`,
              }}
            />
          ) : null}
        </Box>
        <Box sx={{ minWidth: 0, flex: 1 }}>
          <Stack direction="row" justifyContent="space-between" spacing={1} alignItems="center">
            <Typography
              noWrap
              sx={{
                fontWeight: item.seen ? 700 : 850,
                fontSize: "0.9rem",
                color: BRAND.navy,
                letterSpacing: "-0.01em",
              }}
            >
              {item.fromDisplay}
            </Typography>
            <Typography sx={{ fontSize: "0.7rem", color: BRAND.soft, flexShrink: 0, fontWeight: 650 }}>
              {formatWhen(item.date)}
            </Typography>
          </Stack>
          <Typography
            noWrap
            sx={{
              mt: 0.2,
              fontSize: "0.8rem",
              fontWeight: item.seen ? 600 : 750,
              color: BRAND.navyMid,
            }}
          >
            {item.subject || "(No subject)"}
          </Typography>
          <Stack direction="row" spacing={0.75} alignItems="center" sx={{ mt: 0.55 }}>
            {item.answered ? (
              <Chip
                size="small"
                label="Replied"
                sx={{
                  height: 18,
                  fontSize: "0.62rem",
                  fontWeight: 800,
                  bgcolor: "rgba(22,163,74,0.12)",
                  color: "#15803d",
                }}
              />
            ) : !item.seen ? (
              <Chip
                size="small"
                label="New"
                sx={{
                  height: 18,
                  fontSize: "0.62rem",
                  fontWeight: 800,
                  bgcolor: BRAND.goldSoft,
                  color: BRAND.gold,
                }}
              />
            ) : (
              <Typography sx={{ fontSize: "0.68rem", color: BRAND.soft }}>Open thread</Typography>
            )}
          </Stack>
        </Box>
      </Stack>
    </Box>
  );
}

function DayDivider({ label }) {
  return (
    <Stack direction="row" alignItems="center" spacing={1.25} sx={{ my: 2 }}>
      <Box sx={{ flex: 1, height: 1, bgcolor: "rgba(11,31,58,0.08)" }} />
      <Chip
        size="small"
        label={label}
        sx={{
          height: 22,
          fontSize: "0.68rem",
          fontWeight: 750,
          bgcolor: "rgba(255,255,255,0.82)",
          color: BRAND.soft,
          border: `1px solid ${BRAND.border}`,
        }}
      />
      <Box sx={{ flex: 1, height: 1, bgcolor: "rgba(11,31,58,0.08)" }} />
    </Stack>
  );
}

function MessageBubble({ message }) {
  const outbound = message.direction === "sent";
  // Prefer plain text for our sent replies — stored HTML often has dark inline
  // colors that vanish on a navy bubble. Also drop the quoted original.
  const rawText = String(message.text || "").trim();
  const bodyText = outbound
    ? rawText.split(/\n---\n/)[0].trim() || rawText
    : rawText;
  const useHtml = Boolean(message.html) && !(outbound && bodyText);

  return (
    <Stack
      direction="row"
      spacing={1}
      justifyContent={outbound ? "flex-end" : "flex-start"}
      alignItems="flex-end"
      sx={{ mb: 1.35, px: { xs: 0.25, sm: 0.5 } }}
    >
      {!outbound ? <PersonAvatar name={message.fromDisplay} size={32} /> : null}
      <Box
        sx={{
          maxWidth: { xs: "86%", sm: "74%", md: "68%" },
          px: 1.65,
          py: 1.25,
          borderRadius: outbound ? "18px 18px 6px 18px" : "18px 18px 18px 6px",
          bgcolor: outbound ? "#FFF4EE" : BRAND.white,
          color: BRAND.navy,
          border: outbound ? `1px solid rgba(241,90,34,0.28)` : `1px solid ${BRAND.border}`,
          borderRight: outbound ? `3px solid ${BRAND.gold}` : undefined,
          boxShadow: outbound
            ? "0 12px 28px rgba(241,90,34,0.12)"
            : "0 8px 22px rgba(7,20,38,0.06)",
        }}
      >
        <Stack direction="row" spacing={0.75} alignItems="center" sx={{ mb: 0.55 }}>
          <Typography sx={{ fontSize: "0.7rem", fontWeight: 800, color: outbound ? BRAND.gold : BRAND.navyMid }}>
            {outbound ? "You · LODIT Support" : message.fromDisplay || "Customer"}
            {message.pending ? " · Sending…" : ""}
          </Typography>
          <Typography sx={{ fontSize: "0.65rem", color: BRAND.soft, ml: "auto !important" }}>
            {message.pending ? "Just now" : formatWhen(message.date)}
          </Typography>
        </Stack>
        {useHtml ? (
          <Box
            sx={{
              fontSize: "0.9rem",
              lineHeight: 1.55,
              wordBreak: "break-word",
              color: `${BRAND.navy} !important`,
              "&, & *": { color: `${BRAND.navy} !important` },
              "& a, & a *": { color: `${BRAND.gold} !important`, fontWeight: 700 },
              "& img": { maxWidth: "100%", height: "auto", borderRadius: 1 },
              "& p": { margin: "0 0 0.5em" },
              "& p:last-child": { marginBottom: 0 },
            }}
            dangerouslySetInnerHTML={{ __html: message.html }}
          />
        ) : (
          <Typography
            component="pre"
            sx={{
              m: 0,
              whiteSpace: "pre-wrap",
              wordBreak: "break-word",
              fontFamily: "Segoe UI, Roboto, Helvetica, Arial, sans-serif",
              fontSize: "0.92rem",
              lineHeight: 1.55,
              fontWeight: 550,
              color: BRAND.navy,
            }}
          >
            {bodyText || "(Empty message)"}
          </Typography>
        )}
      </Box>
      {outbound ? <PersonAvatar name="Support" size={32} support /> : null}
    </Stack>
  );
}

function ListSkeleton() {
  return (
    <Stack spacing={0}>
      {Array.from({ length: 7 }).map((_, i) => (
        <Stack key={i} direction="row" spacing={1.25} sx={{ px: 1.75, py: 1.35 }}>
          <Skeleton variant="circular" width={44} height={44} />
          <Box sx={{ flex: 1 }}>
            <Skeleton width="55%" height={18} />
            <Skeleton width="80%" height={16} sx={{ mt: 0.6 }} />
          </Box>
        </Stack>
      ))}
    </Stack>
  );
}

export default function Mailbox() {
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [error, setError] = useState("");
  const [mailbox, setMailbox] = useState("");
  const [total, setTotal] = useState(0);
  const [messages, setMessages] = useState([]);
  const [selectedUid, setSelectedUid] = useState(null);
  const [thread, setThread] = useState(null);
  const [query, setQuery] = useState("");
  const [replyBody, setReplyBody] = useState("");
  const [replySending, setReplySending] = useState(false);
  const [toast, setToast] = useState({ open: false, message: "", severity: "success" });
  const [pageVisible, setPageVisible] = useState(
    () => typeof document === "undefined" || document.visibilityState === "visible"
  );

  const pollInFlight = useRef(false);
  const messagesRef = useRef([]);
  const totalRef = useRef(0);
  const selectedUidRef = useRef(null);
  const threadRef = useRef(null);
  const threadCacheRef = useRef(new Map());
  const threadEndRef = useRef(null);
  const composerRef = useRef(null);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);
  useEffect(() => {
    totalRef.current = total;
  }, [total]);
  useEffect(() => {
    selectedUidRef.current = selectedUid;
  }, [selectedUid]);
  useEffect(() => {
    threadRef.current = thread;
  }, [thread]);

  useEffect(() => {
    if (!thread?.messages?.length) return;
    threadEndRef.current?.scrollIntoView?.({ behavior: "smooth", block: "end" });
  }, [thread]);

  const applyListData = useCallback((data) => {
    setMailbox(data.mailbox || "");
    setTotal(data.total || 0);
    setMessages(Array.isArray(data.messages) ? data.messages : []);
  }, []);

  const loadList = useCallback(async ({ force = false, silent = false } = {}) => {
    const cached = readInboxCache();
    const hasLocal = Boolean(cached?.messages?.length);
    if (!silent) {
      if (hasLocal) {
        applyListData(cached);
        setLoading(false);
      } else {
        setLoading(true);
      }
      setError("");
    }
    try {
      const refreshQs = force ? "&refresh=1" : "";
      const data = await mailboxFetch(`/messages?limit=40&folder=inbox${refreshQs}`);
      const nextMessages = Array.isArray(data.messages) ? data.messages : [];
      const changed =
        listFingerprint(messagesRef.current) !== listFingerprint(nextMessages) ||
        Number(data.total || 0) !== Number(totalRef.current);
      if (!silent || changed) applyListData(data);
      writeInboxCache(data);
      return data;
    } catch (err) {
      if (!silent) {
        if (!hasLocal) setMessages([]);
        setError(err.message || "Could not load mailbox");
      }
      return null;
    } finally {
      if (!silent) setLoading(false);
    }
  }, [applyListData]);

  const openThread = useCallback(async (uid, { silent = false } = {}) => {
    setSelectedUid(uid);

    const cachedThread = threadCacheRef.current.get(uid);
    const preview = messagesRef.current.find((item) => Number(item.uid) === Number(uid));

    if (!silent) {
      setError("");
      setReplyBody("");
      // Instant shell from list/cache so the pane never feels empty.
      if (cachedThread) {
        setThread(cachedThread);
        setDetailLoading(false);
      } else if (preview) {
        setThread({
          rootUid: uid,
          subject: preview.subject || "(No subject)",
          participant: preview.fromDisplay || "Customer",
          participantEmail: preview.from?.address || "",
          messages: [],
        });
        setDetailLoading(true);
      } else {
        setDetailLoading(true);
      }
    }

    try {
      const data = await mailboxFetch(`/messages/${uid}/thread`);
      threadCacheRef.current.set(uid, data);
      const changed = threadFingerprint(threadRef.current) !== threadFingerprint(data);
      if (!silent || changed) setThread(data);
      setMessages((prev) =>
        prev.map((item) => (item.uid === uid ? { ...item, seen: true } : item))
      );
      return data;
    } catch (err) {
      if (!silent && !cachedThread) {
        setThread(null);
        setError(err.message || "Could not open conversation");
      }
      return null;
    } finally {
      if (!silent) setDetailLoading(false);
    }
  }, []);

  const closeThread = useCallback(() => {
    setSelectedUid(null);
    setThread(null);
    setReplyBody("");
  }, []);

  const sendReply = useCallback(async () => {
    const text = replyBody.trim();
    if (!selectedUid || !text || replySending) return;

    const tempUid = `temp-${Date.now()}`;
    const optimistic = {
      uid: tempUid,
      folder: "sent",
      direction: "sent",
      subject: thread?.subject || "",
      from: { name: "LODIT Logistics", address: "support@loditlogistics.com" },
      fromDisplay: "LODIT Support",
      to: thread?.participantEmail || "",
      date: new Date().toISOString(),
      seen: true,
      text,
      html: "",
      pending: true,
      canReply: false,
    };

    // Instant UX: paint the bubble and free the composer before SMTP finishes.
    setReplyBody("");
    setError("");
    setReplySending(true);
    setThread((prev) =>
      prev
        ? { ...prev, messages: [...(prev.messages || []), optimistic] }
        : prev
    );
    setMessages((prev) =>
      prev.map((item) =>
        item.uid === selectedUid ? { ...item, answered: true, seen: true } : item
      )
    );
    window.setTimeout(() => composerRef.current?.focus?.(), 0);

    try {
      const data = await mailboxFetch(`/messages/${selectedUid}/reply`, {
        method: "POST",
        body: { body: text },
      });
      const confirmed = data?.message
        ? { ...data.message, pending: false }
        : { ...optimistic, pending: false, uid: data?.messageId || tempUid };
      setThread((prev) => {
        if (!prev) return prev;
        const next = {
          ...prev,
          messages: (prev.messages || []).map((item) =>
            String(item.uid) === tempUid ? confirmed : item
          ),
        };
        threadCacheRef.current.set(selectedUid, next);
        return next;
      });
      setToast({
        open: true,
        message: "Reply sent",
        severity: "success",
      });
      void loadList({ force: true, silent: true });
    } catch (err) {
      setThread((prev) =>
        prev
          ? {
              ...prev,
              messages: (prev.messages || []).filter((item) => String(item.uid) !== tempUid),
            }
          : prev
      );
      setReplyBody(text);
      setToast({
        open: true,
        message: err.message || "Could not send reply",
        severity: "error",
      });
    } finally {
      setReplySending(false);
      composerRef.current?.focus?.();
    }
  }, [selectedUid, replyBody, replySending, thread, loadList]);

  useEffect(() => {
    void loadList();
  }, [loadList]);

  useEffect(() => {
    const onVisibility = () => setPageVisible(document.visibilityState === "visible");
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  useEffect(() => {
    if (!pageVisible) return undefined;

    const tick = async () => {
      if (pollInFlight.current || document.visibilityState !== "visible") return;
      pollInFlight.current = true;
      try {
        await loadList({ force: true, silent: true });
        const openUid = selectedUidRef.current;
        if (openUid) await openThread(openUid, { silent: true });
      } finally {
        pollInFlight.current = false;
      }
    };

    const intervalId = window.setInterval(() => {
      void tick();
    }, MAILBOX_POLL_MS);
    const kickoffId = window.setTimeout(() => {
      void tick();
    }, 1500);

    return () => {
      window.clearInterval(intervalId);
      window.clearTimeout(kickoffId);
    };
  }, [pageVisible, loadList, openThread]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return messages;
    return messages.filter((item) => {
      const hay = `${item.subject || ""} ${item.fromDisplay || ""} ${item.from?.address || ""}`.toLowerCase();
      return hay.includes(q);
    });
  }, [messages, query]);

  const unreadCount = useMemo(
    () => messages.filter((item) => !item.seen).length,
    [messages]
  );

  const timeline = useMemo(() => {
    const items = thread?.messages || [];
    const rows = [];
    let lastDay = "";
    for (const message of items) {
      const key = dayKey(message.date);
      if (key && key !== lastDay) {
        rows.push({ type: "day", id: `day-${key}`, label: dayLabel(message.date) });
        lastDay = key;
      }
      rows.push({ type: "message", id: `${message.folder}-${message.uid}`, message });
    }
    return rows;
  }, [thread]);

  return (
    <Box
      sx={{
        height: "100%",
        minHeight: 0,
        display: "flex",
        flexDirection: "column",
        bgcolor: BRAND.cream,
      }}
    >
      <Box
        sx={{
          flex: 1,
          minHeight: 0,
          display: "grid",
          gridTemplateColumns: {
            xs: "1fr",
            md: "minmax(300px, 360px) minmax(0, 1fr)",
            lg: "minmax(320px, 400px) minmax(0, 1fr)",
          },
          bgcolor: BRAND.white,
          borderTop: `1px solid ${BRAND.border}`,
        }}
      >
        {/* Conversation list */}
        <Box
          sx={{
            minHeight: 0,
            display: { xs: selectedUid ? "none" : "flex", md: "flex" },
            flexDirection: "column",
            borderRight: { md: `1px solid ${BRAND.border}` },
            bgcolor: BRAND.white,
          }}
        >
          <Box
            sx={{
              px: 2,
              pt: 2,
              pb: 1.5,
              borderBottom: `1px solid ${BRAND.border}`,
              background: `linear-gradient(180deg, #fff 0%, ${BRAND.cream} 100%)`,
            }}
          >
            <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 0.35 }}>
              <ForumRoundedIcon sx={{ color: BRAND.gold, fontSize: 22 }} />
              <Typography sx={{ fontWeight: 850, color: BRAND.navy, fontSize: "1.12rem", letterSpacing: "-0.02em" }}>
                Conversations
              </Typography>
            </Stack>
            <Typography sx={{ color: BRAND.soft, fontSize: "0.76rem", mb: 1.25 }}>
              {mailbox || "support mailbox"} · {total} thread{total === 1 ? "" : "s"}
              {unreadCount ? ` · ${unreadCount} unread` : ""}
              {" · "}
              Live
            </Typography>
            <TextField
              size="small"
              fullWidth
              placeholder="Search people or subjects"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchRoundedIcon sx={{ fontSize: 18, color: BRAND.soft }} />
                  </InputAdornment>
                ),
              }}
              sx={{
                "& .MuiOutlinedInput-root": {
                  borderRadius: 3,
                  bgcolor: BRAND.white,
                  fontSize: "0.86rem",
                },
              }}
            />
          </Box>

          {error && !selectedUid ? (
            <Alert severity="error" sx={{ m: 1.5, borderRadius: 2 }} onClose={() => setError("")}>
              {error}
            </Alert>
          ) : null}

          <Box sx={{ flex: 1, minHeight: 0, overflow: "auto" }}>
            {loading && messages.length === 0 ? (
              <ListSkeleton />
            ) : filtered.length === 0 ? (
              <Stack alignItems="center" justifyContent="center" sx={{ py: 8, px: 3, color: BRAND.soft }}>
                <InboxRoundedIcon sx={{ fontSize: 40, mb: 1, opacity: 0.65 }} />
                <Typography sx={{ fontWeight: 800, color: BRAND.navy }}>No conversations yet</Typography>
                <Typography sx={{ fontSize: "0.82rem", textAlign: "center", mt: 0.5, lineHeight: 1.45 }}>
                  When someone emails support@, their thread shows up here.
                </Typography>
              </Stack>
            ) : (
              filtered.map((item) => (
                <ConversationRow
                  key={item.uid}
                  item={item}
                  selected={item.uid === selectedUid}
                  onClick={() => void openThread(item.uid)}
                />
              ))
            )}
          </Box>
        </Box>

        {/* Thread pane */}
        <Box
          sx={{
            minHeight: 0,
            display: { xs: selectedUid ? "flex" : "none", md: "flex" },
            flexDirection: "column",
            bgcolor: BRAND.canvas,
            backgroundImage: `
              radial-gradient(ellipse 70% 45% at 0% 0%, rgba(241,90,34,0.06) 0%, transparent 55%),
              radial-gradient(ellipse 55% 40% at 100% 100%, rgba(22,53,95,0.07) 0%, transparent 50%)
            `,
          }}
        >
          {!selectedUid ? (
            <Stack alignItems="center" justifyContent="center" sx={{ flex: 1, px: 3, py: 8 }}>
              <Box
                sx={{
                  width: 72,
                  height: 72,
                  borderRadius: 4,
                  display: "grid",
                  placeItems: "center",
                  bgcolor: BRAND.white,
                  border: `1px solid ${BRAND.border}`,
                  boxShadow: "0 16px 36px rgba(7,20,38,0.08)",
                  mb: 1.75,
                  color: BRAND.gold,
                }}
              >
                <MailOutlineRoundedIcon sx={{ fontSize: 34 }} />
              </Box>
              <Typography sx={{ fontWeight: 850, color: BRAND.navy, fontSize: "1.15rem" }}>
                Pick a conversation
              </Typography>
              <Typography sx={{ mt: 0.6, color: BRAND.soft, fontSize: "0.88rem", textAlign: "center", maxWidth: 320 }}>
                Read the full email thread and reply as support@loditlogistics.com.
              </Typography>
            </Stack>
          ) : (
            <>
              <Box
                sx={{
                  px: { xs: 1.25, sm: 2 },
                  py: 1.25,
                  borderBottom: `1px solid ${BRAND.border}`,
                  bgcolor: "rgba(255,255,255,0.92)",
                  backdropFilter: "blur(10px)",
                  display: "flex",
                  alignItems: "center",
                  gap: 1,
                  minHeight: 72,
                }}
              >
                <IconButton
                  onClick={closeThread}
                  sx={{
                    display: { xs: "inline-flex", md: "none" },
                    color: BRAND.navy,
                  }}
                  aria-label="Back to conversations"
                >
                  <ArrowBackRoundedIcon />
                </IconButton>
                <PersonAvatar name={thread?.participant || "Customer"} size={44} />
                <Box sx={{ minWidth: 0, flex: 1 }}>
                  <Typography
                    noWrap
                    sx={{
                      fontWeight: 850,
                      color: BRAND.navy,
                      fontSize: { xs: "0.98rem", sm: "1.05rem" },
                      letterSpacing: "-0.02em",
                    }}
                  >
                    {thread?.subject || "(No subject)"}
                  </Typography>
                  <Typography noWrap sx={{ fontSize: "0.76rem", color: BRAND.muted, mt: 0.15 }}>
                    {thread?.participant || "Customer"}
                    {thread?.participantEmail ? ` · ${thread.participantEmail}` : ""}
                  </Typography>
                </Box>
                {detailLoading ? <ProgressiveDots size={6} color={BRAND.navyMid} label="Loading conversation" /> : null}
              </Box>

              {error ? (
                <Alert severity="error" sx={{ mx: 2, mt: 1.5, borderRadius: 2 }} onClose={() => setError("")}>
                  {error}
                </Alert>
              ) : null}

              <Box
                sx={{
                  flex: 1,
                  minHeight: 0,
                  overflow: "auto",
                  px: { xs: 1.25, sm: 2.25 },
                  py: 1.75,
                }}
              >
                {detailLoading && !(thread?.messages?.length) ? (
                  <Stack alignItems="center" justifyContent="center" spacing={1.25} sx={{ pt: 8 }}>
                    <ProgressiveDots size={8} color={BRAND.navyMid} label="Loading messages" />
                    <Typography sx={{ fontSize: "0.78rem", color: BRAND.soft, fontWeight: 650 }}>
                      Opening conversation…
                    </Typography>
                  </Stack>
                ) : (
                  timeline.map((row) =>
                    row.type === "day" ? (
                      <DayDivider key={row.id} label={row.label} />
                    ) : (
                      <MessageBubble key={row.id} message={row.message} />
                    )
                  )
                )}
                <div ref={threadEndRef} />
              </Box>

              <Box
                sx={{
                  borderTop: `1px solid ${BRAND.border}`,
                  bgcolor: "rgba(255,255,255,0.96)",
                  px: { xs: 1.25, sm: 2 },
                  py: 1.35,
                  pb: { xs: "max(12px, env(safe-area-inset-bottom))", sm: 1.5 },
                }}
              >
                <Typography sx={{ fontSize: "0.7rem", fontWeight: 750, color: BRAND.soft, mb: 0.85 }}>
                  Replying as support@loditlogistics.com
                  {thread?.participantEmail ? ` → ${thread.participantEmail}` : ""}
                </Typography>
                <Stack direction="row" spacing={1} alignItems="flex-end">
                  <TextField
                    inputRef={composerRef}
                    fullWidth
                    multiline
                    minRows={1}
                    maxRows={6}
                    placeholder="Write a reply…"
                    value={replyBody}
                    onChange={(e) => setReplyBody(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        void sendReply();
                      }
                    }}
                    sx={{
                      "& .MuiOutlinedInput-root": {
                        borderRadius: 3.5,
                        bgcolor: BRAND.cream,
                        fontSize: "0.92rem",
                        py: 0.35,
                      },
                    }}
                  />
                  <Button
                    variant="contained"
                    disabled={replySending || !replyBody.trim()}
                    onClick={() => void sendReply()}
                    sx={{
                      minWidth: 48,
                      width: 48,
                      height: 48,
                      borderRadius: "16px",
                      bgcolor: BRAND.navy,
                      boxShadow: "0 12px 24px rgba(11,31,58,0.24)",
                      "&:hover": { bgcolor: BRAND.navyDeep },
                      "&.Mui-disabled": { bgcolor: "rgba(11,31,58,0.28)", color: "#fff" },
                    }}
                    aria-label="Send reply"
                  >
                    {replySending ? (
                      <ProgressiveDots size={5} color="#fff" label="Sending" />
                    ) : (
                      <SendRoundedIcon sx={{ fontSize: 20 }} />
                    )}
                  </Button>
                </Stack>
                <Typography sx={{ mt: 0.7, fontSize: "0.66rem", color: BRAND.soft }}>
                  Enter to send · Shift+Enter for a new line
                </Typography>
              </Box>
            </>
          )}
        </Box>
      </Box>

      <Snackbar
        open={toast.open}
        autoHideDuration={2800}
        onClose={() => setToast((prev) => ({ ...prev, open: false }))}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        <Alert
          elevation={0}
          severity={toast.severity}
          onClose={() => setToast((prev) => ({ ...prev, open: false }))}
          sx={{
            borderRadius: 2.5,
            fontWeight: 700,
            fontSize: "0.8rem",
            bgcolor: toast.severity === "success" ? BRAND.navy : "#8B1E2D",
            color: "#fff",
            "& .MuiAlert-icon": { color: BRAND.gold },
          }}
        >
          {toast.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}
