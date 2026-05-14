"use client";

/**
 * Navbar.tsx — Application Navigation Bar
 */

import React from "react";
import AppBar from "@mui/material/AppBar";
import Toolbar from "@mui/material/Toolbar";
import Typography from "@mui/material/Typography";
import Button from "@mui/material/Button";
import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import NotificationsIcon from "@mui/icons-material/Notifications";
import StarIcon from "@mui/icons-material/Star";
import MenuIcon from "@mui/icons-material/Menu";
import Drawer from "@mui/material/Drawer";
import List from "@mui/material/List";
import ListItem from "@mui/material/ListItem";
import ListItemButton from "@mui/material/ListItemButton";
import ListItemIcon from "@mui/material/ListItemIcon";
import ListItemText from "@mui/material/ListItemText";
import useMediaQuery from "@mui/material/useMediaQuery";
import { useTheme } from "@mui/material/styles";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { logUserAction } from "@/middleware/logger";

const NAV_ITEMS = [
  {
    label: "All Notifications",
    href: "/",
    icon: <NotificationsIcon />,
  },
  {
    label: "Priority Inbox",
    href: "/priority",
    icon: <StarIcon />,
  },
];

export default function Navbar() {
  const pathname = usePathname();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("md"));
  const [drawerOpen, setDrawerOpen] = React.useState(false);

  const handleNavClick = (label: string, href: string) => {
    logUserAction("Navbar", "NAVIGATE", { label, href, from: pathname });
  };

  const drawer = (
    <Box
      sx={{
        width: 260,
        pt: 2,
        background: "linear-gradient(180deg, #12122A 0%, #0A0A1A 100%)",
        height: "100%",
      }}
    >
      <Box sx={{ px: 2, pb: 2, display: "flex", alignItems: "center", gap: 1 }}>
        <NotificationsIcon sx={{ color: "primary.main" }} />
        <Typography variant="h6" sx={{ fontWeight: 700, color: "primary.main" }}>
          CampusNotify
        </Typography>
      </Box>
      <List>
        {NAV_ITEMS.map((item) => (
          <ListItem key={item.href} disablePadding>
            <ListItemButton
              component={Link}
              href={item.href}
              selected={pathname === item.href}
              onClick={() => {
                handleNavClick(item.label, item.href);
                setDrawerOpen(false);
              }}
              sx={{
                mx: 1,
                borderRadius: 2,
                mb: 0.5,
                "&.Mui-selected": {
                  background: "rgba(108, 99, 255, 0.2)",
                  "& .MuiListItemIcon-root": { color: "primary.main" },
                  "& .MuiListItemText-primary": { color: "primary.main", fontWeight: 700 },
                },
              }}
            >
              <ListItemIcon sx={{ minWidth: 36, color: "text.secondary" }}>
                {item.icon}
              </ListItemIcon>
              <ListItemText primary={item.label} />
            </ListItemButton>
          </ListItem>
        ))}
      </List>
    </Box>
  );

  return (
    <>
      <AppBar position="sticky" elevation={0}>
        <Toolbar sx={{ gap: 1 }}>
          {isMobile && (
            <IconButton
              id="navbar-menu-btn"
              edge="start"
              color="inherit"
              aria-label="open drawer"
              onClick={() => setDrawerOpen(true)}
            >
              <MenuIcon />
            </IconButton>
          )}

          <Box sx={{ display: "flex", alignItems: "center", gap: 1, flexGrow: 1 }}>
            <NotificationsIcon sx={{ color: "primary.main" }} />
            <Typography
              variant="h6"
              component={Link}
              href="/"
              sx={{
                fontWeight: 800,
                textDecoration: "none",
                background: "linear-gradient(90deg, #6C63FF, #9D97FF)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
              }}
            >
              CampusNotify
            </Typography>
          </Box>

          {!isMobile && (
            <Box sx={{ display: "flex", gap: 1 }}>
              {NAV_ITEMS.map((item) => (
                <Button
                  key={item.href}
                  id={`nav-${item.label.toLowerCase().replace(/\s+/g, "-")}`}
                  component={Link}
                  href={item.href}
                  startIcon={item.icon}
                  variant={pathname === item.href ? "contained" : "text"}
                  color="primary"
                  onClick={() => handleNavClick(item.label, item.href)}
                  sx={{
                    color: pathname === item.href ? undefined : "text.secondary",
                  }}
                >
                  {item.label}
                </Button>
              ))}
            </Box>
          )}
        </Toolbar>
      </AppBar>

      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        slotProps={{ paper: { sx: { backgroundColor: "transparent" } } }}
      >
        {drawer}
      </Drawer>
    </>
  );
}
