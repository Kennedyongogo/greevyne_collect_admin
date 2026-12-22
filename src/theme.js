import { createTheme } from "@mui/material/styles";

const theme = createTheme({
  palette: {
    primary: {
      main: "#0B1F3A",
      light: "#16325A",
      dark: "#061428",
    },
    secondary: {
      main: "#F15A22",
      light: "#FF7A45",
      dark: "#C84412",
    },
    info: {
      main: "#16325A",
      light: "#2B4C7E",
      dark: "#0B1F3A",
    },
    /*
     * NOTE: keep real color values here (no CSS variables). MUI feeds these
     * through color utilities like alpha()/darken(), which throw on var()
     * strings. Dark-mode adjustments for MUI defaults live in index.css.
     */
    background: {
      default: "#FFFFFF",
      paper: "#F7F9FC",
      dark: "#061428",
    },
    text: {
      primary: "#0B1F3A",
      secondary: "rgba(11, 31, 58, 0.72)",
    },
    // Keep success color aligned with LODIT navy
    success: {
      main: "#0B1F3A",
      light: "#16325A",
      dark: "#061428",
    },
  },
  typography: {
    fontFamily: '"Inter", system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
    h1: {
      fontWeight: 500,
    },
    button: {
      textTransform: "none",
    },
  },
});

export default theme;
