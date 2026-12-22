import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Alert,
  Avatar,
  Box,
  Button,
  Chip,
  CircularProgress,
  Drawer,
  IconButton,
  InputAdornment,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import SupportAgentRoundedIcon from "@mui/icons-material/SupportAgentRounded";
import SendRoundedIcon from "@mui/icons-material/SendRounded";
import PersonAddAltRoundedIcon from "@mui/icons-material/PersonAddAltRounded";
import SmartToyRoundedIcon from "@mui/icons-material/SmartToyRounded";
import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import ConfirmationNumberRoundedIcon from "@mui/icons-material/ConfirmationNumberRounded";
import LocalShippingRoundedIcon from "@mui/icons-material/LocalShippingRounded";
import PhoneRoundedIcon from "@mui/icons-material/PhoneRounded";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import { getPortalToken } from "../auth/portalAuth";

const BRAND = {
  navy: "#0B1F3A",
  navyDeep: "#071426",
  navyMid: "#16355F",
  gold: "#F15A22",
  goldSoft: "rgba(241, 90, 34, 0.12)",
  green: "#16A34A",
  cream: "#F4F7FB",
  canvas: "#F7F9FC",
  muted: "rgba(11, 31, 58, 0.62)",
  soft: "rgba(11, 31, 58, 0.44)",
  border: "rgba(11, 31, 58, 0.08)",
};

const FILTERS = [
  { key: "all", label: "All" },
  { key: "attention", label: "Needs attention" },
  { key: "active", label: "With agent" },
  { key: "bot", label: "Bot" },
  { key: "resolved", label: "Resolved" },
];

const EMPTY_TEXT = {
  attention: "No chats are waiting for an agent. Escalated chats appear here.",
  active: "No chats are with an agent right now.",
  bot: "No chats are being handled by the assistant.",
  resolved: "No resolved chats yet.",
  all: "No support chats yet. Chats appear here when people message the assistant.",
};

const STATUS_STYLE = {
  waiting_for_human: { label: "Waiting", dot: "#f59e0b", color: "#b45309", bg: "rgba(245,158,11,0.14)" },
  human_active: { label: "Agent active", dot: "#16a34a", color: "#15803d", bg: "rgba(22,163,74,0.14)" },
  bot_active: { label: "Bot handling", dot: "#2563eb", color: "#1d4ed8", bg: "rgba(37,99,235,0.11)" },
  resolved: { label: "Resolved", dot: "#64748b", color: "#475569", bg: "rgba(71,85,105,0.11)" },
};

const ROLE_STYLE = {
  driver: { label: "Driver", bg: "rgba(37, 99, 235, 0.12)", color: "#1d4ed8" },
  guest: { label: "Guest", bg: "rgba(100, 116, 139, 0.14)", color: "#475569" },
  customer: { label: "Customer", bg: "rgba(241, 90, 34, 0.12)", color: "#c2410c" },
};

const PRIORITY_STYLE = {
  urgent: { color: "#b91c1c", bg: "rgba(185,28,28,0.12)", bar: "#dc2626" },
  high: { color: "#c2410c", bg: "rgba(194,65,12,0.12)", bar: "#ea580c" },
  normal: { color: "#1d4ed8", bg: "rgba(37,99,235,0.1)", bar: "#2563eb" },
  low: { color: "#475569", bg: "rgba(71,85,105,0.1)", bar: "#64748b" },
};

const kes = (v) => `KES ${Number(v || 0).toLocaleString(undefined, { maximumFractionDigits: 0 })}`;

