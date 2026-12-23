import React from "react";
import { motion } from "framer-motion";
import { Box, Typography, Stack, Chip, IconButton, Dialog, DialogContent, Avatar, Skeleton } from "@mui/material";
import { Close as CloseIcon } from "@mui/icons-material";
import {
  fontBody,
  fontDisplay,
  primaryGreen,
  accentGold,
  accentGoldMuted,
  navy,
  warmCream,
  textPrimary,
  textSecondary,
  textMuted,
  roleChipColor,
  formatRole,
  getInitials,
} from "./usersShared";

export const fadeUp = {
  hidden: { opacity: 0, y: 18 },
  visible: (i = 0) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.06, duration: 0.45, ease: [0.22, 1, 0.36, 1] },
  }),
};

/** Segmented role tabs; `counts` maps each tab's `countKey` to a number shown beside the label (null while loading). */
export function RoleTabs({ activeTab, onChange, tabs, counts }) {
  return (
    <Box
      component={motion.div}
      variants={fadeUp}
      custom={1}
      initial="hidden"
      animate="visible"
      sx={{
        display: "grid",
        gridTemplateColumns: `repeat(${Math.max(tabs.length, 1)}, minmax(0, 1fr))`,
        gap: { xs: 0.5, sm: 0.75 },
        p: { xs: 0.5, sm: 0.65 },
        mb: 1.25,
        width: "100%",
        maxWidth: "100%",
        flexShrink: 0,
        borderRadius: "14px",
        bgcolor: "var(--kd-surface)",
        border: "1px solid rgba(15,61,62,0.1)",
        boxShadow: "0 4px 16px rgba(10,44,45,0.04)",
        boxSizing: "border-box",
      }}
    >
      {tabs.map((tab, i) => {
        const selected = activeTab === i;
        const count = counts?.[tab.countKey];
        return (
          <Box
            key={tab.label}
            component="button"
            type="button"
            onClick={() => onChange(null, i)}
            aria-pressed={selected}
            sx={{
              appearance: "none",
              border: "none",
              cursor: "pointer",
              position: "relative",
              isolation: "isolate",
              minWidth: 0,
              width: "100%",
              height: { xs: 40, sm: 42 },
              px: { xs: 0.75, sm: 1.25 },
              borderRadius: "10px",
              fontFamily: fontBody,
              fontWeight: 700,
              fontSize: { xs: "0.8rem", sm: "0.88rem" },
              letterSpacing: "-0.01em",
              bgcolor: "transparent",
              color: selected ? "#fff" : textSecondary,
              transition: "color 0.25s ease, background-color 0.2s ease",
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 0.75,
              WebkitTapHighlightColor: "transparent",
              "&:hover": {
                bgcolor: selected ? "transparent" : warmCream,
                color: selected ? "#fff" : textPrimary,
              },
              "&:focus-visible": { outline: `2px solid ${accentGold}`, outlineOffset: 2 },
            }}
          >
            {selected ? (
              <Box
                component={motion.span}
                layoutId="role-tab-pill"
                transition={{ type: "spring", stiffness: 420, damping: 36, mass: 0.8 }}
                sx={{
                  position: "absolute",
                  inset: 0,
                  zIndex: -1,
                  borderRadius: "10px",
                  bgcolor: primaryGreen,
                  boxShadow: `inset 0 -3px 0 ${accentGold}, 0 6px 16px rgba(15,61,62,0.18)`,
                }}
              />
            ) : null}
            {tab.label}
            {counts == null ? (
              <Skeleton
                variant="rounded"
                width={22}
                height={20}
                sx={{ borderRadius: 99, bgcolor: selected ? "rgba(255,255,255,0.22)" : "rgba(15,61,62,0.1)" }}
              />
            ) : typeof count === "number" ? (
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
                  bgcolor: selected ? "rgba(255,255,255,0.18)" : "rgba(15,61,62,0.08)",
                  color: selected ? "#fff" : textSecondary,
                  transition: "background-color 0.25s ease, color 0.25s ease",
                }}
              >
                {count}
              </Box>
            ) : null}
          </Box>
        );
      })}
    </Box>
  );
}

