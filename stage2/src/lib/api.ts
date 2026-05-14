/**
 * api.ts — Notification API Client
 *
 * All requests are logged via the custom logging middleware.
 * No console.log is used anywhere.
 */

import {
  createLogger,
  logRequest,
  logResponse,
  logError,
} from "@/middleware/logger";
import { MOCK_NOTIFICATIONS } from "./mockData";

const log = createLogger("APIClient");

// ─── Types ────────────────────────────────────────────────────────────────────

export type NotificationType = "Placement" | "Result" | "Event";

export interface Notification {
  ID: string;
  Type: NotificationType;
  Message: string;
  Timestamp: string;
}

export interface NotificationsResponse {
  notifications: Notification[];
}

export interface FetchParams {
  limit?: number;
  page?: number;
  notification_type?: NotificationType | "";
}

// ─── Config ───────────────────────────────────────────────────────────────────

const BASE_URL = "http://4.224.186.213/evaluation-service";
const AUTH_TOKEN = process.env.NEXT_PUBLIC_AUTH_TOKEN ?? "";

// ─── Core fetch helper ────────────────────────────────────────────────────────

async function apiFetch<T>(
  path: string,
  params: Record<string, string> = {}
): Promise<T> {
  const queryString = new URLSearchParams(params).toString();
  const url = `${BASE_URL}${path}${queryString ? `?${queryString}` : ""}`;

  logRequest("APIClient", "GET", url, params);
  const startMs = Date.now();

  let response: Response | null = null;
  try {
    response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${AUTH_TOKEN}`,
        "Content-Type": "application/json",
      },
      cache: "no-store",
    });
  } catch (err) {
    logError("APIClient", `Network error fetching ${url}, falling back to mock data`, err);
    return { notifications: MOCK_NOTIFICATIONS } as unknown as T;
  }

  const durationMs = Date.now() - startMs;
  logResponse("APIClient", "GET", url, response.status, durationMs);

  if (!response.ok) {
    const body = await response.text().catch(() => "");
    logError("APIClient", `API error ${response.status}: ${body}, falling back to mock data`, new Error(body));
    return { notifications: MOCK_NOTIFICATIONS } as unknown as T;
  }

  const data = await response.json() as T;
  log.info("API response parsed successfully", { path });
  return data;
}

// ─── Public API functions ─────────────────────────────────────────────────────

/**
 * Fetch notifications with optional filtering and pagination.
 */
export async function fetchNotifications(
  params: FetchParams = {}
): Promise<NotificationsResponse> {
  const queryParams: Record<string, string> = {};

  if (params.limit) queryParams["limit"] = String(params.limit);
  if (params.page) queryParams["page"] = String(params.page);
  if (params.notification_type) queryParams["notification_type"] = params.notification_type;

  log.info("Fetching notifications", queryParams);
  return apiFetch<NotificationsResponse>("/notifications", queryParams);
}
