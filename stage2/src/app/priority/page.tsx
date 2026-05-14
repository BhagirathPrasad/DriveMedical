"use client";

/**
 * priority/page.tsx — Priority Inbox Page (/priority)
 *
 * Features:
 * - Top-N selector (10 / 15 / 20)
 * - Filter by notification type
 * - Priority score and rank displayed on each card
 * - Min-heap algorithm for efficient top-N selection
 * - Read/unread state (localStorage)
 * - Full logging middleware integration
 */

import React, { useEffect, useState, useCallback, useMemo } from "react";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import Button from "@mui/material/Button";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import ToggleButton from "@mui/material/ToggleButton";
import CircularProgress from "@mui/material/CircularProgress";
import Alert from "@mui/material/Alert";
import Skeleton from "@mui/material/Skeleton";
import Divider from "@mui/material/Divider";
import Paper from "@mui/material/Paper";
import Chip from "@mui/material/Chip";
import StarIcon from "@mui/icons-material/Star";
import RefreshIcon from "@mui/icons-material/Refresh";
import TuneIcon from "@mui/icons-material/Tune";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import Tooltip from "@mui/material/Tooltip";

import NotificationCard from "@/components/NotificationCard";
import FilterBar from "@/components/FilterBar";
import { fetchNotifications } from "@/lib/api";
import type { Notification, NotificationType } from "@/lib/api";
import { getTopN, type ScoredNotification } from "@/lib/notificationUtils";
import { isRead, toggleRead, markAllRead } from "@/lib/readStore";
import { createLogger, logUserAction } from "@/middleware/logger";

const log = createLogger("PriorityInboxPage");

const TOP_N_OPTIONS = [10, 15, 20];

function PrioritySkeleton() {
  return (
    <Box sx={{ mb: 1.5 }}>
      <Skeleton variant="rounded" height={90} sx={{ borderRadius: 2, bgcolor: "rgba(255,255,255,0.04)" }} />
    </Box>
  );
}

