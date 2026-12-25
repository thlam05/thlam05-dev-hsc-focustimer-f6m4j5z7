import { DEFAULT_SETTINGS, type DailyCount, type Settings } from "./types";

export type Phase =
  | "focus-ready"
  | "focus-running"
  | "focus-paused"
  | "break-running"
  | "break-paused";

export const FOCUS_OVER_MESSAGE = "Focus time is over. Your break has started.";
export const BREAK_OVER_MESSAGE = "Break is over. Press Start for the next focus session.";

export interface TimerState {
  phase: Phase;
  settings: Settings;
  count: DailyCount;
  /** Epoch ms the running session ends; null unless a session is running. */
  endAt: number | null;
  /** Ms left while paused; null unless a session is paused. */
  pausedRemainingMs: number | null;
  /** Banner shown after a session ends; cleared by the next start or reset. */
  message: string | null;
}

export type TimerEvent =
  | { type: "start"; now: number }
  | { type: "pause"; now: number }
  | { type: "reset" }
  | { type: "tick"; now: number }
  | { type: "settings"; settings: Settings };

const MIN_MS = 60_000;

/** Local calendar date of an epoch timestamp as YYYY-MM-DD. */
export function localDate(ms: number): string {
  const d = new Date(ms);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Completed sessions for `today`; a count stamped with an earlier date reads 0. */
export function countFor(count: DailyCount, today: string): number {
  return count.date === today ? count.n : 0;
}

export function createTimer(
  settings: Settings = DEFAULT_SETTINGS,
  count: DailyCount = { date: "", n: 0 },
): TimerState {
  return { phase: "focus-ready", settings, count, endAt: null, pausedRemainingMs: null, message: null };
}

export function isRunning(state: TimerState): boolean {
  return state.phase === "focus-running" || state.phase === "break-running";
}

/** Ms left, derived from the end timestamp rather than counted ticks. */
export function remainingMs(state: TimerState, now: number): number {
  if (state.endAt !== null) return Math.max(0, state.endAt - now);
  if (state.pausedRemainingMs !== null) return state.pausedRemainingMs;
  return state.settings.focusMin * MIN_MS;
}

function addSession(count: DailyCount, finishedAt: number): DailyCount {
  const date = localDate(finishedAt);
  return { date, n: countFor(count, date) + 1 };
}

function tick(state: TimerState, now: number): TimerState {
  if (state.endAt === null || now < state.endAt) return state;
  if (state.phase === "focus-running") {
    // The count belongs to the date the focus session finished, even when caught up later.
    const count = addSession(state.count, state.endAt);
    const breakEnd = state.endAt + state.settings.breakMin * MIN_MS;
    const next: TimerState = {
      ...state,
      phase: "break-running",
      count,
      endAt: breakEnd,
      message: FOCUS_OVER_MESSAGE,
    };
    return tick(next, now);
  }
  if (state.phase === "break-running") {
    return { ...state, phase: "focus-ready", endAt: null, message: BREAK_OVER_MESSAGE };
  }
  return state;
}

export function timerReducer(state: TimerState, event: TimerEvent): TimerState {
  switch (event.type) {
    case "start": {
      if (state.phase === "focus-ready") {
        return {
          ...state,
          phase: "focus-running",
          endAt: event.now + state.settings.focusMin * MIN_MS,
          message: null,
        };
      }
      if (state.phase === "focus-paused" || state.phase === "break-paused") {
        return {
          ...state,
          phase: state.phase === "focus-paused" ? "focus-running" : "break-running",
          endAt: event.now + (state.pausedRemainingMs ?? 0),
          pausedRemainingMs: null,
        };
      }
      return state;
    }
    case "pause": {
      if (!isRunning(state) || state.endAt === null) return state;
      const left = Math.max(0, state.endAt - event.now);
      if (left === 0) return tick(state, event.now);
      return {
        ...state,
        phase: state.phase === "focus-running" ? "focus-paused" : "break-paused",
        endAt: null,
        pausedRemainingMs: left,
      };
    }
    case "reset":
      return { ...state, phase: "focus-ready", endAt: null, pausedRemainingMs: null, message: null };
    case "tick":
      return tick(state, event.now);
    case "settings":
      // A running or paused session keeps its own end time, so the change lands on the next one.
      return { ...state, settings: event.settings };
  }
}
