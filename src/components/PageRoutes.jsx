import React, { Suspense, lazy, useEffect, useState } from "react";
import { Route, Routes, Navigate, useLocation } from "react-router-dom";
import { Box } from "@mui/material";
import BrandPageLoader from "./Util/BrandPageLoader";
import AdminHeader from "./AdminHeader";
import { readStoredPortalSession } from "../auth/portalAuth";
import { canOpenPath, homeForRole } from "../auth/roleAccess";

const Home = lazy(() => import("../Pages/Home"));
const Settings = lazy(() => import("../Pages/Settings"));
const Support = lazy(() => import("../Pages/Support"));
const Mailbox = lazy(() => import("../Pages/Mailbox"));
const Finance = lazy(() => import("../Pages/Finance"));
const Operations = lazy(() => import("../Pages/Operations"));
const UsersTable = lazy(() => import("./Users/UsersTable"));
const DriverDetailPage = lazy(() => import("./Users/DriverDetailPage"));

function readStoredUser() {
  const session = readStoredPortalSession();
  return session?.user || null;
}

function PageFallback() {
  return <BrandPageLoader message="Loading page…" />;
}

function PageRoutes() {
  const location = useLocation();
  const [user, setUser] = useState(() => readStoredUser());
  const home = homeForRole(user?.role);
  const flushTop =
    location.pathname === "/support" ||
    location.pathname === "/operations" ||
    location.pathname === "/mailbox";
  const compactTop =
    location.pathname === "/home" ||
    location.pathname === "/users" ||
    location.pathname.startsWith("/users/") ||
    location.pathname === "/settings" ||
    location.pathname === "/finance";

  useEffect(() => {
    if (!user) {
      window.location.href = "/";
    }
  }, [user]);

  useEffect(() => {
    const onUserUpdated = (event) => {
      const next = event?.detail;
      if (next && typeof next === "object") {
        setUser(next);
      }
    };
    window.addEventListener("lodit:user-updated", onUserUpdated);
    return () => window.removeEventListener("lodit:user-updated", onUserUpdated);
  }, []);

  if (!user) {
    return <BrandPageLoader fullscreen message="Loading…" />;
  }

  return (
    <Box
      sx={{
        display: "flex",
        flexDirection: "column",
        height: "100dvh",
        width: "100%",
        maxWidth: "100%",
        overflow: "hidden",
        bgcolor: "#F7F9FC",
        boxSizing: "border-box",
      }}
    >
      <AdminHeader setUser={setUser} />
      <Box
        component="main"
        sx={{
          flexGrow: 1,
          minHeight: 0,
          minWidth: 0,
          width: "100%",
          maxWidth: "100%",
          display: "flex",
          flexDirection: "column",
          px: 0,
          pt: flushTop ? { xs: 8, sm: 9 } : compactTop ? { xs: 9.5, sm: 10 } : { xs: 11, sm: 12 },
          pb: 0,
          overflow: "hidden",
          boxSizing: "border-box",
        }}
      >
        {canOpenPath(user.role, location.pathname) ? (
          <Suspense fallback={<PageFallback />}>
            <Routes>
              <Route path="home" element={<Home />} />
              <Route path="support" element={<Support />} />
              <Route path="mailbox" element={<Mailbox />} />
              <Route path="operations" element={<Operations />} />
              <Route path="finance" element={<Finance />} />
              <Route path="users/create" element={<Navigate to="/users" replace />} />
              <Route path="users/drivers/:id" element={<DriverDetailPage />} />
              <Route path="users" element={<UsersTable />} />
              <Route path="settings" element={<Settings user={user} />} />
              <Route path="dashboard" element={<Navigate to={home} replace />} />
              <Route path="*" element={<Navigate to={home} replace />} />
            </Routes>
          </Suspense>
        ) : (
          <Navigate to={home} replace />
        )}
      </Box>
    </Box>
  );
}

export default PageRoutes;
