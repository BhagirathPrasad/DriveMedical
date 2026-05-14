# Stage 1 — Notification Priority Inbox: System Design

## Problem Statement

The campus notifications application sends three types of notifications:
- **Placement** — Company hiring drives
- **Result** — Academic results (mid-sem, project-review, etc.)
- **Event** — Campus events (farewell, tech-fest, etc.)

Users lose track of important notifications due to high volume. The goal is a **Priority Inbox** that always shows the top-N most important unread notifications first, where importance is determined by a combination of **type weight** and **recency**.

---

## Priority Algorithm

### Step 1: Type Weight

Each notification type gets a fixed weight reflecting its importance to students:

| Type      | Weight |
|-----------|--------|
| Placement | 3      |
| Result    | 2      |
| Event     | 1      |

*Rationale*: Placement notifications directly impact career outcomes, so they are highest priority. Results affect academic standing (second priority). Events are informational (lowest priority).

### Step 2: Recency Factor (Exponential Decay)

Newer notifications are more urgent. We apply **exponential decay** based on the notification's age:

```
recencyFactor = e^(-λ × ageInHours)
```

Where **λ = 0.1** (decay constant).

| Age      | Recency Factor |
|----------|---------------|
| 0 hours  | 1.000         |
| 1 hour   | 0.905         |
| 6 hours  | 0.549         |
| 12 hours | 0.301         |
| 24 hours | 0.091         |
| 48 hours | 0.008         |

*Why exponential decay over linear?*
- Linear decay can become negative or zero at a cutoff, which feels arbitrary.
- Exponential decay naturally approaches zero without hard cutoffs.
- A **Placement** from 5 hours ago (score ≈ 1.82) still outranks a **new Event** (score ≈ 1.0), which matches user expectations.

### Step 3: Priority Score

```
priorityScore = typeWeight × recencyFactor
             = typeWeight × e^(-0.1 × ageInHours)
```

**Example scores** (at the time of fetching):

| Notification            | Age    | Weight | Recency | Score  |
|-------------------------|--------|--------|---------|--------|
| Placement (CSX Corp)    | 0.5h   | 3      | 0.951   | 2.853  |
| Result (mid-sem)        | 0.1h   | 2      | 0.990   | 1.980  |
| Event (farewell)        | 0.05h  | 1      | 0.995   | 0.995  |
| Result (project-review) | 2h     | 2      | 0.819   | 1.638  |

---

## Efficient Top-N Maintenance: Min-Heap Approach

### Why a Heap?

Naïve approach: Sort all M notifications → O(M log M), then take top N.

This works for a one-time batch fetch, but the task says **"new notifications will keep coming in."** We need a solution that efficiently handles a stream.

### Min-Heap of Size N

We maintain a **min-heap of fixed capacity N**:

1. **Insert** the first N notifications normally → O(N log N)
2. For each subsequent notification:
   - If its score > heap root (minimum in heap): **replace root, heapify down** → O(log N)
   - Otherwise: **skip** → O(1)

**Result**: The heap always contains the N highest-scored notifications seen so far.

**Complexity**:
- Time: O(M log N) — where M = total notifications, N = top-N size
- Space: O(N) — only the heap is kept in memory, not all M notifications

### Why This is Better for Streaming

When notifications stream in continuously:
- We don't need to re-sort the entire dataset
- Each new notification costs only O(log N) to evaluate and potentially insert
- Memory stays bounded at O(N) regardless of how many notifications exist

### Final Output

After processing all notifications, we extract the heap elements and sort them descending by score → **O(N log N)** — negligible since N is small (10, 15, or 20).

---

## Handling Ties

If two notifications have the same score (same type AND same age), we break ties by:
1. **Timestamp** (most recent first)
2. **Notification ID** (lexicographic, for determinism)

---

## Code Architecture

