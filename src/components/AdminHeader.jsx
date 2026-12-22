import { useEffect, useMemo, useState } from "react";
import {
  AppBar,
  Avatar,
  Box,
  Button,
  Divider,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Toolbar,
  Typography,
} from "@mui/material";
import {
  AccountBalanceWalletRounded,
  Close,
  HomeRounded,
  InboxRounded,
  LocalShippingRounded,
  LogoutRounded,
  Menu as MenuIcon,
  PeopleAltRounded,
  SettingsRounded,
  SupportAgentRounded,
} from "@mui/icons-material";
import { useLocation, useNavigate } from "react-router-dom";
import { clearPortalSession, getPortalUser } from "../auth/portalAuth";

const BRAND = {
  navy: "#0B1F3A",
  navyDeep: "#061428",
  gold: "#F15A22",
  goldMuted: "#FF7A45",
  surface: "rgba(240, 246, 252, 0.96)",
  surfaceBorder: "rgba(12, 35, 64, 0.16)",
};

const LOGO_SRC = "/lodit_logo.png";

function initialsFromName(name = "") {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "A";
  return parts
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();
}

const NAV_ITEMS = [
  { label: "Home", icon: <HomeRounded />, route: "/home" },
  { label: "Users", icon: <PeopleAltRounded />, route: "/users" },
  { label: "Finance", icon: <AccountBalanceWalletRounded />, route: "/finance" },
  { label: "Operations", icon: <LocalShippingRounded />, route: "/operations" },
  { label: "Support", icon: <SupportAgentRounded />, route: "/support" },
  { label: "Inbox", icon: <InboxRounded />, route: "/mailbox" },
  { label: "Settings", icon: <SettingsRounded />, route: "/settings" },
];

