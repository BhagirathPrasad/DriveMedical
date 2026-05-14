"use client";

/**
 * page.tsx — All Notifications Page (/)
 *
 * Features:
 * - Fetches all notifications from the API
 * - Filter by type (Placement, Result, Event)
 * - Client-side read/unread state (localStorage)
 * - Mark all as read
 * - Responsive grid layout
 * - Full logging middleware integration
 */

import React, { useEffect, useState, useCallback, useMemo } from "react";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import Button from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
import Alert from "@mui/material/Alert";
import Skeleton from "@mui/material/Skeleton";
import Divider from "@mui/material/Divider";
import Badge from "@mui/material/Badge";
import DoneAllIcon from "@mui/icons-material/DoneAll";
import RefreshIcon from "@mui/icons-material/Refresh";
import NotificationsNoneIcon from "@mui/icons-material/NotificationsNone";

import NotificationCard from "@/components/NotificationCard";
import FilterBar from "@/components/FilterBar";
import { fetchNotifications } from "@/lib/api";
import type { Notification, NotificationType } from "@/lib/api";
import { isRead, markAllRead, toggleRead } from "@/lib/readStore";
import { createLogger, logUserAction } from "@/middleware/logger";

const log = createLogger("AllNotificationsPage");

// ─── Skeleton loader ──────────────────────────────────────────────────────────

function NotificationSkeleton() {
  return (
    <Box sx={{ mb: 1.5 }}>
      <Skeleton variant="rounded" height={80} sx={{ borderRadius: 2, bgcolor: "rgba(255,255,255,0.04)" }} />
    </Box>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function AllNotificationsPage() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedType, setSelectedType] = useState<NotificationType | "">("");
  const [readState, setReadState] = useState<Record<string, boolean>>({});
  const [refreshTick, setRefreshTick] = useState(0);

  // Load notifications
  const loadNotifications = useCallback(async () => {
    log.info("Loading all notifications", { type: selectedType || "all" });
    setLoading(true);
    setError(null);
    try {
      const data = await fetchNotifications({
        notification_type: selectedType || undefined,
        limit: 100,
      });
      setNotifications(data.notifications ?? []);
      log.info("Notifications loaded", { count: data.notifications?.length ?? 0 });

      // Sync read state from localStorage
      const readMap: Record<string, boolean> = {};
      (data.notifications ?? []).forEach((n) => {
        readMap[n.ID] = isRead(n.ID);
      });
      setReadState(readMap);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to fetch notifications";
      log.error("Failed to load notifications", { error: message });
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [selectedType, refreshTick]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    log.info("AllNotificationsPage mounted");
    logUserAction("AllNotificationsPage", "PAGE_VIEW");
    loadNotifications();
  }, [loadNotifications]);

  // Filter counts
  const counts = useMemo(() => {
    const c: Record<string, number> = { Placement: 0, Result: 0, Event: 0 };
    notifications.forEach((n) => { c[n.Type] = (c[n.Type] ?? 0) + 1; });
    return c;
  }, [notifications]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !readState[n.ID]).length,
    [notifications, readState]
  );

  // Handlers
  function handleToggleRead(id: string) {
    const nowRead = toggleRead(id);
    setReadState((prev) => ({ ...prev, [id]: nowRead }));
  }

  function handleMarkAllRead() {
    const ids = notifications.map((n) => n.ID);
    logUserAction("AllNotificationsPage", "MARK_ALL_READ", { count: ids.length });
    markAllRead(ids);
    const newState: Record<string, boolean> = {};
    ids.forEach((id) => (newState[id] = true));
    setReadState((prev) => ({ ...prev, ...newState }));
  }

  function handleRefresh() {
    logUserAction("AllNotificationsPage", "MANUAL_REFRESH");
    setRefreshTick((t) => t + 1);
  }

  function handleTypeChange(type: NotificationType | "") {
    setSelectedType(type);
  }

  // ── Render ──────────────────────────────────────────────────────────────────

  return (
    <Box>
      {/* Header */}
      <Box sx={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", mb: 3, flexWrap: "wrap", gap: 2 }}>
        <Box>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
            <Typography variant="h4" component="h1" sx={{ fontWeight: 800 }}>
              All Notifications
            </Typography>
            {unreadCount > 0 && (
              <Badge
                badgeContent={unreadCount}
                color="primary"
                id="unread-count-badge"
                sx={{ "& .MuiBadge-badge": { fontSize: "0.75rem", fontWeight: 700 } }}
              />
            )}
          </Box>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            {loading
              ? "Loading..."
              : `${notifications.length} notifications • ${unreadCount} unread`}
          </Typography>
        </Box>

        <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
          <Button
            id="refresh-btn"
            startIcon={<RefreshIcon />}
            onClick={handleRefresh}
            variant="outlined"
            size="small"
            color="primary"
            disabled={loading}
          >
            Refresh
          </Button>
          {unreadCount > 0 && (
            <Button
              id="mark-all-read-btn"
              startIcon={<DoneAllIcon />}
              onClick={handleMarkAllRead}
              variant="contained"
              size="small"
              disabled={loading}
            >
              Mark all read
            </Button>
          )}
        </Box>
      </Box>

      {/* Filters */}
      <FilterBar
        selectedType={selectedType}
        onTypeChange={handleTypeChange}
        counts={counts}
        totalCount={notifications.length}
      />

      <Divider sx={{ mb: 3 }} />

      {/* Error state */}
      {error && (
        <Alert
          id="fetch-error-alert"
          severity="error"
          sx={{ mb: 3 }}
          action={
            <Button size="small" onClick={handleRefresh} color="inherit">
              Retry
            </Button>
          }
        >
          {error}
        </Alert>
      )}

      {/* Loading skeletons */}
      {loading && (
        <Box>
          {Array.from({ length: 6 }).map((_, i) => (
            <NotificationSkeleton key={i} />
          ))}
        </Box>
      )}

      {/* Empty state */}
      {!loading && !error && notifications.length === 0 && (
        <Box
          sx={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            py: 10,
            color: "text.secondary",
            gap: 2,
          }}
        >
          <NotificationsNoneIcon sx={{ fontSize: 64, opacity: 0.3 }} />
          <Typography variant="h6" sx={{ opacity: 0.5 }}>
            No notifications found
          </Typography>
          {selectedType && (
            <Button onClick={() => setSelectedType("")} variant="text" color="primary">
              Clear filter
            </Button>
          )}
        </Box>
      )}

      {/* Notification list */}
      {!loading && notifications.map((notif) => (
        <NotificationCard
          key={notif.ID}
          notification={notif}
          isRead={readState[notif.ID] ?? false}
          onToggleRead={handleToggleRead}
        />
      ))}

      {/* Footer count */}
      {!loading && notifications.length > 0 && (
        <Typography
          variant="caption"
          color="text.secondary"
          sx={{ display: "block", textAlign: "center", mt: 3 }}
        >
          Showing {notifications.length} notifications
        </Typography>
      )}
    </Box>
  );
}
