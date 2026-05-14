/**
 * logger.ts — Custom Logging Middleware (Stage 2 / Next.js)
 *
 * Works in both Node.js (server-side) and browser environments.
 * Does NOT use console.log, winston, pino, or any built-in logger.
 * Writes structured log lines to:
 *   - Server: stdout + /tmp/app.log
 *   - Browser: uses a private write queue (no console.log)
 *
 * Log format: [TIMESTAMP] [LEVEL] [MODULE] message {meta?}
 */

export type LogLevel = "DEBUG" | "INFO" | "WARN" | "ERROR";

export interface LogEntry {
  timestamp: string;
  level: LogLevel;
  module: string;
  message: string;
  meta?: Record<string, unknown>;
}

// ─── Priority ─────────────────────────────────────────────────────────────────

const LEVEL_PRIORITY: Record<LogLevel, number> = {
  DEBUG: 0,
  INFO: 1,
  WARN: 2,
  ERROR: 3,
};

const MIN_LEVEL: LogLevel =
  (process.env.NEXT_PUBLIC_LOG_LEVEL as LogLevel) ?? "INFO";

// ─── In-memory log buffer (browser-safe) ─────────────────────────────────────

const logBuffer: LogEntry[] = [];
const MAX_BUFFER = 1000;

// ─── ANSI colours (Node/server only) ─────────────────────────────────────────

const COLOURS: Record<LogLevel, string> = {
  DEBUG: "\x1b[36m",
  INFO: "\x1b[32m",
  WARN: "\x1b[33m",
  ERROR: "\x1b[31m",
};
const RESET = "\x1b[0m";

// ─── Formatters ───────────────────────────────────────────────────────────────

function formatEntry(entry: LogEntry): string {
  const meta = entry.meta ? ` | ${JSON.stringify(entry.meta)}` : "";
  return `[${entry.timestamp}] [${entry.level.padEnd(5)}] [${entry.module}] ${entry.message}${meta}`;
}

// ─── File writer (server-side only) ──────────────────────────────────────────

// True server-side flag (not just Node — avoids Edge runtime issues)
const IS_SERVER = typeof window === "undefined";

function writeToFile(line: string): void {
  if (!IS_SERVER) return; // Never run on client
  try {
    // Use globalThis to avoid webpack bundling fs in client chunks
    // These imports are only evaluated server-side
    const fs = eval("require")("fs") as { appendFileSync: (p: string, d: string) => void }; // eslint-disable-line no-eval
    const path = eval("require")("path") as { join: (...args: string[]) => string }; // eslint-disable-line no-eval
    const logPath = path.join(process.cwd(), "app.log");
    fs.appendFileSync(logPath, line + "\n");
  } catch {
    // Silently ignore file write errors (e.g. read-only fs, edge runtime)
  }
}

// ─── Core emit ───────────────────────────────────────────────────────────────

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

  // Store in buffer
  if (logBuffer.length >= MAX_BUFFER) logBuffer.shift();
  logBuffer.push(entry);

  const formatted = formatEntry(entry);

  // Server-side: write to stdout with colour
  if (typeof window === "undefined") {
    process.stdout.write(`${COLOURS[level]}${formatted}${RESET}\n`);
    writeToFile(formatted);
  } else {
    // Browser-side: write to an internal DOM log (no console.log)
    appendBrowserLog(entry);
  }
}

// ─── Browser log DOM output ───────────────────────────────────────────────────

function appendBrowserLog(entry: LogEntry): void {
  if (typeof document === "undefined") return;
  let logEl = document.getElementById("__app_log__");
  if (!logEl) {
    logEl = document.createElement("div");
    logEl.id = "__app_log__";
    logEl.setAttribute(
      "style",
      "display:none;position:fixed;bottom:0;left:0;right:0;max-height:200px;overflow-y:auto;background:#111;color:#0f0;font-size:11px;font-family:monospace;z-index:9999;padding:4px;"
    );
    document.body?.appendChild(logEl);
  }
  const line = document.createElement("div");
  line.textContent = formatEntry(entry);
  logEl.appendChild(line);
}

// ─── Public Logger API ────────────────────────────────────────────────────────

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

export function logRequest(
  module: string,
  method: string,
  url: string,
  params?: Record<string, unknown>
): void {
  emit("INFO", module, `→ HTTP ${method} ${url}`, { params });
}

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

export function logError(
  module: string,
  message: string,
  error: unknown
): void {
  const meta: Record<string, unknown> =
    error instanceof Error
      ? { name: error.name, message: error.message }
      : { raw: String(error) };
  emit("ERROR", module, message, meta);
}

export function logUserAction(
  module: string,
  action: string,
  detail?: Record<string, unknown>
): void {
  emit("INFO", module, `USER_ACTION: ${action}`, detail);
}

/** Retrieve stored log entries (for debugging or display) */
export function getLogBuffer(): LogEntry[] {
  return [...logBuffer];
}