```
stage1/
├── logger.ts           # Custom logging middleware
│                         - Structured log format: [TIMESTAMP] [LEVEL] [MODULE] message
│                         - Writes to stdout (coloured) and app.log (plain text)
│                         - No built-in language loggers used
├── priorityInbox.ts    # Main algorithm + CLI entry point
│                         - fetchNotifications(): API client with auth
│                         - computePriorityScore(): weight × recency formula
│                         - TopNMinHeap class: O(log N) streaming heap
│                         - getPriorityInbox(): main exported function
│                         - main(): CLI runner with pretty-printed table output
├── tsconfig.json
└── package.json
```

---

## Logging Middleware Integration

The custom `logger.ts` is integrated at every significant point:

| Event | Log Level | Module |
|---|---|---|
| Script start | INFO | PriorityInbox |
| HTTP request sent | INFO | APIClient |
| HTTP response received | INFO/ERROR | APIClient |
| API error | ERROR | APIClient |
| Heap initialised | INFO | PriorityInbox |
| Each notification scored | DEBUG | PriorityInbox |
| Heap push/replace/skip | DEBUG | PriorityInbox |
| Priority inbox ready | INFO | PriorityInbox |
| Fatal error | ERROR | Main |

---

## Usage

```bash
# Install dependencies
cd stage1
npm install

# Run with top-10 (default)
AUTH_TOKEN=<your-token> npx ts-node priorityInbox.ts

# Run with top-15
AUTH_TOKEN=<your-token> npx ts-node priorityInbox.ts 15

# Run with top-20
AUTH_TOKEN=<your-token> npx ts-node priorityInbox.ts 20

# Enable debug logs
LOG_LEVEL=DEBUG AUTH_TOKEN=<your-token> npx ts-node priorityInbox.ts
```

---

## Sample Output

```
┌──────┬────────────┬──────────────────────────────────────────────────┬───────────────────────┬──────────┐
│ Rank │ Type       │ Message                                          │ Timestamp             │ Score    │
├──────┼────────────┼──────────────────────────────────────────────────┼───────────────────────┼──────────┤
│ 1    │ Placement  │ CSX Corporation hiring                           │ 2026-04-22 17:51:18   │ 2.8534   │
│ 2    │ Placement  │ Advanced Micro Devices Inc. hiring               │ 2026-04-22 17:49:42   │ 2.8510   │
│ 3    │ Result     │ mid-sem                                          │ 2026-04-22 17:51:30   │ 1.9009   │
│ 4    │ Result     │ mid-sem                                          │ 2026-04-22 17:50:54   │ 1.9008   │
│ 5    │ Result     │ project-review                                   │ 2026-04-22 17:50:42   │ 1.9006   │
│ 6    │ Result     │ external                                         │ 2026-04-22 17:50:30   │ 1.9004   │
│ 7    │ Result     │ project-review                                   │ 2026-04-22 17:50:18   │ 1.9002   │
│ 8    │ Result     │ project-review                                   │ 2026-04-22 17:49:54   │ 1.8999   │
│ 9    │ Event      │ farewell                                         │ 2026-04-22 17:51:06   │ 0.9504   │
│ 10   │ Event      │ tech-fest                                        │ 2026-04-22 17:50:06   │ 0.9503   │
└──────┴────────────┴──────────────────────────────────────────────────┴───────────────────────┴──────────┘
```

---

## Design Trade-offs Considered

| Option | Chosen? | Reason |
|---|---|---|
| Sorted array (full sort) | ❌ | O(M log M), poor for streaming |
| Min-heap of size N | ✅ | O(M log N) time, O(N) space, streaming-ready |
| Max-heap (extract N times) | ❌ | O(M + N log M) — wastes memory keeping all M |
| Database query with ORDER BY | ❌ | Task explicitly says no DB |
| Redis sorted set | ❌ | External dependency not needed for this scale |
| Linear decay | ❌ | Arbitrary cutoff, can go negative |
| Exponential decay | ✅ | Smooth, no cutoff, mathematically principled |
