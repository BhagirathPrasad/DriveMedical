"use client";

/**
 * FilterBar.tsx — Notification type filter and count display
 */

import React from "react";
import Box from "@mui/material/Box";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import ToggleButton from "@mui/material/ToggleButton";
import Typography from "@mui/material/Typography";
import WorkIcon from "@mui/icons-material/Work";
import SchoolIcon from "@mui/icons-material/School";
import EventIcon from "@mui/icons-material/Event";
import AllInclusiveIcon from "@mui/icons-material/AllInclusive";
import type { NotificationType } from "@/lib/api";
import { logUserAction } from "@/middleware/logger";

interface FilterBarProps {
  selectedType: NotificationType | "";
  onTypeChange: (type: NotificationType | "") => void;
  counts?: Record<string, number>;
  totalCount?: number;
}

const FILTER_OPTIONS: {
  value: NotificationType | "";
  label: string;
  icon: React.ReactElement;
  color: string;
}[] = [
  { value: "", label: "All", icon: <AllInclusiveIcon fontSize="small" />, color: "#6C63FF" },
  { value: "Placement", label: "Placement", icon: <WorkIcon fontSize="small" />, color: "#FF6B6B" },
  { value: "Result", label: "Result", icon: <SchoolIcon fontSize="small" />, color: "#FF9800" },
  { value: "Event", label: "Event", icon: <EventIcon fontSize="small" />, color: "#29B6F6" },
];

export default function FilterBar({
  selectedType,
  onTypeChange,
  counts,
  totalCount,
}: FilterBarProps) {
  function handleChange(
    _: React.MouseEvent<HTMLElement>,
    newType: NotificationType | "" | null
  ) {
    if (newType === null) return; // keep at least one selected
    logUserAction("FilterBar", "FILTER_CHANGE", {
      from: selectedType || "all",
      to: newType || "all",
    });
    onTypeChange(newType);
  }

  return (
    <Box
      sx={{
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        gap: 2,
        mb: 3,
      }}
    >
      <ToggleButtonGroup
        id="notification-type-filter"
        value={selectedType}
        exclusive
        onChange={handleChange}
        aria-label="notification type filter"
        size="small"
        sx={{
          flexWrap: "wrap",
          gap: 0.5,
          "& .MuiToggleButtonGroup-grouped": {
            border: "1px solid rgba(108,99,255,0.3) !important",
            borderRadius: "8px !important",
            mx: 0.25,
          },
        }}
      >
        {FILTER_OPTIONS.map((opt) => (
          <ToggleButton
            key={opt.value}
            value={opt.value}
            id={`filter-${opt.value || "all"}`}
            aria-label={`Filter by ${opt.label}`}
            sx={{
              display: "flex",
              gap: 0.75,
              px: 1.5,
              py: 0.75,
              fontSize: "0.8rem",
              fontWeight: 600,
              color: "text.secondary",
              "&.Mui-selected": {
                color: opt.color,
                bgcolor: `${opt.color}22`,
                borderColor: `${opt.color}66 !important`,
              },
              "&:hover": {
                bgcolor: `${opt.color}11`,
              },
            }}
          >
            {opt.icon}
            {opt.label}
            {counts && (
              <Box
                component="span"
                sx={{
                  ml: 0.25,
                  fontSize: "0.7rem",
                  bgcolor: "rgba(255,255,255,0.08)",
                  borderRadius: "10px",
                  px: 0.75,
                  py: 0.1,
                }}
              >
                {opt.value === "" ? (totalCount ?? 0) : (counts[opt.value] ?? 0)}
              </Box>
            )}
          </ToggleButton>
        ))}
      </ToggleButtonGroup>

      {selectedType && (
        <Typography variant="caption" color="text.secondary">
          Showing{" "}
          <strong style={{ color: "#9D97FF" }}>{selectedType}</strong> notifications
        </Typography>
      )}
    </Box>
  );
}
