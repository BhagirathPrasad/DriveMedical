"use client";

/**
 * NotificationCard.tsx — Single notification display card
 *
 * Features:
 * - Type badge (colour coded: Placement=error, Result=warning, Event=info)
 * - Read/Unread visual distinction (opacity + left border glow)
 * - Relative timestamp display
 * - Toggle read/unread on click
 * - Priority score badge (shown in priority inbox mode)
 */

import React from "react";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import Chip from "@mui/material/Chip";
import Tooltip from "@mui/material/Tooltip";
import IconButton from "@mui/material/IconButton";
import DoneAllIcon from "@mui/icons-material/DoneAll";
import RadioButtonUncheckedIcon from "@mui/icons-material/RadioButtonUnchecked";
import AccessTimeIcon from "@mui/icons-material/AccessTime";
import WorkIcon from "@mui/icons-material/Work";
import SchoolIcon from "@mui/icons-material/School";
import EventIcon from "@mui/icons-material/Event";
import StarIcon from "@mui/icons-material/Star";
import type { Notification, NotificationType } from "@/lib/api";
import { getTypeColor, formatTimestamp, relativeTime } from "@/lib/notificationUtils";
import { logUserAction } from "@/middleware/logger";

// ─── Type icon map ────────────────────────────────────────────────────────────

const TYPE_ICON: Record<NotificationType, React.ReactElement> = {
  Placement: <WorkIcon fontSize="small" />,
  Result: <SchoolIcon fontSize="small" />,
  Event: <EventIcon fontSize="small" />,
};

// ─── Props ────────────────────────────────────────────────────────────────────

interface NotificationCardProps {
  notification: Notification & { priorityScore?: number; rank?: number };
  isRead: boolean;
  onToggleRead: (id: string) => void;
  showScore?: boolean;
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function NotificationCard({
  notification,
  isRead,
  onToggleRead,
  showScore = false,
}: NotificationCardProps) {
  const color = getTypeColor(notification.Type);

  const BORDER_COLORS: Record<string, string> = {
    error: "#FF6B6B",
    warning: "#FF9800",
    info: "#29B6F6",
  };
  const borderColor = BORDER_COLORS[color];

  function handleToggle(e: React.MouseEvent) {
    e.stopPropagation();
    logUserAction("NotificationCard", "TOGGLE_READ", {
      id: notification.ID,
      type: notification.Type,
      currentlyRead: isRead,
    });
    onToggleRead(notification.ID);
  }

  return (
    <Card
      id={`notification-${notification.ID}`}
      sx={{
        mb: 1.5,
        opacity: isRead ? 0.65 : 1,
        borderLeft: `3px solid ${isRead ? "transparent" : borderColor}`,
        background: isRead
          ? "rgba(18, 18, 42, 0.5)"
          : "rgba(18, 18, 42, 0.95)",
        transition: "all 0.25s ease",
        cursor: "default",
      }}
    >
      <CardContent sx={{ py: 1.5, px: 2, "&:last-child": { pb: 1.5 } }}>
        <Box sx={{ display: "flex", alignItems: "flex-start", gap: 1.5 }}>
          {/* Left: type icon circle */}
          <Box
            sx={{
              width: 38,
              height: 38,
              borderRadius: "50%",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
              mt: 0.2,
              bgcolor: `${color}.main`,
              opacity: isRead ? 0.5 : 1,
              "& svg": { color: "#fff" },
            }}
          >
            {TYPE_ICON[notification.Type]}
          </Box>

          {/* Middle: content */}
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Box sx={{ display: "flex", alignItems: "center", gap: 1, flexWrap: "wrap" }}>
              <Chip
                id={`chip-${notification.ID}`}
                label={notification.Type}
                color={color}
                size="small"
                variant={isRead ? "outlined" : "filled"}
              />
              {showScore && notification.priorityScore !== undefined && (
                <Chip
                  id={`score-chip-${notification.ID}`}
                  icon={<StarIcon style={{ fontSize: 12 }} />}
                  label={`Score: ${notification.priorityScore.toFixed(3)}`}
                  size="small"
                  variant="outlined"
                  color="primary"
                />
              )}
              {!isRead && (
                <Box
                  sx={{
                    width: 8,
                    height: 8,
                    borderRadius: "50%",
                    bgcolor: borderColor,
                    boxShadow: `0 0 6px ${borderColor}`,
                    flexShrink: 0,
                  }}
                />
              )}
            </Box>

            <Typography
              variant="subtitle1"
              sx={{
                mt: 0.5,
                fontWeight: isRead ? 400 : 600,
                color: isRead ? "text.secondary" : "text.primary",
                wordBreak: "break-word",
                textTransform: "capitalize",
              }}
            >
              {notification.Message}
            </Typography>

            <Box sx={{ display: "flex", alignItems: "center", gap: 0.5, mt: 0.5 }}>
              <AccessTimeIcon sx={{ fontSize: 13, color: "text.secondary" }} />
              <Tooltip title={formatTimestamp(notification.Timestamp)} arrow placement="top">
                <Typography variant="caption" color="text.secondary">
                  {relativeTime(notification.Timestamp)}
                </Typography>
              </Tooltip>
            </Box>
          </Box>

          {/* Right: read toggle */}
          <Tooltip title={isRead ? "Mark as unread" : "Mark as read"} arrow>
            <IconButton
              id={`toggle-read-${notification.ID}`}
              size="small"
              onClick={handleToggle}
              aria-label={isRead ? "Mark as unread" : "Mark as read"}
              sx={{
                flexShrink: 0,
                color: isRead ? "primary.main" : "text.secondary",
                "&:hover": { color: "primary.light" },
              }}
            >
              {isRead ? (
                <DoneAllIcon fontSize="small" />
              ) : (
                <RadioButtonUncheckedIcon fontSize="small" />
              )}
            </IconButton>
          </Tooltip>
        </Box>
      </CardContent>
    </Card>
  );
}
