/**
 * readStore.ts — Client-side read/unread state management
 *
 * Uses localStorage to persist read notification IDs across sessions.
 * No external state library — pure browser APIs.
 */

import { createLogger, logUserAction } from "@/middleware/logger";

const log = createLogger("ReadStore");
const STORAGE_KEY = "campus_read_notifications";

function getStoredIds(): Set<string> {
  if (typeof window === "undefined") return new Set();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? new Set<string>(JSON.parse(raw) as string[]) : new Set();
  } catch {
    log.warn("Failed to parse read store from localStorage");
    return new Set();
  }
}

function saveIds(ids: Set<string>): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...ids]));
  } catch {
    log.warn("Failed to save read store to localStorage");
  }
}

export function isRead(id: string): boolean {
  return getStoredIds().has(id);
}

export function markRead(id: string): void {
  log.info("Marking notification as read", { id });
  logUserAction("ReadStore", "MARK_READ", { id });
  const ids = getStoredIds();
  ids.add(id);
  saveIds(ids);
}

export function markUnread(id: string): void {
  log.info("Marking notification as unread", { id });
  logUserAction("ReadStore", "MARK_UNREAD", { id });
  const ids = getStoredIds();
  ids.delete(id);
  saveIds(ids);
}

export function markAllRead(ids: string[]): void {
  log.info("Marking all notifications as read", { count: ids.length });
  logUserAction("ReadStore", "MARK_ALL_READ", { count: ids.length });
  const stored = getStoredIds();
  ids.forEach((id) => stored.add(id));
  saveIds(stored);
}

export function toggleRead(id: string): boolean {
  const ids = getStoredIds();
  if (ids.has(id)) {
    ids.delete(id);
    saveIds(ids);
    logUserAction("ReadStore", "TOGGLE_UNREAD", { id });
    return false;
  } else {
    ids.add(id);
    saveIds(ids);
    logUserAction("ReadStore", "TOGGLE_READ", { id });
    return true;
  }
}

export function getReadIds(): string[] {
  return [...getStoredIds()];
}
