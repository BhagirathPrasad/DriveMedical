/**
 * notificationUtils.ts — Priority scoring and sorting utilities
 *
 * Used by both the All Notifications and Priority Inbox pages.
 */

import { createLogger } from "@/middleware/logger";
import type { Notification, NotificationType } from "@/lib/api";

const log = createLogger("NotificationUtils");

// ─── Types ────────────────────────────────────────────────────────────────────

export interface ScoredNotification extends Notification {
  priorityScore: number;
  rank: number;
}

// ─── Constants ────────────────────────────────────────────────────────────────

const TYPE_WEIGHT: Record<NotificationType, number> = {
  Placement: 3,
  Result: 2,
  Event: 1,
};

const LAMBDA = 0.1; // Exponential decay constant

// ─── Priority Score ───────────────────────────────────────────────────────────

/**
 * Compute priority score = typeWeight × e^(-λ × ageInHours)
 */
export function computePriorityScore(notification: Notification): number {
  const weight = TYPE_WEIGHT[notification.Type] ?? 1;
  const ageMs = Date.now() - new Date(notification.Timestamp).getTime();
  const ageHours = Math.max(0, ageMs / (1000 * 60 * 60));
  const recencyFactor = Math.exp(-LAMBDA * ageHours);
  return weight * recencyFactor;
}

// ─── Min-Heap for top-N ───────────────────────────────────────────────────────

class MinHeap<T extends { priorityScore: number }> {
  private heap: T[] = [];
  private readonly cap: number;

  constructor(cap: number) {
    this.cap = cap;
  }

  private parent = (i: number) => Math.floor((i - 1) / 2);
  private left = (i: number) => 2 * i + 1;
  private right = (i: number) => 2 * i + 2;

  private swap(a: number, b: number) {
    [this.heap[a], this.heap[b]] = [this.heap[b], this.heap[a]];
  }

  private bubbleUp(i: number) {
    while (i > 0 && this.heap[i].priorityScore < this.heap[this.parent(i)].priorityScore) {
      this.swap(i, this.parent(i));
      i = this.parent(i);
    }
  }

  private bubbleDown(i: number) {
    const n = this.heap.length;
    let s = i;
    if (this.left(i) < n && this.heap[this.left(i)].priorityScore < this.heap[s].priorityScore) s = this.left(i);
    if (this.right(i) < n && this.heap[this.right(i)].priorityScore < this.heap[s].priorityScore) s = this.right(i);
    if (s !== i) { this.swap(i, s); this.bubbleDown(s); }
  }

  push(item: T) {
    if (this.heap.length < this.cap) {
      this.heap.push(item);
      this.bubbleUp(this.heap.length - 1);
    } else if (item.priorityScore > this.heap[0].priorityScore) {
      this.heap[0] = item;
      this.bubbleDown(0);
    }
  }

  extractSorted(): T[] {
    return [...this.heap].sort((a, b) => b.priorityScore - a.priorityScore);
  }
}

// ─── Public Functions ─────────────────────────────────────────────────────────

/**
 * Returns top-N notifications sorted by priority score descending.
 */
export function getTopN(
  notifications: Notification[],
  n: number
): ScoredNotification[] {
  log.info("Computing top-N priority inbox", { n, total: notifications.length });

  const heap = new MinHeap<ScoredNotification>(n);

  for (const notif of notifications) {
    const score = computePriorityScore(notif);
    heap.push({ ...notif, priorityScore: score, rank: 0 });
  }

  const sorted = heap.extractSorted().map((item, idx) => ({
    ...item,
    rank: idx + 1,
  }));

  log.info("Top-N computed", { returned: sorted.length });
  return sorted;
}

/**
 * Sort all notifications by priority score.
 */
export function sortByPriority(notifications: Notification[]): ScoredNotification[] {
  log.info("Sorting all notifications by priority", { count: notifications.length });

  return notifications
    .map((n) => ({ ...n, priorityScore: computePriorityScore(n), rank: 0 }))
    .sort((a, b) => b.priorityScore - a.priorityScore)
    .map((n, idx) => ({ ...n, rank: idx + 1 }));
}

/**
 * Get a type colour for MUI chips/badges
 */
export function getTypeColor(
  type: NotificationType
): "error" | "warning" | "info" {
  const map: Record<NotificationType, "error" | "warning" | "info"> = {
    Placement: "error",
    Result: "warning",
    Event: "info",
  };
  return map[type] ?? "info";
}

/**
 * Format a timestamp string for display
 */
export function formatTimestamp(ts: string): string {
  const d = new Date(ts);
  return d.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

/**
 * Returns a human-readable relative time string (e.g. "2 hours ago")
 */
export function relativeTime(ts: string): string {
  const ageMs = Date.now() - new Date(ts).getTime();
  const mins = Math.floor(ageMs / 60000);
  const hours = Math.floor(mins / 60);
  const days = Math.floor(hours / 24);
  if (days > 0) return `${days}d ago`;
  if (hours > 0) return `${hours}h ago`;
  if (mins > 0) return `${mins}m ago`;
  return "just now";
}
