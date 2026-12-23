import { createTheme } from "@mui/material/styles";

const theme = createTheme({
  palette: {
    primary: {
      main: "#1F6B5C",
      light: "#3D8A80",
      dark: "#18574B",
    },
    secondary: {
      main: "#E0A106",
      light: "#F0BE3F",
      dark: "#B58205",
    },
    info: {
      main: "#2F6F6A",
      light: "#4F8E88",
      dark: "#0F3D3E",
    },
    /*
     * NOTE: keep real color values here (no CSS variables). MUI feeds these
     * through color utilities like alpha()/darken(), which throw on var()
     * strings. Dark-mode adjustments for MUI defaults live in index.css.
     */
    background: {
      default: "#FFFFFF",
      paper: "#FFFFFF",
      dark: "#0A2C2D",
    },
    text: {
      primary: "#0F3D3E",
      secondary: "rgba(15, 61, 62, 0.72)",
    },
    success: {
      main: "#1F6B5C",
      light: "#3D8A80",
      dark: "#18574B",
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
