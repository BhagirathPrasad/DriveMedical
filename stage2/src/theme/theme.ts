"use client";

/**
 * theme.ts — Material UI Theme Configuration
 *
 * Uses a dark, premium design palette with custom typography.
 */

import { createTheme } from "@mui/material/styles";

const theme = createTheme({
  palette: {
    mode: "dark",
    primary: {
      main: "#6C63FF",
      light: "#9D97FF",
      dark: "#4A42D4",
    },
    secondary: {
      main: "#FF6B6B",
    },
    background: {
      default: "#0A0A1A",
      paper: "#12122A",
    },
    success: {
      main: "#4CAF50",
    },
    warning: {
      main: "#FF9800",
    },
    error: {
      main: "#FF6B6B",
    },
    info: {
      main: "#29B6F6",
    },
    text: {
      primary: "#E8E8F5",
      secondary: "#9090B0",
    },
    divider: "rgba(108, 99, 255, 0.15)",
  },
  typography: {
    fontFamily: "'Inter', 'Roboto', sans-serif",
    h4: { fontWeight: 700 },
    h5: { fontWeight: 700 },
    h6: { fontWeight: 600 },
    subtitle1: { fontWeight: 500 },
    body2: { color: "#9090B0" },
  },
  shape: {
    borderRadius: 12,
  },
  components: {
    MuiCard: {
      styleOverrides: {
        root: {
          backgroundImage: "none",
          border: "1px solid rgba(108, 99, 255, 0.12)",
          transition: "transform 0.2s ease, box-shadow 0.2s ease",
          "&:hover": {
            transform: "translateY(-2px)",
            boxShadow: "0 8px 32px rgba(108, 99, 255, 0.2)",
          },
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: {
          fontWeight: 600,
          fontSize: "0.7rem",
          letterSpacing: "0.5px",
        },
      },
    },
    MuiButton: {
      styleOverrides: {
        root: {
          textTransform: "none",
          fontWeight: 600,
          borderRadius: 8,
        },
        contained: {
          background: "linear-gradient(135deg, #6C63FF 0%, #9D97FF 100%)",
          "&:hover": {
            background: "linear-gradient(135deg, #4A42D4 0%, #6C63FF 100%)",
          },
        },
      },
    },
    MuiAppBar: {
      styleOverrides: {
        root: {
          backgroundImage: "none",
          backgroundColor: "rgba(18, 18, 42, 0.9)",
          backdropFilter: "blur(20px)",
          borderBottom: "1px solid rgba(108, 99, 255, 0.15)",
        },
      },
    },
    MuiTextField: {
      styleOverrides: {
        root: {
          "& .MuiOutlinedInput-root": {
            borderRadius: 8,
          },
        },
      },
    },
  },
});

export default theme;
