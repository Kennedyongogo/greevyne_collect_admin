import { Box, Typography } from "@mui/material";
import { getPortalUser } from "../auth/portalAuth";
import { BRAND, pageShellSx } from "../components/brand";

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export default function Home() {
  const user = getPortalUser();

  return (
    <Box sx={{ ...pageShellSx, py: 0, pb: { xs: 2, sm: 3 } }}>
      <Box
        sx={{
          mx: { xs: -2, sm: -3, md: -4 },
          px: { xs: 2, sm: 3, md: 4 },
          py: { xs: 1.25, sm: 1.5 },
          mb: 3,
          color: "#fff",
          bgcolor: BRAND.teal,
        }}
      >
        <Typography sx={{ fontSize: { xs: "1.1rem", sm: "1.3rem" }, fontWeight: 800, lineHeight: 1.3 }}>
          {greeting()}, {user?.name?.split(" ")[0] || "Admin"}
        </Typography>
        <Typography sx={{ opacity: 0.82, mt: 0.25, fontSize: { xs: "0.82rem", sm: "0.9rem" } }}>
          Here is an overview of the Greevyne Collect team gathering field data.
        </Typography>
      </Box>
    </Box>
  );
}
