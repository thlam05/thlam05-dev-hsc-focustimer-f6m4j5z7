import { DEFAULT_SETTINGS, type DailyCount, type Settings, type Stored, type Task } from "./types";
import { validateMinutes } from "./validation";

export const STORAGE_KEY = "focus-timer:v1";
export const STORAGE_ERROR = "Your data cannot be saved in this browser.";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function defaultStored(today: string): Stored {
  return { tasks: [], settings: { ...DEFAULT_SETTINGS }, count: { date: today, n: 0 } };
}

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

function parseTasks(v: unknown): Task[] {
  if (!Array.isArray(v)) return [];
  return v.flatMap((t): Task[] =>
    isRecord(t) && typeof t.id === "string" && typeof t.title === "string" && typeof t.done === "boolean"
      ? [{ id: t.id, title: t.title, done: t.done }]
      : [],
  );
}

function parseMinutes(v: unknown, fallback: number): number {
  if (typeof v !== "number") return fallback;
  const r = validateMinutes(v);
  return r.ok ? r.value : fallback;
}

function parseSettings(v: unknown): Settings {
  const o = isRecord(v) ? v : {};
  return {
    focusMin: parseMinutes(o.focusMin, DEFAULT_SETTINGS.focusMin),
    breakMin: parseMinutes(o.breakMin, DEFAULT_SETTINGS.breakMin),
  };
}

function parseCount(v: unknown, today: string): DailyCount {
  if (isRecord(v) && typeof v.date === "string" && DATE_RE.test(v.date)) {
    const n = v.n;
    if (typeof n === "number" && Number.isInteger(n) && n >= 0) {
      // A count stamped with an earlier date reads 0 today.
      return v.date === today ? { date: v.date, n } : { date: today, n: 0 };
    }
  }
  return { date: today, n: 0 };
}

export interface LoadResult {
  stored: Stored;
  /** False when storage could not be read at all (blocked); damaged data still counts as readable. */
  available: boolean;
}

/** Reads saved data; damaged JSON or shape falls back to defaults field by field. Never throws. */
export function loadStored(today: string, storage?: Pick<Storage, "getItem">): LoadResult {
  let raw: string | null;
  try {
    raw = (storage ?? window.localStorage).getItem(STORAGE_KEY);
  } catch {
    return { stored: defaultStored(today), available: false };
  }
  if (raw === null) return { stored: defaultStored(today), available: true };
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return { stored: defaultStored(today), available: true };
  }
  const o = isRecord(data) ? data : {};
  return {
    stored: { tasks: parseTasks(o.tasks), settings: parseSettings(o.settings), count: parseCount(o.count, today) },
    available: true,
  };
}

/** Returns false when the browser refuses the write; callers keep working in memory. */
export function saveStored(stored: Stored, storage?: Pick<Storage, "setItem">): boolean {
  try {
    (storage ?? window.localStorage).setItem(STORAGE_KEY, JSON.stringify(stored));
    return true;
  } catch {
    return false;
  }
}