export default function AdminHeader({ setUser }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileAnchor, setProfileAnchor] = useState(null);
  const [authUser, setAuthUser] = useState(() => getPortalUser());

  useEffect(() => {
    setAuthUser(getPortalUser());
    setMobileOpen(false);
    setProfileAnchor(null);
  }, [location.pathname]);

  useEffect(() => {
    const apply = (next) => {
      if (!next || typeof next !== "object") return;
      setAuthUser(next);
      setUser?.(next);
    };
    const onUserUpdated = (event) => {
      const next = event?.detail;
      if (next && typeof next === "object") {
        apply(next);
        return;
      }
      apply(getPortalUser());
    };
    window.addEventListener("lodit:user-updated", onUserUpdated);
    window.addEventListener("kendu:user-updated", onUserUpdated);
    return () => {
      window.removeEventListener("lodit:user-updated", onUserUpdated);
      window.removeEventListener("kendu:user-updated", onUserUpdated);
    };
  }, [setUser]);

  const displayName = authUser?.full_name || "Admin";
  const avatarSrc = authUser?.profile_image_url || "";
  const avatarInitials = initialsFromName(displayName);

  const activeRoute = useMemo(() => {
    const path = location.pathname || "/";
    if (path === "/home" || path === "/") return "/home";
    if (path.startsWith("/users")) return "/users";
    if (path.startsWith("/finance")) return "/finance";
    if (path.startsWith("/operations")) return "/operations";
    if (path.startsWith("/support")) return "/support";
    if (path.startsWith("/mailbox")) return "/mailbox";
    if (path.startsWith("/settings")) return "/settings";
    return path;
  }, [location.pathname]);

  const go = (route) => {
    setMobileOpen(false);
    navigate(route);
  };

  const handleLogout = () => {
    clearPortalSession();
    setUser?.(null);
    setProfileAnchor(null);
    setMobileOpen(false);
    navigate("/", { replace: true });
  };

  const profileTrigger = (
    <Box
      component="button"
      type="button"
      onClick={(e) => setProfileAnchor(e.currentTarget)}
      aria-label="Open profile menu"
      sx={{
        all: "unset",
        boxSizing: "border-box",
        cursor: "pointer",
        display: "flex",
        alignItems: "center",
        gap: 1.1,
        minWidth: 0,
        px: 0.75,
        py: 0.5,
        borderRadius: 999,
        transition: "background-color 0.2s ease",
        "&:hover": { bgcolor: "rgba(12, 35, 64, 0.05)" },
        "&:focus-visible": {
          outline: `2px solid ${BRAND.gold}`,
          outlineOffset: 2,
        },
      }}
    >
      <Typography
        sx={{
          fontWeight: 700,
          color: BRAND.navyDeep,
          fontSize: { xs: "0.82rem", sm: "0.9rem" },
          lineHeight: 1.2,
          maxWidth: { xs: 88, sm: 140, md: 160 },
          whiteSpace: "nowrap",
          overflow: "hidden",
          textOverflow: "ellipsis",
          textAlign: "right",
          display: { xs: "none", sm: "block" },
        }}
      >
        {displayName}
      </Typography>
      <Box
        sx={{
          p: "2px",
          borderRadius: "50%",
          background: `linear-gradient(135deg, ${BRAND.gold} 0%, ${BRAND.goldMuted} 100%)`,
          flexShrink: 0,
        }}
      >
        <Avatar
          src={avatarSrc || undefined}
          alt={displayName}
          sx={{
            width: { xs: 36, sm: 40 },
            height: { xs: 36, sm: 40 },
            bgcolor: BRAND.navyDeep,
            color: "#fff",
            fontWeight: 800,
            fontSize: "0.85rem",
            border: "2px solid #fff",
          }}
        >
          {avatarInitials}
        </Avatar>
      </Box>
    </Box>
  );

  return (
    <>
      <AppBar
        position="fixed"
        elevation={0}
        sx={{
          bgcolor: BRAND.surface,
          backdropFilter: "blur(12px)",
          borderBottom: `1px solid ${BRAND.surfaceBorder}`,
          boxShadow: "0 8px 28px rgba(8, 22, 43, 0.1)",
        }}
      >
        <Toolbar
          sx={{
            minHeight: { xs: 64, sm: 72 },
            px: { xs: 1.5, sm: 2.5, md: 3 },
            gap: 1.5,
          }}
        >
          <Box
            onClick={() => go("/home")}
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 1,
              cursor: "pointer",
              minWidth: 0,
              flex: "0 1 auto",
            }}
          >
            <Box
              component="img"
              src={LOGO_SRC}
              alt="LODIT"
              sx={{
                height: { xs: 36, sm: 42 },
                width: "auto",
                maxWidth: { xs: 120, sm: 150 },
                objectFit: "contain",
                display: "block",
              }}
            />
          </Box>

          <Box
            sx={{
              display: { xs: "none", md: "flex" },
              flex: 1,
              justifyContent: "center",
              gap: 0.75,
            }}
          >
            {NAV_ITEMS.map((item) => {
              const active = activeRoute === item.route;
              return (
                <Button
                  key={item.route}
                  startIcon={item.icon}
                  onClick={() => go(item.route)}
                  sx={{
                    textTransform: "none",
                    fontWeight: active ? 800 : 650,
                    color: active ? BRAND.gold : BRAND.navyDeep,
                    bgcolor: active ? "rgba(241,90,34,0.1)" : "transparent",
                    borderRadius: 999,
                    px: 2,
                    py: 1,
                    "&:hover": {
                      bgcolor: "rgba(241,90,34,0.08)",
                    },
                  }}
                >
                  {item.label}
                </Button>
              );
            })}
          </Box>

          <Box sx={{ display: "flex", ml: "auto", alignItems: "center", gap: 0.75 }}>
            {profileTrigger}
            <IconButton
              onClick={() => setMobileOpen(true)}
              sx={{
                display: { xs: "flex", md: "none" },
                color: BRAND.navyDeep,
                borderRadius: "12px",
              }}
              aria-label="Open menu"
            >
              <MenuIcon />
            </IconButton>
          </Box>
        </Toolbar>
      </AppBar>

      <Menu
        anchorEl={profileAnchor}
        open={Boolean(profileAnchor)}
        onClose={() => setProfileAnchor(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        transformOrigin={{ vertical: "top", horizontal: "right" }}
        PaperProps={{
          sx: {
            mt: 1,
            minWidth: 180,
            borderRadius: 2.5,
            border: `1px solid ${BRAND.surfaceBorder}`,
            boxShadow: "0 12px 28px rgba(8, 22, 43, 0.14)",
          },
        }}
      >
        <MenuItem
          onClick={handleLogout}
          sx={{
            gap: 1,
            fontWeight: 700,
            color: BRAND.navyDeep,
            py: 1.15,
            "&:hover": { color: BRAND.gold, bgcolor: "rgba(241,90,34,0.08)" },
          }}
        >
          <LogoutRounded fontSize="small" />
          Logout
        </MenuItem>
      </Menu>

      <Drawer
        anchor="right"
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        sx={{
          "& .MuiDrawer-paper": {
            width: { xs: "260px", sm: "300px" },
            marginRight: { xs: 2, sm: 3 },
            backgroundColor: "#f5f8fc",
            backgroundImage:
              "linear-gradient(135deg, rgba(240, 246, 252, 0.98) 0%, rgba(255, 255, 255, 0.98) 100%)",
            backdropFilter: "blur(20px)",
            borderLeft: `1px solid ${BRAND.surfaceBorder}`,
            boxShadow: "0 8px 32px rgba(26, 26, 26, 0.12)",
            height: "auto",
            maxHeight: {
              xs: "calc(100vh - 72px)",
              sm: "calc(100vh - 80px)",
            },
            top: { xs: "64px", sm: "72px" },
            overflowY: "auto",
            borderRadius: { xs: "16px 0 0 16px", sm: "18px 0 0 18px" },
          },
        }}
      >
        <Box sx={{ p: 2 }}>
          <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 1.5 }}>
            <Typography sx={{ fontWeight: 800, color: BRAND.navyDeep, fontSize: "1rem" }}>Menu</Typography>
            <IconButton onClick={() => setMobileOpen(false)} aria-label="Close menu" size="small">
              <Close />
            </IconButton>
          </Box>
          <Divider sx={{ mb: 1 }} />
          <List disablePadding>
            {NAV_ITEMS.map((item) => {
              const active = activeRoute === item.route;
              return (
                <ListItemButton
                  key={item.route}
                  onClick={() => go(item.route)}
                  selected={active}
                  sx={{
                    borderRadius: "12px",
                    mb: 0.5,
                    "&.Mui-selected": {
                      bgcolor: "rgba(241,90,34,0.1)",
                      color: BRAND.gold,
                    },
                  }}
                >
                  <ListItemIcon sx={{ minWidth: 40, color: active ? BRAND.gold : BRAND.navyDeep }}>
                    {item.icon}
                  </ListItemIcon>
                  <ListItemText
                    primary={item.label}
                    primaryTypographyProps={{ fontWeight: active ? 800 : 650 }}
                  />
                </ListItemButton>
              );
            })}
          </List>
          <Divider sx={{ my: 1.5 }} />
          <ListItemButton
            onClick={handleLogout}
            sx={{
              borderRadius: "12px",
              color: BRAND.navyDeep,
              fontWeight: 700,
              "&:hover": { color: BRAND.gold, bgcolor: "rgba(241,90,34,0.08)" },
            }}
          >
            <ListItemIcon sx={{ minWidth: 40, color: "inherit" }}>
              <LogoutRounded />
            </ListItemIcon>
            <ListItemText primary="Logout" primaryTypographyProps={{ fontWeight: 700 }} />
          </ListItemButton>
        </Box>
      </Drawer>
    </>
  );
}