const initialsOf = (name) => {
  const parts = String(name || "?").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

const timeLabel = (iso) => {
  if (!iso) return "";
  const d = new Date(iso);
  const sameDay = d.toDateString() === new Date().toDateString();
  return sameDay
    ? d.toLocaleTimeString("en-KE", { hour: "2-digit", minute: "2-digit" })
    : d.toLocaleDateString("en-KE", { day: "numeric", month: "short" });
};

async function adminFetch(path, options = {}) {
  const token = getPortalToken();
  const res = await fetch(path, {
    ...options,
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.success === false) {
    throw new Error(json.message || "Request failed");
  }
  return json.data;
}

function StatusChip({ status }) {
  const style = STATUS_STYLE[status] || STATUS_STYLE.bot_active;
  return (
    <Chip
      size="small"
      label={
        <Stack direction="row" spacing={0.6} alignItems="center">
          <Box sx={{ width: 6, height: 6, borderRadius: "50%", bgcolor: style.dot }} />
          <span>{style.label}</span>
        </Stack>
      }
      sx={{
        height: 22,
        fontSize: "0.68rem",
        fontWeight: 700,
        bgcolor: style.bg,
        color: style.color,
        "& .MuiChip-label": { px: 1 },
      }}
    />
  );
}

function RoleAvatar({ name, role, size = 38 }) {
  const style = ROLE_STYLE[role] || ROLE_STYLE.customer;
  return (
    <Avatar
      sx={{
        width: size,
        height: size,
        fontSize: size * 0.36,
        fontWeight: 800,
        bgcolor: style.bg,
        color: style.color,
        flexShrink: 0,
      }}
    >
      {initialsOf(name)}
    </Avatar>
  );
}

function ConversationRow({ item, selected, onClick }) {
  const last = item.last_message;
  const roleInfo = ROLE_STYLE[item.user?.role] || ROLE_STYLE.customer;
  const needsAttention = item.status === "waiting_for_human";

  return (
    <Box
      component="button"
      type="button"
      onClick={onClick}
      sx={{
        width: "100%",
        textAlign: "left",
        cursor: "pointer",
        p: 1.4,
        borderRadius: 3,
        border: selected
          ? `1px solid rgba(241, 90, 34, 0.35)`
          : needsAttention
            ? `1px solid rgba(245, 158, 11, 0.28)`
            : `1px solid transparent`,
        bgcolor: selected ? "#FFF8F5" : "#fff",
        boxShadow: selected
          ? "0 4px 14px rgba(11, 31, 58, 0.06)"
          : "0 1px 2px rgba(11, 31, 58, 0.03)",
        transition: "all 0.16s ease",
        "&:hover": {
          bgcolor: selected ? "#FFF8F5" : "#F8FAFD",
          borderColor: selected ? "rgba(241, 90, 34, 0.4)" : BRAND.border,
          transform: "translateY(-1px)",
        },
      }}
    >
      <Stack direction="row" spacing={1.25} alignItems="flex-start">
        <RoleAvatar name={item.user?.full_name} role={item.user?.role} size={38} />
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1}>
            <Typography sx={{ fontWeight: 800, fontSize: "0.86rem", color: BRAND.navy }} noWrap>
              {item.user?.full_name || "Unknown user"}
            </Typography>
            <Typography sx={{ fontSize: "0.68rem", fontWeight: 600, color: BRAND.soft, whiteSpace: "nowrap" }}>
              {timeLabel(item.last_message_at)}
            </Typography>
          </Stack>

          <Stack direction="row" spacing={0.6} alignItems="center" sx={{ mt: 0.45 }} flexWrap="wrap" useFlexGap>
            <StatusChip status={item.status} />
            <Typography
              sx={{
                fontSize: "0.67rem",
                fontWeight: 700,
                px: 0.8,
                py: 0.2,
                borderRadius: 99,
                bgcolor: roleInfo.bg,
                color: roleInfo.color,
              }}
            >
              {roleInfo.label}
            </Typography>
          </Stack>

          {last ? (
            <Typography
              sx={{
                mt: 0.65,
                fontSize: "0.77rem",
                color: BRAND.muted,
                lineHeight: 1.35,
              }}
              noWrap
            >
              <Box component="span" sx={{ fontWeight: 700, color: BRAND.navy }}>
                {last.sender_type === "agent" ? "You: " : last.sender_type === "bot" ? "Bot: " : ""}
              </Box>
              {last.content}
            </Typography>
          ) : null}
        </Box>
      </Stack>
    </Box>
  );
}

function MessageRow({ message }) {
  if (message.sender_type === "system") {
    return (
      <Box sx={{ display: "flex", justifyContent: "center", my: 1 }}>
        <Box
          sx={{
            px: 1.5,
            py: 0.45,
            borderRadius: 999,
            bgcolor: "rgba(11, 31, 58, 0.05)",
            border: `1px solid ${BRAND.border}`,
            fontSize: "0.71rem",
            fontWeight: 700,
            color: BRAND.muted,
          }}
        >
          {message.content}
        </Box>
      </Box>
    );
  }

  const isAgent = message.sender_type === "agent";
  const isBot = message.sender_type === "bot";
  const label = isAgent ? message.metadata?.agent_name || "You" : isBot ? "LODIT Assistant" : "Customer";

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18 }}
      style={{ display: "flex", justifyContent: isAgent ? "flex-end" : "flex-start" }}
    >
      <Box sx={{ maxWidth: { xs: "86%", md: "72%" }, minWidth: 0 }}>
        <Stack
          direction="row"
          spacing={0.6}
          alignItems="center"
          justifyContent={isAgent ? "flex-end" : "flex-start"}
          sx={{ mb: 0.4, px: 0.5 }}
        >
          {isBot ? <SmartToyRoundedIcon sx={{ fontSize: 13, color: "#2563eb" }} /> : null}
          <Typography sx={{ fontSize: "0.68rem", fontWeight: 700, color: BRAND.soft }}>
            {label} · {timeLabel(message.created_at)}
          </Typography>
        </Stack>
        <Box
          sx={{
            px: 1.75,
            py: 1.2,
            borderRadius: isAgent ? "18px 18px 4px 18px" : "18px 18px 18px 4px",
            background: isAgent
              ? `linear-gradient(135deg, ${BRAND.navy} 0%, ${BRAND.navyMid} 100%)`
              : isBot
                ? "#EEF3FB"
                : "#FFFFFF",
            color: isAgent ? "#fff" : BRAND.navy,
            border: isAgent
              ? "none"
              : isBot
                ? "1px solid rgba(37, 99, 235, 0.14)"
                : `1px solid ${BRAND.border}`,
            boxShadow: isAgent
              ? "0 6px 16px rgba(11, 31, 58, 0.16)"
              : "0 2px 8px rgba(11, 31, 58, 0.04)",
            fontSize: "0.88rem",
            lineHeight: 1.55,
            whiteSpace: "pre-wrap",
            wordBreak: "break-word",
          }}
        >
          {message.content}
        </Box>
      </Box>
    </motion.div>
  );
}

