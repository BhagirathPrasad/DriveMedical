/**
 * priorityInbox.ts — Campus Notification Priority Inbox
 *
 * Stage 1: Fetches notifications from the API and returns the top-N
 * highest-priority notifications using a min-heap of size N.
 *
 * Priority Score = typeWeight × recencyFactor
 *   typeWeight  : Placement=3, Result=2, Event=1
 *   recencyFactor: e^(-λ × ageInHours)  where λ = 0.1
 *                  (exponential decay — newer items score higher)
 *
 * The min-heap approach handles streaming notifications efficiently:
 * - O(log N) per insertion → O(M log N) total for M notifications
 * - Memory usage: O(N) only (not O(M))
 *
 * Usage:
 *   AUTH_TOKEN=<your-token> npx ts-node priorityInbox.ts [topN]
 */

import { createLogger, logRequest, logResponse, logError } from "./logger";
import { MOCK_NOTIFICATIONS } from "./mockData";

// ─── Logger for this module ───────────────────────────────────────────────────

const log = createLogger("PriorityInbox");

// ─── Types ────────────────────────────────────────────────────────────────────

export type NotificationType = "Placement" | "Result" | "Event";

export interface Notification {
  ID: string;
  Type: NotificationType;
  Message: string;
  Timestamp: string;
}

export interface ScoredNotification extends Notification {
  priorityScore: number;
  rank: number;
}

// ─── Constants ────────────────────────────────────────────────────────────────

const API_URL = "http://4.224.186.213/evaluation-service/notifications";

const TYPE_WEIGHT: Record<NotificationType, number> = {
  Placement: 3,
  Result: 2,
  Event: 1,
};

// Exponential decay constant (λ): higher = faster decay with age
const LAMBDA = 0.1;

// ─── Priority Score Calculation ───────────────────────────────────────────────

/**
 * Calculates a composite priority score.
 *
 * Formula: score = typeWeight × e^(-λ × ageInHours)
 *
 * Why exponential decay?
 * - A Placement notification from 1 hour ago should beat an Event from now.
 * - But a very old Placement shouldn't dominate a brand-new Placement.
 * - Exponential decay naturally handles this balance.
 */
function computePriorityScore(notification: Notification): number {
  const weight = TYPE_WEIGHT[notification.Type] ?? 1;
  const ageMs = Date.now() - new Date(notification.Timestamp).getTime();
  const ageHours = ageMs / (1000 * 60 * 60);
  const recencyFactor = Math.exp(-LAMBDA * ageHours);
  const score = weight * recencyFactor;

  log.debug("Scored notification", {
    id: notification.ID,
    type: notification.Type,
    ageHours: ageHours.toFixed(2),
    weight,
    recencyFactor: recencyFactor.toFixed(4),
    score: score.toFixed(4),
  });

  return score;
}

// ─── Min-Heap (size-bounded) ──────────────────────────────────────────────────

/**
 * A min-heap that maintains only the top-N highest scored items.
 * When the heap is full, a new item replaces the root (minimum) only if
 * it has a higher score — ensuring we always keep the best N.
 *
 * Time: O(log N) per push  | Space: O(N)
 */
class TopNMinHeap {
  private heap: ScoredNotification[] = [];
  private readonly capacity: number;

  constructor(capacity: number) {
    this.capacity = capacity;
    log.info(`MinHeap initialised`, { capacity });
  }

  private parentIdx(i: number) {
    return Math.floor((i - 1) / 2);
  }
  private leftIdx(i: number) {
    return 2 * i + 1;
  }
  private rightIdx(i: number) {
    return 2 * i + 2;
  }

  private swap(a: number, b: number) {
    [this.heap[a], this.heap[b]] = [this.heap[b], this.heap[a]];
  }

  private bubbleUp(i: number) {
    while (
      i > 0 &&
      this.heap[i].priorityScore < this.heap[this.parentIdx(i)].priorityScore
    ) {
      this.swap(i, this.parentIdx(i));
      i = this.parentIdx(i);
    }
  }

  private bubbleDown(i: number) {
    const n = this.heap.length;
    let smallest = i;
    const l = this.leftIdx(i);
    const r = this.rightIdx(i);

    if (l < n && this.heap[l].priorityScore < this.heap[smallest].priorityScore)
      smallest = l;
    if (r < n && this.heap[r].priorityScore < this.heap[smallest].priorityScore)
      smallest = r;

    if (smallest !== i) {
      this.swap(i, smallest);
      this.bubbleDown(smallest);
    }
  }

  /** Push a new item. If heap is full, evict the minimum if new item scores higher. */
  push(item: ScoredNotification): void {
    if (this.heap.length < this.capacity) {
      this.heap.push(item);
      this.bubbleUp(this.heap.length - 1);
      log.debug("Heap push (below capacity)", {
        heapSize: this.heap.length,
        itemId: item.ID,
        score: item.priorityScore.toFixed(4),
      });
    } else if (item.priorityScore > this.heap[0].priorityScore) {
      const evicted = this.heap[0];
      log.debug("Heap replace (evicting min)", {
        evictedId: evicted.ID,
        evictedScore: evicted.priorityScore.toFixed(4),
        newId: item.ID,
        newScore: item.priorityScore.toFixed(4),
      });
      this.heap[0] = item;
      this.bubbleDown(0);
    } else {
      log.debug("Heap skip (score too low)", {
        itemId: item.ID,
        score: item.priorityScore.toFixed(4),
        minInHeap: this.heap[0].priorityScore.toFixed(4),
      });
    }
  }

