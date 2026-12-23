import React, { useEffect, useState } from "react";
import { Route, Routes, Navigate, useLocation } from "react-router-dom";
import { Box } from "@mui/material";
import BrandPageLoader from "./Util/BrandPageLoader";
import AdminHeader from "./AdminHeader";
import { readStoredPortalSession } from "../auth/portalAuth";
import { canOpenPath, homeForRole } from "../auth/roleAccess";
import { BRAND } from "./brand";
import Home from "../Pages/Home";
import Users from "./Users/UsersTable";
import Settings from "../Pages/Settings";
import FormsList from "./Forms/FormsList";
import FormBuilder from "./Forms/FormBuilder";
import FormFill from "./Forms/FormFill";
import FormDataPage from "./Forms/FormData";

function readStoredUser() {
  const session = readStoredPortalSession();
  return session?.user || null;
}

function PageRoutes() {
  const location = useLocation();
  const [user, setUser] = useState(() => readStoredUser());
  const home = homeForRole(user?.role);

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
        bgcolor: BRAND.page,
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
          display: "flex",
          flexDirection: "column",
          pt: location.pathname.startsWith("/home") ? { xs: 8, sm: 9 } : { xs: 9.5, sm: 10 },
          overflow: "hidden",
          boxSizing: "border-box",
        }}
      >
        {canOpenPath(user.role, location.pathname) ? (
          <Routes>
            <Route path="home" element={<Home />} />
            <Route path="forms" element={<FormsList />} />
            <Route path="forms/:id/edit" element={<FormBuilder />} />
            <Route path="forms/:id/fill" element={<FormFill />} />
            <Route path="forms/:id/data" element={<FormDataPage />} />
            <Route path="users" element={<Users />} />
            <Route path="settings" element={<Settings user={user} />} />
            <Route path="*" element={<Navigate to={home} replace />} />
          </Routes>
        ) : (
          <Navigate to={home} replace />
        )}
      </Box>
    </Box>
  );
}

export default PageRoutes;