export default function Support() {
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [list, setList] = useState([]);
  const [counts, setCounts] = useState({ attention: 0, active: 0, bot: 0, resolved: 0 });
  const [selectedId, setSelectedId] = useState(null);
  const [thread, setThread] = useState(null);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [loadingList, setLoadingList] = useState(true);
  const [error, setError] = useState("");
  const [inboxOpen, setInboxOpen] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const listRef = useRef(null);

  const loadList = useCallback(async () => {
    try {
      const data = await adminFetch(`/api/chat/admin/conversations?filter=${filter}`);
      setList(data.conversations || []);
      setCounts(data.counts || {});
      setError("");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingList(false);
    }
  }, [filter]);

  const loadThread = useCallback(async (id) => {
    if (!id) return;
    try {
      const data = await adminFetch(`/api/chat/admin/conversations/${id}`);
      setThread(data);
    } catch (err) {
      setError(err.message);
    }
  }, []);

  useEffect(() => {
    setLoadingList(true);
    loadList();
    const id = setInterval(loadList, 5000);
    return () => clearInterval(id);
  }, [loadList]);

  useEffect(() => {
    if (!selectedId) return undefined;
    loadThread(selectedId);
    const id = setInterval(() => loadThread(selectedId), 3000);
    return () => clearInterval(id);
  }, [selectedId, loadThread]);

  useEffect(() => {
    if (listRef.current) listRef.current.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [thread?.messages?.length]);

  const selectConversation = (id) => {
    setSelectedId(id);
    setThread(null);
    setInboxOpen(false);
  };

  const runAction = async (path, body) => {
    if (!selectedId) return;
    setBusy(true);
    setError("");
    try {
      await adminFetch(`/api/chat/admin/conversations/${selectedId}/${path}`, {
        method: "POST",
        body: JSON.stringify(body || {}),
      });
      await Promise.all([loadThread(selectedId), loadList()]);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const sendReply = async () => {
    const content = draft.trim();
    if (!content || busy || !selectedId) return;
    setBusy(true);
    setError("");
    try {
      await adminFetch(`/api/chat/admin/conversations/${selectedId}/messages`, {
        method: "POST",
        body: JSON.stringify({ content }),
      });
      setDraft("");
      await Promise.all([loadThread(selectedId), loadList()]);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const filteredList = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return list;
    return list.filter((item) => {
      const name = String(item.user?.full_name || "").toLowerCase();
      const phone = String(item.user?.phone || "").toLowerCase();
      const preview = String(item.last_message?.content || "").toLowerCase();
      return name.includes(q) || phone.includes(q) || preview.includes(q);
    });
  }, [list, search]);

  const conv = thread?.conversation;
  const user = thread?.user;
  const canTakeOver = conv && conv.status !== "human_active";
  const canReturnToBot = conv && (conv.status === "human_active" || conv.status === "waiting_for_human");
  const canResolve = conv && conv.status !== "resolved";

  const tabCount = useMemo(
    () => ({
      all: (counts.attention || 0) + (counts.active || 0) + (counts.bot || 0) + (counts.resolved || 0),
      attention: counts.attention || 0,
      active: counts.active || 0,
      bot: counts.bot || 0,
      resolved: counts.resolved || 0,
    }),
    [counts]
  );

  const contextContent = thread ? (
    <Stack spacing={2}>
      <Box
        sx={{
          p: 2,
          borderRadius: 3,
          bgcolor: BRAND.cream,
          border: `1px solid ${BRAND.border}`,
        }}
      >
        <Stack direction="row" spacing={1.25} alignItems="center">
          <RoleAvatar name={user?.full_name} role={user?.role} size={44} />
          <Box sx={{ minWidth: 0 }}>
            <Typography sx={{ fontWeight: 800, fontSize: "0.92rem", color: BRAND.navy }} noWrap>
              {user?.full_name || "Unknown user"}
            </Typography>
            <Typography
              sx={{
                display: "inline-block",
                mt: 0.3,
                fontSize: "0.68rem",
                fontWeight: 700,
                px: 0.9,
                py: 0.2,
                borderRadius: 99,
                bgcolor: (ROLE_STYLE[user?.role] || ROLE_STYLE.customer).bg,
                color: (ROLE_STYLE[user?.role] || ROLE_STYLE.customer).color,
              }}
            >
              {(ROLE_STYLE[user?.role] || ROLE_STYLE.customer).label}
            </Typography>
          </Box>
        </Stack>
        {user?.phone ? (
          <Stack direction="row" spacing={0.75} alignItems="center" sx={{ mt: 1.4, color: BRAND.muted }}>
            <PhoneRoundedIcon sx={{ fontSize: 15 }} />
            <Typography sx={{ fontSize: "0.8rem", fontWeight: 600 }}>{user.phone}</Typography>
          </Stack>
        ) : null}
      </Box>

      <Box sx={{ p: 2, borderRadius: 3, bgcolor: "#fff", border: `1px solid ${BRAND.border}` }}>
        <Stack direction="row" spacing={0.75} alignItems="center" sx={{ mb: 1.25 }}>
          <ConfirmationNumberRoundedIcon sx={{ fontSize: 17, color: BRAND.gold }} />
          <Typography sx={{ fontWeight: 800, fontSize: "0.88rem", color: BRAND.navy }}>Tickets</Typography>
        </Stack>
        {thread.tickets.length === 0 ? (
          <Typography sx={{ fontSize: "0.8rem", color: BRAND.soft }}>No tickets for this chat.</Typography>
        ) : (
          <Stack spacing={1}>
            {thread.tickets.map((t) => {
              const p = PRIORITY_STYLE[t.priority] || PRIORITY_STYLE.normal;
              return (
                <Box
                  key={t.id}
                  sx={{
                    p: 1.25,
                    borderRadius: 2,
                    bgcolor: BRAND.cream,
                    borderLeft: `3px solid ${p.bar}`,
                  }}
                >
                  <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1}>
                    <Typography sx={{ fontWeight: 800, fontSize: "0.78rem", color: BRAND.navy }} noWrap>
                      {t.ticket_number}
                    </Typography>
                    <Chip
                      size="small"
                      label={t.priority}
                      sx={{
                        height: 20,
                        fontSize: "0.65rem",
                        fontWeight: 800,
                        textTransform: "capitalize",
                        bgcolor: p.bg,
                        color: p.color,
                      }}
                    />
                  </Stack>
                  <Typography sx={{ fontSize: "0.74rem", color: BRAND.muted, mt: 0.4 }}>
                    {t.category.replace("_", " ")} · {t.status}
                  </Typography>
                  {t.summary ? (
                    <Typography sx={{ fontSize: "0.75rem", color: BRAND.navy, mt: 0.5, lineHeight: 1.4 }}>
                      {t.summary}
                    </Typography>
                  ) : null}
                </Box>
              );
            })}
          </Stack>
        )}
      </Box>

      <Box sx={{ p: 2, borderRadius: 3, bgcolor: "#fff", border: `1px solid ${BRAND.border}` }}>
        <Stack direction="row" spacing={0.75} alignItems="center" sx={{ mb: 1.25 }}>
          <LocalShippingRoundedIcon sx={{ fontSize: 17, color: BRAND.navy }} />
          <Typography sx={{ fontWeight: 800, fontSize: "0.88rem", color: BRAND.navy }}>
            {user?.role === "driver" ? "Recent jobs" : user?.role === "guest" ? "Visitor" : "Recent bookings"}
          </Typography>
        </Stack>
        {thread.recent.length === 0 ? (
          <Typography sx={{ fontSize: "0.8rem", color: BRAND.soft }}>Nothing yet.</Typography>
        ) : (
          <Stack spacing={1}>
            {thread.recent.map((r, idx) => (
              <Box key={`${r.booking_number}-${idx}`} sx={{ p: 1.25, borderRadius: 2, bgcolor: BRAND.cream }}>
                <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1}>
                  <Typography sx={{ fontWeight: 800, fontSize: "0.78rem", color: BRAND.navy }} noWrap>
                    {r.booking_number}
                  </Typography>
                  <Typography sx={{ fontSize: "0.76rem", color: BRAND.navy, fontWeight: 800, whiteSpace: "nowrap" }}>
                    {kes(r.total_amount)}
                  </Typography>
                </Stack>
                <Typography sx={{ fontSize: "0.74rem", color: BRAND.muted, mt: 0.3 }}>
                  {r.status}
                  {r.delivery_status ? ` · ${r.delivery_status}` : ""}
                </Typography>
              </Box>
            ))}
          </Stack>
        )}
      </Box>
    </Stack>
  ) : null;

  const renderInbox = (inDrawer = false) => (
    <Box
      sx={{
        display: "flex",
        flexDirection: "column",
        height: "100%",
        minHeight: 0,
        minWidth: 0,
        bgcolor: "#FFFFFF",
      }}
    >
      <Box sx={{ p: { xs: 1.5, md: 2 }, pb: 1.5, borderBottom: `1px solid ${BRAND.border}` }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center">
          <Stack direction="row" spacing={1} alignItems="center">
            <Box
              sx={{
                width: 32,
                height: 32,
                borderRadius: 2,
                background: `linear-gradient(135deg, ${BRAND.navy} 0%, ${BRAND.navyMid} 100%)`,
                color: "#fff",
                display: "grid",
                placeItems: "center",
              }}
            >
              <SupportAgentRoundedIcon sx={{ fontSize: 18 }} />
            </Box>
            <Box>
              <Typography sx={{ fontWeight: 800, fontSize: "1.02rem", color: BRAND.navy, lineHeight: 1.15 }}>
                Support inbox
              </Typography>
              <Stack direction="row" spacing={0.6} alignItems="center" sx={{ mt: 0.2 }}>
                <Box sx={{ width: 7, height: 7, borderRadius: "50%", bgcolor: BRAND.green }} />
                <Typography sx={{ fontSize: "0.7rem", fontWeight: 600, color: BRAND.soft }}>
                  Live updates
                </Typography>
              </Stack>
            </Box>
          </Stack>
          {inDrawer ? (
            <IconButton size="small" onClick={() => setInboxOpen(false)} aria-label="Close support inbox">
              <CloseRoundedIcon fontSize="small" />
            </IconButton>
          ) : null}
        </Stack>

        <TextField
          fullWidth
          size="small"
          placeholder="Search name, phone or message…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchRoundedIcon sx={{ fontSize: 18, color: BRAND.soft }} />
              </InputAdornment>
            ),
          }}
          sx={{
            mt: 1.5,
            "& .MuiOutlinedInput-root": {
              borderRadius: 2.5,
              bgcolor: BRAND.cream,
              fontSize: "0.82rem",
              "& fieldset": { borderColor: "transparent" },
              "&:hover fieldset": { borderColor: BRAND.border },
              "&.Mui-focused fieldset": { borderColor: BRAND.navy, borderWidth: 1.5 },
            },
          }}
        />

        <Stack
          direction="row"
          spacing={0.6}
          sx={{
            mt: 1.25,
            flexWrap: { xs: "nowrap", md: "wrap" },
            overflowX: { xs: "auto", md: "visible" },
            pb: { xs: 0.25, md: 0 },
            gap: { md: 0.6 },
            scrollbarWidth: "none",
            "&::-webkit-scrollbar": { display: "none" },
          }}
        >
          {FILTERS.map((f) => {
            const active = filter === f.key;
            const count = tabCount[f.key];
            const urgent = f.key === "attention" && count > 0 && !active;
            return (
              <Button
                key={f.key}
                size="small"
                onClick={() => setFilter(f.key)}
                sx={{
                  flexShrink: 0,
                  whiteSpace: "nowrap",
                  minWidth: 0,
                  textTransform: "none",
                  fontWeight: 700,
                  fontSize: "0.73rem",
                  borderRadius: 999,
                  px: 1.25,
                  py: 0.4,
                  bgcolor: active
                    ? BRAND.navy
                    : urgent
                      ? "rgba(245, 158, 11, 0.16)"
                      : "rgba(11, 31, 58, 0.05)",
                  color: active ? "#fff" : urgent ? "#b45309" : BRAND.navy,
                  "&:hover": {
                    bgcolor: active ? BRAND.navyMid : urgent ? "rgba(245, 158, 11, 0.24)" : "rgba(11, 31, 58, 0.09)",
                  },
                }}
              >
                {f.label}
                {count > 0 ? (
                  <Box
                    component="span"
                    sx={{
                      ml: 0.6,
                      px: 0.65,
                      py: 0.05,
                      borderRadius: 99,
                      fontSize: "0.66rem",
                      fontWeight: 800,
                      bgcolor: active ? "rgba(255,255,255,0.2)" : "rgba(11,31,58,0.08)",
                    }}
                  >
                    {count}
                  </Box>
                ) : null}
              </Button>
            );
          })}
        </Stack>
      </Box>

      <Box sx={{ flex: 1, minHeight: 0, overflowY: "auto", p: 1.25, bgcolor: "#FAFCFF" }}>
        {loadingList && list.length === 0 ? (
          <Box sx={{ py: 8, display: "grid", placeItems: "center" }}>
            <CircularProgress size={26} sx={{ color: BRAND.navy }} />
          </Box>
        ) : filteredList.length === 0 ? (
          <Box sx={{ textAlign: "center", px: 2.5, py: 6 }}>
            <Typography sx={{ color: BRAND.muted, fontSize: "0.84rem", lineHeight: 1.5 }}>
              {search.trim() ? "No chats match your search." : EMPTY_TEXT[filter] || "No conversations here yet."}
            </Typography>
          </Box>
        ) : (
          <Stack spacing={0.85}>
            <AnimatePresence initial={false}>
              {filteredList.map((item) => (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.16 }}
                >
                  <ConversationRow
                    item={item}
                    selected={selectedId === item.id}
                    onClick={() => selectConversation(item.id)}
                  />
                </motion.div>
              ))}
            </AnimatePresence>
          </Stack>
        )}
      </Box>
    </Box>
  );

  const mobileInboxButton = (
    <IconButton
      size="small"
      aria-label="Open support inbox"
      onClick={() => setInboxOpen(true)}
      sx={{
        display: { xs: "inline-flex", md: "none" },
        position: "relative",
        flexShrink: 0,
        width: 38,
        height: 38,
        borderRadius: 2.2,
        background: `linear-gradient(135deg, ${BRAND.navy} 0%, ${BRAND.navyMid} 100%)`,
        color: "#fff",
        boxShadow: "0 4px 12px rgba(11, 31, 58, 0.2)",
        "&:hover": { opacity: 0.92 },
      }}
    >
      <SupportAgentRoundedIcon sx={{ fontSize: 20 }} />
      {tabCount.attention > 0 ? (
        <Box
          sx={{
            position: "absolute",
            top: 4,
            right: 4,
            width: 8,
            height: 8,
            borderRadius: "50%",
            bgcolor: BRAND.gold,
            border: "1.5px solid #fff",
          }}
        />
      ) : null}
    </IconButton>
  );

  return (
    <Box
      sx={{
        width: "100%",
        height: "100%",
        minHeight: 0,
        minWidth: 0,
        bgcolor: BRAND.canvas,
        display: "grid",
        gridTemplateRows: "minmax(0, 1fr)",
        gridTemplateColumns: {
          xs: "minmax(0, 1fr)",
          md: "320px minmax(0, 1fr)",
          lg: "350px minmax(0, 1fr)",
          xl: selectedId ? "350px minmax(0, 1fr) 316px" : "350px minmax(0, 1fr)",
        },
        overflow: "hidden",
      }}
    >
      {/* LEFT INBOX (desktop md+) */}
      <Box
        sx={{
          display: { xs: "none", md: "flex" },
          flexDirection: "column",
          minHeight: 0,
          minWidth: 0,
          borderRight: `1px solid ${BRAND.border}`,
        }}
      >
        {renderInbox(false)}
      </Box>

      {/* CENTER THREAD */}
      <Box
        sx={{
          display: "flex",
          flexDirection: "column",
          minHeight: 0,
          minWidth: 0,
          bgcolor: BRAND.canvas,
        }}
      >
        {!selectedId ? (
          <Box sx={{ flex: 1, display: "flex", flexDirection: "column", minHeight: 0 }}>
            <Box
              sx={{
                display: { xs: "flex", md: "none" },
                alignItems: "center",
                gap: 1.25,
                px: 1.5,
                py: 1.25,
                bgcolor: "#fff",
                borderBottom: `1px solid ${BRAND.border}`,
              }}
            >
              {mobileInboxButton}
              <Typography sx={{ fontWeight: 800, fontSize: "0.95rem", color: BRAND.navy }}>
                Support inbox
              </Typography>
            </Box>

            <Box
              sx={{
                flex: 1,
                minHeight: 0,
                overflowY: "auto",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                p: { xs: 2, sm: 4 },
              }}
            >
              <Box
                sx={{
                  position: "relative",
                  overflow: "hidden",
                  maxWidth: 460,
                  width: "100%",
                  boxSizing: "border-box",
                  p: { xs: 3, sm: 4 },
                  borderRadius: 4,
                  bgcolor: "#fff",
                  border: `1px solid ${BRAND.border}`,
                  boxShadow: "0 16px 40px rgba(11, 31, 58, 0.06)",
                  textAlign: "center",
                }}
              >
                <Box
                  sx={{
                    position: "absolute",
                    top: 0,
                    left: 0,
                    right: 0,
                    height: 4,
                    background: `linear-gradient(90deg, ${BRAND.navy} 0%, ${BRAND.gold} 100%)`,
                  }}
                />
                <Box
                  sx={{
                    width: 60,
                    height: 60,
                    mx: "auto",
                    mb: 2,
                    borderRadius: 3.5,
                    background: `linear-gradient(135deg, ${BRAND.navy} 0%, ${BRAND.navyMid} 100%)`,
                    color: "#fff",
                    boxShadow: "0 10px 24px rgba(11, 31, 58, 0.18)",
                    display: "grid",
                    placeItems: "center",
                  }}
                >
                  <SupportAgentRoundedIcon sx={{ fontSize: 30 }} />
                </Box>
                <Typography sx={{ fontWeight: 800, fontSize: "1.14rem", color: BRAND.navy }}>
                  Select a conversation
                </Typography>
                <Typography sx={{ color: BRAND.muted, fontSize: "0.86rem", mt: 0.75, lineHeight: 1.6, maxWidth: 340, mx: "auto" }}>
                  Choose a chat from the inbox to read messages, take over from LODIT Assistant, or resolve a ticket.
                </Typography>

                <Box
                  sx={{
                    mt: 3,
                    display: "grid",
                    gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
                    gap: 1.25,
                  }}
                >
                  {[
                    { label: "Waiting", value: tabCount.attention, color: "#b45309", bg: "rgba(245,158,11,0.1)" },
                    { label: "With agent", value: tabCount.active, color: "#15803d", bg: "rgba(22,163,74,0.1)" },
                    { label: "With bot", value: tabCount.bot, color: "#1d4ed8", bg: "rgba(37,99,235,0.09)" },
                  ].map((stat) => (
                    <Box
                      key={stat.label}
                      sx={{
                        py: 1.35,
                        px: 1,
                        borderRadius: 2.5,
                        bgcolor: stat.bg,
                      }}
                    >
                      <Typography sx={{ fontWeight: 900, fontSize: "1.25rem", color: stat.color, lineHeight: 1.1 }}>
                        {stat.value}
                      </Typography>
                      <Typography sx={{ fontSize: "0.7rem", fontWeight: 700, color: stat.color, mt: 0.35, opacity: 0.9 }}>
                        {stat.label}
                      </Typography>
                    </Box>
                  ))}
                </Box>

                <Button
                  variant="contained"
                  startIcon={<SupportAgentRoundedIcon />}
                  onClick={() => setInboxOpen(true)}
                  sx={{
                    display: { xs: "inline-flex", md: "none" },
                    mt: 2.75,
                    textTransform: "none",
                    fontWeight: 800,
                    borderRadius: 2.5,
                    px: 2.75,
                    py: 1,
                    background: `linear-gradient(135deg, ${BRAND.navy} 0%, ${BRAND.navyMid} 100%)`,
                    boxShadow: "0 8px 20px rgba(11, 31, 58, 0.2)",
                  }}
                >
                  Open Support inbox
                </Button>
              </Box>
            </Box>
          </Box>
        ) : (
          <>
            <Box
              sx={{
                px: { xs: 1.5, md: 2.5 },
                py: { xs: 1.25, md: 1.75 },
                bgcolor: "#fff",
                borderBottom: `1px solid ${BRAND.border}`,
                boxShadow: "0 2px 10px rgba(11, 31, 58, 0.03)",
                zIndex: 1,
              }}
            >
              <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={1}>
                <Stack direction="row" alignItems="center" spacing={1} sx={{ flex: 1, minWidth: 0 }}>
                  {mobileInboxButton}
                  <RoleAvatar name={user?.full_name} role={user?.role} size={38} />
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Stack direction="row" spacing={0.75} alignItems="center" flexWrap="wrap" useFlexGap>
                      <Typography sx={{ fontWeight: 800, color: BRAND.navy, fontSize: { xs: "0.9rem", md: "0.98rem" } }} noWrap>
                        {user?.full_name || "Loading…"}
                      </Typography>
                      {conv ? <StatusChip status={conv.status} /> : null}
                    </Stack>
                    <Typography sx={{ fontSize: "0.74rem", color: BRAND.muted, mt: 0.15 }} noWrap>
                      {user?.phone || "No phone on file"}
                      {user?.role ? ` · ${ROLE_STYLE[user.role]?.label || user.role}` : ""}
                    </Typography>
                  </Box>
                </Stack>

                <IconButton
                  size="small"
                  aria-label="Conversation details"
                  onClick={() => setDetailsOpen(true)}
                  sx={{
                    display: { xs: "inline-flex", xl: "none" },
                    flexShrink: 0,
                    color: BRAND.navy,
                    bgcolor: BRAND.cream,
                    "&:hover": { bgcolor: "rgba(11,31,58,0.09)" },
                  }}
                >
                  <InfoOutlinedIcon fontSize="small" />
                </IconButton>
              </Stack>

              {canTakeOver || canReturnToBot || canResolve ? (
                <Stack direction="row" spacing={0.75} useFlexGap flexWrap="wrap" sx={{ mt: 1.1 }}>
                  {canTakeOver ? (
                    <Button
                      size="small"
                      variant="contained"
                      startIcon={<PersonAddAltRoundedIcon />}
                      onClick={() => runAction("takeover")}
                      disabled={busy}
                      sx={{
                        textTransform: "none",
                        fontWeight: 800,
                        fontSize: { xs: "0.76rem", sm: "0.8rem" },
                        borderRadius: 2,
                        px: 1.4,
                        bgcolor: BRAND.gold,
                        boxShadow: "0 4px 12px rgba(241, 90, 34, 0.28)",
                        "&:hover": { bgcolor: "#d94e1a", boxShadow: "0 6px 16px rgba(241, 90, 34, 0.34)" },
                      }}
                    >
                      Take over
                    </Button>
                  ) : null}
                  {canReturnToBot ? (
                    <Button
                      size="small"
                      variant="outlined"
                      startIcon={<SmartToyRoundedIcon />}
                      onClick={() => runAction("return-to-bot")}
                      disabled={busy}
                      sx={{
                        textTransform: "none",
                        fontWeight: 700,
                        fontSize: { xs: "0.76rem", sm: "0.8rem" },
                        borderRadius: 2,
                        color: BRAND.navy,
                        borderColor: BRAND.border,
                        "&:hover": { borderColor: BRAND.navy, bgcolor: "rgba(11,31,58,0.04)" },
                      }}
                    >
                      Return to bot
                    </Button>
                  ) : null}
                  {canResolve ? (
                    <Button
                      size="small"
                      variant="outlined"
                      color="success"
                      startIcon={<CheckCircleRoundedIcon />}
                      onClick={() => runAction("resolve", { notes: "Resolved by support agent" })}
                      disabled={busy}
                      sx={{
                        textTransform: "none",
                        fontWeight: 700,
                        fontSize: { xs: "0.76rem", sm: "0.8rem" },
                        borderRadius: 2,
                      }}
                    >
                      Resolve
                    </Button>
                  ) : null}
                </Stack>
              ) : null}
            </Box>

            {error ? (
              <Alert severity="error" onClose={() => setError("")} sx={{ m: 1.5, borderRadius: 2.5 }}>
                {error}
              </Alert>
            ) : null}

            <Box
              ref={listRef}
              sx={{
                flex: 1,
                minHeight: 0,
                overflowY: "auto",
                px: { xs: 2, md: 3 },
                py: 2.5,
                display: "flex",
                flexDirection: "column",
                gap: 1.4,
              }}
            >
              {!thread ? (
                <Box sx={{ py: 8, display: "grid", placeItems: "center" }}>
                  <CircularProgress size={28} sx={{ color: BRAND.navy }} />
                </Box>
              ) : (
                thread.messages.map((m) => <MessageRow key={m.id} message={m} />)
              )}
            </Box>

            <Box sx={{ px: { xs: 1.5, md: 2.5 }, py: 1.5, bgcolor: "#fff", borderTop: `1px solid ${BRAND.border}` }}>
              <Stack direction="row" spacing={1} alignItems="flex-end">
                <TextField
                  fullWidth
                  multiline
                  maxRows={5}
                  size="small"
                  placeholder={conv?.status === "bot_active" ? "Reply to take over this chat…" : "Write a reply…"}
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      sendReply();
                    }
                  }}
                  inputProps={{ maxLength: 1000 }}
                  sx={{
                    "& .MuiOutlinedInput-root": {
                      borderRadius: 3,
                      bgcolor: BRAND.cream,
                      fontSize: "0.88rem",
                      "& fieldset": { borderColor: BRAND.border },
                      "&:hover fieldset": { borderColor: "rgba(11,31,58,0.22)" },
                      "&.Mui-focused fieldset": { borderColor: BRAND.navy, borderWidth: 1.5 },
                    },
                  }}
                />
                <IconButton
                  onClick={sendReply}
                  disabled={!draft.trim() || busy}
                  sx={{
                    width: 42,
                    height: 42,
                    borderRadius: 2.5,
                    background: `linear-gradient(135deg, ${BRAND.navy} 0%, ${BRAND.navyMid} 100%)`,
                    color: "#fff",
                    boxShadow: "0 4px 12px rgba(11, 31, 58, 0.22)",
                    "&:hover": { opacity: 0.94 },
                    "&.Mui-disabled": { background: "rgba(11,31,58,0.14)", color: "#fff", boxShadow: "none" },
                  }}
                >
                  <SendRoundedIcon fontSize="small" />
                </IconButton>
              </Stack>
              <Typography sx={{ display: { xs: "none", sm: "block" }, fontSize: "0.68rem", color: BRAND.soft, mt: 0.6, pl: 0.5 }}>
                Press Enter to send · Shift+Enter for a new line
              </Typography>
            </Box>
          </>
        )}
      </Box>

      {/* RIGHT CONTEXT (xl only) */}
      <Box
        sx={{
          display: { xs: "none", xl: selectedId ? "block" : "none" },
          overflowY: "auto",
          p: 2,
          bgcolor: "#FFFFFF",
          borderLeft: `1px solid ${BRAND.border}`,
        }}
      >
        {contextContent}
      </Box>

      {/* INBOX DRAWER (for xs / sm screens) */}
      <Drawer
        anchor="left"
        open={inboxOpen}
        onClose={() => setInboxOpen(false)}
        sx={{ display: { xs: "block", md: "none" } }}
        PaperProps={{
          sx: {
            width: { xs: "88vw", sm: 360 },
            maxWidth: 380,
            bgcolor: "#FFFFFF",
          },
        }}
      >
        {renderInbox(true)}
      </Drawer>

      {/* DETAILS DRAWER (for xs / sm / md / lg screens) */}
      <Drawer
        anchor="right"
        open={detailsOpen && Boolean(selectedId)}
        onClose={() => setDetailsOpen(false)}
        PaperProps={{
          sx: {
            width: { xs: "88vw", sm: 340 },
            maxWidth: 360,
            p: 2,
            bgcolor: "#FFFFFF",
          },
        }}
      >
        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.5 }}>
          <Typography sx={{ fontWeight: 800, fontSize: "0.96rem", color: BRAND.navy }}>
            Conversation details
          </Typography>
          <IconButton size="small" onClick={() => setDetailsOpen(false)} aria-label="Close details">
            <CloseRoundedIcon fontSize="small" />
          </IconButton>
        </Stack>
        {contextContent || (
          <Box sx={{ py: 6, display: "grid", placeItems: "center" }}>
            <CircularProgress size={24} sx={{ color: BRAND.navy }} />
          </Box>
        )}
      </Drawer>
    </Box>
  );
}
