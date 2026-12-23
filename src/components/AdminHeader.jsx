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
  AssignmentRounded,
  Close,
  HomeRounded,
  LogoutRounded,
  Menu as MenuIcon,
  PeopleAltRounded,
  SettingsRounded,
} from "@mui/icons-material";
import { useLocation, useNavigate } from "react-router-dom";
import { clearPortalSession, getPortalUser } from "../auth/portalAuth";
import { BRAND, initialsFromName } from "./brand";

const LOGO_SRC = "/logo.svg";
const ACTIVE_BG = "rgba(31, 107, 92, 0.1)";
const HOVER_BG = "rgba(31, 107, 92, 0.08)";

const NAV_ITEMS = [
  { label: "Home", icon: <HomeRounded />, route: "/home" },
  { label: "Forms", icon: <AssignmentRounded />, route: "/forms" },
  { label: "Users", icon: <PeopleAltRounded />, route: "/users" },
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
    const onUserUpdated = (event) => {
      const next = event?.detail && typeof event.detail === "object" ? event.detail : getPortalUser();
      if (!next) return;
      setAuthUser(next);
      setUser?.(next);
    };
    window.addEventListener("lodit:user-updated", onUserUpdated);
    return () => window.removeEventListener("lodit:user-updated", onUserUpdated);
  }, [setUser]);

  const displayName = authUser?.name || "Admin";

  const activeRoute = useMemo(() => {
    const path = location.pathname || "/";
    return NAV_ITEMS.find((item) => path.startsWith(item.route))?.route || "/home";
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

  return (
    <>
      <AppBar
        position="fixed"
        elevation={0}
        sx={{
          bgcolor: "rgba(246, 249, 247, 0.96)",
          backdropFilter: "blur(12px)",
          borderBottom: `1px solid ${BRAND.border}`,
          boxShadow: "0 8px 28px rgba(10, 44, 45, 0.08)",
        }}
      >
        <Toolbar sx={{ minHeight: { xs: 64, sm: 72 }, px: { xs: 1.5, sm: 2.5, md: 3 }, gap: 1.5 }}>
          <Box onClick={() => go("/home")} sx={{ display: "flex", alignItems: "center", cursor: "pointer", minWidth: 0 }}>
            <Box
              component="img"
              src={LOGO_SRC}
              alt="Greevyne Collect"
              sx={{ height: { xs: 36, sm: 42 }, width: "auto", maxWidth: { xs: 168, sm: 196 }, objectFit: "contain", display: "block" }}
            />
          </Box>

          <Box sx={{ display: { xs: "none", md: "flex" }, flex: 1, justifyContent: "center", gap: 0.75 }}>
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
                    color: active ? BRAND.green : BRAND.teal,
                    bgcolor: active ? ACTIVE_BG : "transparent",
                    borderRadius: 999,
                    px: 2,
                    py: 1,
                    "&:hover": { bgcolor: HOVER_BG },
                  }}
                >
                  {item.label}
                </Button>
              );
            })}
          </Box>

          <Box sx={{ display: "flex", ml: "auto", alignItems: "center", gap: 0.75 }}>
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
                px: 0.75,
                py: 0.5,
                borderRadius: 999,
                "&:hover": { bgcolor: HOVER_BG },
                "&:focus-visible": { outline: `2px solid ${BRAND.green}`, outlineOffset: 2 },
              }}
            >
              <Typography
                sx={{
                  fontWeight: 700,
                  color: BRAND.teal,
                  fontSize: { xs: "0.82rem", sm: "0.9rem" },
                  maxWidth: { sm: 140, md: 160 },
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  display: { xs: "none", sm: "block" },
                }}
              >
                {displayName}
              </Typography>
              <Box sx={{ p: "2px", borderRadius: "50%", background: `linear-gradient(135deg, ${BRAND.green} 0%, ${BRAND.amber} 100%)` }}>
                <Avatar
                  alt={displayName}
                  sx={{
                    width: { xs: 36, sm: 40 },
                    height: { xs: 36, sm: 40 },
                    bgcolor: BRAND.teal,
                    color: "#fff",
                    fontWeight: 800,
                    fontSize: "0.85rem",
                    border: "2px solid #fff",
                  }}
                >
                  {initialsFromName(displayName)}
                </Avatar>
              </Box>
            </Box>
            <IconButton
              onClick={() => setMobileOpen(true)}
              sx={{ display: { xs: "flex", md: "none" }, color: BRAND.teal, borderRadius: "12px" }}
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
          sx: { mt: 1, minWidth: 200, borderRadius: 2.5, border: `1px solid ${BRAND.border}`, boxShadow: "0 12px 28px rgba(10, 44, 45, 0.14)" },
        }}
      >
        <Box sx={{ px: 2, py: 1 }}>
          <Typography sx={{ fontWeight: 800, color: BRAND.teal, fontSize: "0.9rem" }}>{displayName}</Typography>
          <Typography sx={{ color: BRAND.textMuted, fontSize: "0.8rem" }}>{authUser?.email}</Typography>
        </Box>
        <Divider />
        <MenuItem onClick={() => go("/settings")} sx={{ gap: 1, fontWeight: 700, color: BRAND.teal, py: 1.15, "&:hover": { bgcolor: HOVER_BG } }}>
          <SettingsRounded fontSize="small" />
          Settings
        </MenuItem>
        <MenuItem onClick={handleLogout} sx={{ gap: 1, fontWeight: 700, color: BRAND.teal, py: 1.15, "&:hover": { color: BRAND.green, bgcolor: HOVER_BG } }}>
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
            bgcolor: BRAND.cream,
            borderLeft: `1px solid ${BRAND.border}`,
            boxShadow: "0 8px 32px rgba(10, 44, 45, 0.12)",
            height: "auto",
            top: { xs: "64px", sm: "72px" },
            borderRadius: { xs: "16px 0 0 16px", sm: "18px 0 0 18px" },
          },
        }}
      >
        <Box sx={{ p: 2 }}>
          <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 1.5 }}>
            <Typography sx={{ fontWeight: 800, color: BRAND.teal, fontSize: "1rem" }}>Menu</Typography>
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
                  sx={{ borderRadius: "12px", mb: 0.5, "&.Mui-selected": { bgcolor: ACTIVE_BG, color: BRAND.green } }}
                >
                  <ListItemIcon sx={{ minWidth: 40, color: active ? BRAND.green : BRAND.teal }}>{item.icon}</ListItemIcon>
                  <ListItemText primary={item.label} primaryTypographyProps={{ fontWeight: active ? 800 : 650 }} />
                </ListItemButton>
              );
            })}
          </List>
          <Divider sx={{ my: 1.5 }} />
          <ListItemButton onClick={handleLogout} sx={{ borderRadius: "12px", color: BRAND.teal, "&:hover": { color: BRAND.green, bgcolor: HOVER_BG } }}>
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
