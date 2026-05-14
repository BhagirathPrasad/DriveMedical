/**
 * logger.ts — Custom Logging Middleware
 *
 * A lightweight, self-contained logger that writes structured log entries
 * to both stdout and a rotating log file. Does NOT use any built-in
 * language logger (no winston, pino, log4js, etc.).
 *
 * Log format: [TIMESTAMP] [LEVEL] [MODULE] message {meta?}
 */

import * as fs from "fs";
import * as path from "path";

// ─── Types ────────────────────────────────────────────────────────────────────

export type LogLevel = "INFO" | "WARN" | "ERROR" | "DEBUG";

export interface LogEntry {
  timestamp: string;
  level: LogLevel;
  module: string;
  message: string;
  meta?: Record<string, unknown>;
}

// ─── Configuration ────────────────────────────────────────────────────────────

const LOG_FILE_PATH = path.join(__dirname, "app.log");

const LEVEL_PRIORITY: Record<LogLevel, number> = {
  DEBUG: 0,
  INFO: 1,
  WARN: 2,
  ERROR: 3,
};

// Minimum level to emit (can be overridden via LOG_LEVEL env var)
const MIN_LEVEL: LogLevel =
  (process.env.LOG_LEVEL as LogLevel) ?? "INFO";

// ─── ANSI colour codes for terminal output ───────────────────────────────────

const COLOURS: Record<LogLevel, string> = {
  DEBUG: "\x1b[36m", // cyan
  INFO: "\x1b[32m",  // green
  WARN: "\x1b[33m",  // yellow
  ERROR: "\x1b[31m", // red
};
const RESET = "\x1b[0m";

// ─── Core formatting ─────────────────────────────────────────────────────────

function formatEntry(entry: LogEntry): string {
  const meta = entry.meta ? ` | ${JSON.stringify(entry.meta)}` : "";
  return `[${entry.timestamp}] [${entry.level.padEnd(5)}] [${entry.module}] ${entry.message}${meta}`;
}

// ─── Write to file (append, non-blocking) ────────────────────────────────────

function writeToFile(line: string): void {
  fs.appendFile(LOG_FILE_PATH, line + "\n", (err) => {
    if (err) {
      process.stderr.write(`[LOGGER-ERROR] Failed to write log: ${err.message}\n`);
    }
  });
}

// ─── Core emit function ───────────────────────────────────────────────────────

function emit(
  level: LogLevel,
  module: string,
  message: string,
  meta?: Record<string, unknown>
): void {
  if (LEVEL_PRIORITY[level] < LEVEL_PRIORITY[MIN_LEVEL]) return;

  const entry: LogEntry = {
    timestamp: new Date().toISOString(),
    level,
    module,
    message,
    meta,
  };

  const formatted = formatEntry(entry);

  // Coloured terminal output
  process.stdout.write(`${COLOURS[level]}${formatted}${RESET}\n`);

  // Plain text file output
  writeToFile(formatted);
}

// ─── Public Logger API ────────────────────────────────────────────────────────

/**
 * Creates a scoped logger for a specific module.
 * Usage:
 *   const log = createLogger("PriorityInbox");
 *   log.info("Fetching notifications", { url });
 */
export function createLogger(module: string) {
  return {
    debug: (message: string, meta?: Record<string, unknown>) =>
      emit("DEBUG", module, message, meta),
    info: (message: string, meta?: Record<string, unknown>) =>
      emit("INFO", module, message, meta),
    warn: (message: string, meta?: Record<string, unknown>) =>
      emit("WARN", module, message, meta),
    error: (message: string, meta?: Record<string, unknown>) =>
      emit("ERROR", module, message, meta),
  };
}

// ─── Request/Response Middleware Logger ───────────────────────────────────────

/**
 * Logs an outgoing HTTP request.
 */
export function logRequest(
  module: string,
  method: string,
  url: string,
  params?: Record<string, unknown>
): void {
  emit("INFO", module, `→ HTTP ${method} ${url}`, { params });
}

/**
 * Logs an incoming HTTP response.
 */
export function logResponse(
  module: string,
  method: string,
  url: string,
  statusCode: number,
  durationMs: number
): void {
  const level: LogLevel = statusCode >= 400 ? "ERROR" : "INFO";
  emit(level, module, `← HTTP ${method} ${url} ${statusCode} (${durationMs}ms)`, {
    statusCode,
    durationMs,
  });
}

/**
 * Logs an error with optional stack trace.
 */
export function logError(
  module: string,
  message: string,
  error: unknown
): void {
  const meta: Record<string, unknown> =
    error instanceof Error
      ? { name: error.name, message: error.message, stack: error.stack }
      : { raw: String(error) };
  emit("ERROR", module, message, meta);
}