export default function PriorityInboxPage() {
  const [allNotifications, setAllNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [topN, setTopN] = useState<number>(10);
  const [selectedType, setSelectedType] = useState<NotificationType | "">("");
  const [readState, setReadState] = useState<Record<string, boolean>>({});
  const [refreshTick, setRefreshTick] = useState(0);

  // Fetch ALL notifications (we do scoring client-side)
  const loadNotifications = useCallback(async () => {
    log.info("Loading notifications for priority inbox", { topN });
    setLoading(true);
    setError(null);
    try {
      const data = await fetchNotifications({ limit: 200 });
      setAllNotifications(data.notifications ?? []);
      log.info("Notifications fetched for priority scoring", {
        count: data.notifications?.length ?? 0,
      });

      const readMap: Record<string, boolean> = {};
      (data.notifications ?? []).forEach((n) => {
        readMap[n.ID] = isRead(n.ID);
      });
      setReadState(readMap);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to fetch";
      log.error("Priority inbox fetch failed", { error: message });
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [refreshTick]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    log.info("PriorityInboxPage mounted");
    logUserAction("PriorityInboxPage", "PAGE_VIEW");
    loadNotifications();
  }, [loadNotifications]);

  // Apply type filter, then compute top-N
  const priorityNotifications = useMemo<ScoredNotification[]>(() => {
    const filtered = selectedType
      ? allNotifications.filter((n) => n.Type === selectedType)
      : allNotifications;

    const result = getTopN(filtered, topN);
    log.info("Priority inbox computed", {
      topN,
      filter: selectedType || "all",
      result: result.length,
    });
    return result;
  }, [allNotifications, topN, selectedType]);

  // Counts for filter bar (from all notifications)
  const counts = useMemo(() => {
    const c: Record<string, number> = { Placement: 0, Result: 0, Event: 0 };
    allNotifications.forEach((n) => { c[n.Type] = (c[n.Type] ?? 0) + 1; });
    return c;
  }, [allNotifications]);

  function handleTopNChange(
    _: React.MouseEvent<HTMLElement>,
    newN: number | null
  ) {
    if (newN === null) return;
    logUserAction("PriorityInboxPage", "CHANGE_TOP_N", { from: topN, to: newN });
    log.info("Top-N changed", { from: topN, to: newN });
    setTopN(newN);
  }

  function handleTypeChange(type: NotificationType | "") {
    logUserAction("PriorityInboxPage", "FILTER_CHANGE", { type: type || "all" });
    setSelectedType(type);
  }

  function handleToggleRead(id: string) {
    const nowRead = toggleRead(id);
    setReadState((prev) => ({ ...prev, [id]: nowRead }));
  }

  function handleRefresh() {
    logUserAction("PriorityInboxPage", "MANUAL_REFRESH");
    setRefreshTick((t) => t + 1);
  }

  // ── Render ──────────────────────────────────────────────────────────────────

  return (
    <Box>
      {/* Header */}
      <Box sx={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", mb: 3, flexWrap: "wrap", gap: 2 }}>
        <Box>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
            <StarIcon sx={{ color: "#FFD700", fontSize: 30 }} />
            <Typography variant="h4" component="h1" sx={{ fontWeight: 800 }}>
              Priority Inbox
            </Typography>
          </Box>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            Top-ranked notifications by type priority and recency
          </Typography>
        </Box>
        <Button
          id="priority-refresh-btn"
          startIcon={<RefreshIcon />}
          onClick={handleRefresh}
          variant="outlined"
          size="small"
          color="primary"
          disabled={loading}
        >
          Refresh
        </Button>
      </Box>

      {/* Top-N selector */}
      <Paper
        sx={{
          p: 2,
          mb: 3,
          background: "rgba(108, 99, 255, 0.06)",
          border: "1px solid rgba(108, 99, 255, 0.2)",
          borderRadius: 2,
        }}
      >
        <Box sx={{ display: "flex", alignItems: "center", gap: 2, flexWrap: "wrap" }}>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            <TuneIcon sx={{ color: "primary.main", fontSize: 20 }} />
            <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
              Show top
            </Typography>
          </Box>

          <ToggleButtonGroup
            id="top-n-selector"
            value={topN}
            exclusive
            onChange={handleTopNChange}
            size="small"
            aria-label="select top N notifications"
            sx={{
              "& .MuiToggleButtonGroup-grouped": {
                border: "1px solid rgba(108,99,255,0.3) !important",
                borderRadius: "8px !important",
                mx: 0.25,
                minWidth: 48,
                fontWeight: 700,
                "&.Mui-selected": {
                  background: "rgba(108,99,255,0.25)",
                  color: "primary.light",
                  borderColor: "primary.main !important",
                },
              },
            }}
          >
            {TOP_N_OPTIONS.map((n) => (
              <ToggleButton
                key={n}
                value={n}
                id={`top-n-${n}`}
                aria-label={`Show top ${n}`}
              >
                {n}
              </ToggleButton>
            ))}
          </ToggleButtonGroup>

          <Typography variant="caption" color="text.secondary">
            notifications
          </Typography>

          <Tooltip
            title="Priority = Type Weight (Placement=3, Result=2, Event=1) × e^(−0.1 × ageInHours)"
            arrow
            placement="top"
          >
            <Box sx={{ display: "flex", alignItems: "center", gap: 0.5, color: "text.secondary", cursor: "help", ml: "auto" }}>
              <InfoOutlinedIcon sx={{ fontSize: 16 }} />
              <Typography variant="caption">How is priority calculated?</Typography>
            </Box>
          </Tooltip>
        </Box>
      </Paper>

      {/* Filter */}
      <FilterBar
        selectedType={selectedType}
        onTypeChange={handleTypeChange}
        counts={counts}
        totalCount={allNotifications.length}
      />

      {/* Legend chips */}
      <Box sx={{ display: "flex", gap: 1, mb: 2, flexWrap: "wrap" }}>
        {[
          { label: "Placement — Weight 3", color: "error" as const },
          { label: "Result — Weight 2", color: "warning" as const },
          { label: "Event — Weight 1", color: "info" as const },
        ].map((item) => (
          <Chip
            key={item.label}
            label={item.label}
            color={item.color}
            size="small"
            variant="outlined"
            sx={{ fontSize: "0.7rem" }}
          />
        ))}
      </Box>

      <Divider sx={{ mb: 3 }} />

      {/* Error */}
      {error && (
        <Alert
          id="priority-error-alert"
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

      {/* Loading */}
      {loading && (
        <Box>
          {Array.from({ length: topN > 10 ? 10 : topN }).map((_, i) => (
            <PrioritySkeleton key={i} />
          ))}
        </Box>
      )}

      {/* Results */}
      {!loading && !error && (
        <>
          {priorityNotifications.length === 0 ? (
            <Box sx={{ textAlign: "center", py: 8, color: "text.secondary" }}>
              <StarIcon sx={{ fontSize: 64, opacity: 0.2 }} />
              <Typography variant="h6" sx={{ opacity: 0.4, mt: 1 }}>
                No notifications match the current filter
              </Typography>
            </Box>
          ) : (
            priorityNotifications.map((notif) => (
              <Box key={notif.ID} sx={{ position: "relative" }}>
                {/* Rank badge */}
                <Box
                  sx={{
                    position: "absolute",
                    top: 12,
                    left: -28,
                    width: 22,
                    height: 22,
                    borderRadius: "50%",
                    bgcolor: "primary.dark",
                    display: { xs: "none", md: "flex" },
                    alignItems: "center",
                    justifyContent: "center",
                    zIndex: 1,
                  }}
                >
                  <Typography variant="caption" sx={{ fontWeight: 800, fontSize: "0.65rem", color: "#fff" }}>
                    #{notif.rank}
                  </Typography>
                </Box>
                <NotificationCard
                  notification={notif}
                  isRead={readState[notif.ID] ?? false}
                  onToggleRead={handleToggleRead}
                  showScore={true}
                />
              </Box>
            ))
          )}

          {priorityNotifications.length > 0 && (
            <Typography
              variant="caption"
              color="text.secondary"
              sx={{ display: "block", textAlign: "center", mt: 3 }}
            >
              Showing top {priorityNotifications.length} of{" "}
              {selectedType
                ? allNotifications.filter((n) => n.Type === selectedType).length
                : allNotifications.length}{" "}
              {selectedType ? selectedType.toLowerCase() : ""} notifications
            </Typography>
          )}
        </>
      )}
    </Box>
  );
}