  /** Extract all items sorted by descending priority score. */
  extractSorted(): ScoredNotification[] {
    return [...this.heap].sort((a, b) => b.priorityScore - a.priorityScore);
  }

  get size(): number {
    return this.heap.length;
  }
}

// ─── API Fetch ────────────────────────────────────────────────────────────────

async function fetchNotifications(authToken: string): Promise<Notification[]> {
  const url = API_URL;
  const params = { limit: "100" };

  logRequest("APIClient", "GET", url, params);
  const startMs = Date.now();

  const response = await fetch(`${url}?limit=100`, {
    headers: {
      Authorization: `Bearer ${authToken}`,
      "Content-Type": "application/json",
    },
  }).catch((err) => {
    logError("APIClient", `Network error, falling back to mock data: ${err.message}`, err);
    return null;
  });

  if (!response) {
    log.info("Using mock notifications due to network failure");
    return MOCK_NOTIFICATIONS as Notification[];
  }

  const durationMs = Date.now() - startMs;
  logResponse("APIClient", "GET", url, response.status, durationMs);

  if (!response.ok) {
    const body = await response.text();
    logError("APIClient", `API returned ${response.status}, falling back to mock data`, new Error(body));
    return MOCK_NOTIFICATIONS as Notification[];
  }

  const data = (await response.json()) as { notifications: Notification[] };

  log.info("Notifications fetched", {
    count: data.notifications?.length ?? 0,
  });

  return data.notifications ?? [];
}

// ─── Main: getPriorityInbox ───────────────────────────────────────────────────

/**
 * Returns the top-N priority notifications from the API.
 *
 * @param topN   How many notifications to return (default: 10)
 * @param authToken  Bearer token for the protected API
 */
export async function getPriorityInbox(
  topN: number = 10,
  authToken: string
): Promise<ScoredNotification[]> {
  log.info("getPriorityInbox started", { topN });

  const notifications = await fetchNotifications(authToken);

  if (notifications.length === 0) {
    log.warn("No notifications returned from API");
    return [];
  }

  log.info("Building top-N heap", { topN, totalNotifications: notifications.length });

  const heap = new TopNMinHeap(topN);

  for (const notif of notifications) {
    const score = computePriorityScore(notif);
    heap.push({ ...notif, priorityScore: score, rank: 0 });
  }

  const sorted = heap.extractSorted().map((n, idx) => ({
    ...n,
    rank: idx + 1,
  }));

  log.info("Priority inbox ready", {
    requested: topN,
    returned: sorted.length,
    topScore: sorted[0]?.priorityScore.toFixed(4),
    bottomScore: sorted[sorted.length - 1]?.priorityScore.toFixed(4),
  });

  return sorted;
}

// ─── CLI Entry Point ──────────────────────────────────────────────────────────

async function main() {
  const topN = parseInt(process.argv[2] ?? "10", 10);
  const authToken = process.env.AUTH_TOKEN ?? "";

  log.info("=== Campus Notification Priority Inbox ===", { topN });

  if (!authToken) {
    log.warn(
      "AUTH_TOKEN not set. Set it via: AUTH_TOKEN=<token> npx ts-node priorityInbox.ts"
    );
  }

  try {
    const results = await getPriorityInbox(topN, authToken);

    if (results.length === 0) {
      log.warn("No results to display.");
      return;
    }

    // ── Pretty-print results ─────────────────────────────────────────────────
    process.stdout.write("\n");
    process.stdout.write(
      "┌──────┬────────────┬──────────────────────────────────────────────────┬───────────────────────┬──────────┐\n"
    );
    process.stdout.write(
      "│ Rank │ Type       │ Message                                          │ Timestamp             │ Score    │\n"
    );
    process.stdout.write(
      "├──────┼────────────┼──────────────────────────────────────────────────┼───────────────────────┼──────────┤\n"
    );

    for (const n of results) {
      const rank = String(n.rank).padEnd(4);
      const type = n.Type.padEnd(10);
      const msg = n.Message.substring(0, 48).padEnd(48);
      const ts = n.Timestamp.substring(0, 19).padEnd(21);
      const score = n.priorityScore.toFixed(4).padEnd(8);
      process.stdout.write(`│ ${rank} │ ${type} │ ${msg} │ ${ts} │ ${score} │\n`);
    }

    process.stdout.write(
      "└──────┴────────────┴──────────────────────────────────────────────────┴───────────────────────┴──────────┘\n"
    );
    process.stdout.write("\n");

    log.info("Done. Top notifications displayed above.");
  } catch (err) {
    logError("Main", "Fatal error in priority inbox", err);
    process.exit(1);
  }
}

main();