export function PremiumDialog({ open, onClose, title, subtitle, icon, children, footer, maxWidth = "sm" }) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth={maxWidth}
      fullWidth
      slotProps={{
        backdrop: { sx: { bgcolor: "rgba(10, 44, 45, 0.42)", backdropFilter: "blur(8px)" } },
        paper: {
          sx: {
            borderRadius: "22px",
            overflow: "hidden",
            bgcolor: "var(--kd-surface)",
            boxShadow: "0 28px 70px -18px rgba(10,44,45,0.45)",
            border: "1px solid rgba(15,61,62,0.1)",
            backgroundImage: "none",
          },
        },
      }}
    >
      <Box
        sx={{
          px: { xs: 2, sm: 2.75 },
          pt: { xs: 2, sm: 2.35 },
          pb: 1.5,
          position: "relative",
          background: `linear-gradient(135deg, ${primaryGreen} 0%, ${navy} 100%)`,
          color: "#fff",
        }}
      >
        <Box
          sx={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: 0,
            height: 3,
            background: `linear-gradient(90deg, ${accentGold} 0%, ${accentGoldMuted} 42%, transparent 100%)`,
          }}
        />
        <IconButton
          onClick={onClose}
          aria-label="Close"
          sx={{
            position: "absolute",
            top: 12,
            right: 12,
            bgcolor: "rgba(255,255,255,0.12)",
            color: "#fff",
            border: "1px solid rgba(255,255,255,0.18)",
            "&:hover": { bgcolor: "rgba(31,107,92,0.9)", color: "#fff" },
          }}
        >
          <CloseIcon fontSize="small" />
        </IconButton>
        <Stack direction="row" spacing={1.5} alignItems="center" sx={{ pr: 5 }}>
          {icon ? (
            <Box
              sx={{
                width: 46,
                height: 46,
                borderRadius: "14px",
                bgcolor: "rgba(255,255,255,0.12)",
                border: "1px solid rgba(255,255,255,0.2)",
                color: "#fff",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                boxShadow: "inset 0 -2px 0 rgba(224,161,6,0.95)",
              }}
            >
              {icon}
            </Box>
          ) : null}
          <Box sx={{ minWidth: 0 }}>
            <Typography
              sx={{
                fontFamily: fontBody,
                fontWeight: 800,
                fontSize: { xs: "1.15rem", sm: "1.28rem" },
                color: "#fff",
                letterSpacing: "-0.03em",
                lineHeight: 1.2,
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              {title}
            </Typography>
            {subtitle ? (
              <Typography sx={{ fontFamily: fontBody, fontSize: "0.82rem", color: "rgba(255,255,255,0.78)", mt: 0.3 }}>
                {subtitle}
              </Typography>
            ) : null}
          </Box>
        </Stack>
      </Box>
      <DialogContent sx={{ px: { xs: 2, sm: 2.75 }, pt: 2.25, pb: footer ? 1.25 : 2.75 }}>{children}</DialogContent>
      {footer ? (
        <Box
          sx={{
            px: { xs: 2, sm: 2.75 },
            py: 1.75,
            borderTop: "1px solid rgba(15,61,62,0.08)",
            bgcolor: warmCream,
            display: "flex",
            justifyContent: "flex-end",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 1,
          }}
        >
          {footer}
        </Box>
      ) : null}
    </Dialog>
  );
}

export function DetailField({ icon, label, value, compact = false }) {
  return (
    <Box
      sx={{
        display: "flex",
        gap: compact ? 1 : 1.5,
        alignItems: "flex-start",
        p: compact ? 1 : 1.75,
        borderRadius: compact ? "12px" : "14px",
        bgcolor: "var(--kd-surface)",
        border: "1px solid rgba(15,61,62,0.1)",
        boxShadow: "0 8px 18px -16px rgba(15,61,62,0.35)",
        height: compact ? "100%" : undefined,
        minHeight: 0,
      }}
    >
      <Box
        sx={{
          width: compact ? 28 : 34,
          height: compact ? 28 : 34,
          borderRadius: "10px",
          bgcolor: "rgba(15,61,62,0.08)",
          color: primaryGreen,
          display: "grid",
          placeItems: "center",
          flexShrink: 0,
          mt: compact ? 0.05 : 0.1,
          "& svg": { fontSize: compact ? "1rem" : "1.05rem" },
        }}
      >
        {icon}
      </Box>
      <Box sx={{ minWidth: 0, flex: 1 }}>
        <Typography
          sx={{
            fontFamily: fontBody,
            fontSize: compact ? "0.62rem" : "0.68rem",
            fontWeight: 700,
            color: textMuted,
            textTransform: "uppercase",
            letterSpacing: "0.08em",
            lineHeight: 1.2,
          }}
        >
          {label}
        </Typography>
        <Typography
          sx={{
            fontFamily: fontBody,
            fontWeight: 600,
            fontSize: compact ? "0.82rem" : undefined,
            color: textPrimary,
            mt: 0.2,
            overflowWrap: "break-word",
            wordBreak: "normal",
            lineHeight: 1.35,
          }}
        >
          {value || "—"}
        </Typography>
      </Box>
    </Box>
  );
}

export function UserAvatar({ name, role = "admin", size = 40 }) {
  const rc = roleChipColor(role);
  return (
    <Avatar
      sx={{
        width: size,
        height: size,
        fontSize: size * 0.38,
        fontWeight: 700,
        fontFamily: fontDisplay,
        bgcolor: rc.bg,
        color: rc.color,
        boxShadow: "0 4px 12px rgba(10,44,45,0.1)",
      }}
    >
      {getInitials(name)}
    </Avatar>
  );
}

export function RoleBadge({ role }) {
  const rc = roleChipColor(role);
  return (
    <Chip
      label={formatRole(role)}
      size="small"
      sx={{
        bgcolor: rc.bg,
        color: rc.color,
        fontFamily: fontBody,
        fontWeight: 700,
        fontSize: "0.72rem",
        height: 26,
        border: "none",
      }}
    />
  );
}
