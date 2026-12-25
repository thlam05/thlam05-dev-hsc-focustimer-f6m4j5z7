import {
  BREAK_OVER_MESSAGE,
  FOCUS_OVER_MESSAGE,
  countFor,
  createTimer,
  isRunning,
  localDate,
  remainingMs,
  timerReducer,
  type TimerEvent,
  type TimerState,
} from "./timer";

const MIN = 60_000;
const T0 = new Date(2026, 0, 10, 10, 0, 0).getTime();
const run = (s: TimerState, ...events: TimerEvent[]) => events.reduce(timerReducer, s);
const fresh = () => createTimer({ focusMin: 25, breakMin: 5 }, { date: localDate(T0), n: 0 });

describe("timer transitions", () => {
  it("focus-ready: start runs, others are no-ops", () => {
    const s = fresh();
    const started = run(s, { type: "start", now: T0 });
    expect(started.phase).toBe("focus-running");
    expect(started.endAt).toBe(T0 + 25 * MIN);
    expect(run(s, { type: "pause", now: T0 })).toBe(s);
    expect(run(s, { type: "tick", now: T0 })).toBe(s);
    expect(run(s, { type: "reset" }).phase).toBe("focus-ready");
  });

  it("focus-running: pause keeps remaining, start is a no-op, reset returns to ready", () => {
    const s = run(fresh(), { type: "start", now: T0 });
    expect(run(s, { type: "start", now: T0 + 1 })).toBe(s);
    const p = run(s, { type: "pause", now: T0 + 10 * MIN });
    expect(p.phase).toBe("focus-paused");
    expect(remainingMs(p, T0 + 99 * MIN)).toBe(15 * MIN);
    expect(run(s, { type: "reset" }).phase).toBe("focus-ready");
    expect(isRunning(s)).toBe(true);
    expect(isRunning(p)).toBe(false);
  });

  it("focus-paused: start resumes with remaining time, reset clears, pause/tick no-ops", () => {
    const p = run(fresh(), { type: "start", now: T0 }, { type: "pause", now: T0 + 10 * MIN });
    const r = run(p, { type: "start", now: T0 + 20 * MIN });
    expect(r.phase).toBe("focus-running");
    expect(r.endAt).toBe(T0 + 35 * MIN);
    expect(run(p, { type: "pause", now: T0 })).toBe(p);
    expect(run(p, { type: "tick", now: T0 + 99 * MIN })).toBe(p);
    expect(run(p, { type: "reset" }).phase).toBe("focus-ready");
  });

  it("focus end: count+1, break starts, message set and kept during break", () => {
    const s = run(fresh(), { type: "start", now: T0 }, { type: "tick", now: T0 + 25 * MIN });
    expect(s.phase).toBe("break-running");
    expect(s.count.n).toBe(1);
    expect(s.message).toBe(FOCUS_OVER_MESSAGE);
    expect(remainingMs(s, T0 + 25 * MIN)).toBe(5 * MIN);
    expect(run(s, { type: "tick", now: T0 + 27 * MIN }).message).toBe(FOCUS_OVER_MESSAGE);
  });

  it("break controls: pause, resume, reset; start is a no-op while running", () => {
    const b = run(fresh(), { type: "start", now: T0 }, { type: "tick", now: T0 + 25 * MIN });
    expect(run(b, { type: "start", now: T0 + 26 * MIN })).toBe(b);
    const p = run(b, { type: "pause", now: T0 + 27 * MIN });
    expect(p.phase).toBe("break-paused");
    expect(run(p, { type: "tick", now: T0 + 99 * MIN })).toBe(p);
    const r = run(p, { type: "start", now: T0 + 30 * MIN });
    expect(r.phase).toBe("break-running");
    expect(r.endAt).toBe(T0 + 33 * MIN);
    const reset = run(p, { type: "reset" });
    expect(reset.phase).toBe("focus-ready");
    expect(reset.count.n).toBe(1);
  });

  it("break end: focus-ready with message; next start clears it", () => {
    const s = run(fresh(), { type: "start", now: T0 }, { type: "tick", now: T0 + 30 * MIN });
    expect(s.phase).toBe("focus-ready");
    expect(s.message).toBe(BREAK_OVER_MESSAGE);
    expect(run(s, { type: "start", now: T0 + 31 * MIN }).message).toBeNull();
  });

  it("reset never changes the count", () => {
    const s = run(fresh(), { type: "start", now: T0 }, { type: "tick", now: T0 + 25 * MIN }, { type: "reset" });
    expect(s.count.n).toBe(1);
  });

  it("tick before the end changes nothing", () => {
    const s = run(fresh(), { type: "start", now: T0 });
    expect(run(s, { type: "tick", now: T0 + MIN })).toBe(s);
  });

  it("pause at the exact end finishes the session instead", () => {
    const s = run(fresh(), { type: "start", now: T0 }, { type: "pause", now: T0 + 25 * MIN });
    expect(s.phase).toBe("break-running");
    expect(s.count.n).toBe(1);
  });
});

describe("settings", () => {
  it("applies immediately when focus-ready", () => {
    const s = run(fresh(), { type: "settings", settings: { focusMin: 10, breakMin: 2 } });
    expect(remainingMs(s, T0)).toBe(10 * MIN);
    expect(run(s, { type: "start", now: T0 }).endAt).toBe(T0 + 10 * MIN);
  });

  it("applies next session while running", () => {
    const s = run(
      fresh(),
      { type: "start", now: T0 },
      { type: "settings", settings: { focusMin: 10, breakMin: 2 } },
    );
    expect(s.endAt).toBe(T0 + 25 * MIN);
    const b = run(s, { type: "tick", now: T0 + 25 * MIN });
    expect(b.endAt).toBe(T0 + 27 * MIN);
  });
});

describe("catch-up and day rollover", () => {
  it("counts a session finished during sleep once", () => {
    const s = run(fresh(), { type: "start", now: T0 }, { type: "tick", now: T0 + 27 * MIN });
    expect(s.phase).toBe("break-running");
    expect(s.count.n).toBe(1);
    expect(remainingMs(s, T0 + 27 * MIN)).toBe(3 * MIN);
    expect(run(s, { type: "tick", now: T0 + 28 * MIN }).count.n).toBe(1);
  });

  it("long sleep past the break ends in focus-ready, counted once", () => {
    const s = run(fresh(), { type: "start", now: T0 }, { type: "tick", now: T0 + 5 * 60 * MIN });
    expect(s.phase).toBe("focus-ready");
    expect(s.message).toBe(BREAK_OVER_MESSAGE);
    expect(s.count.n).toBe(1);
  });

  it("stamps the count with the date the session finished", () => {
    const late = new Date(2026, 0, 10, 23, 50, 0).getTime();
    const s = run(
      createTimer(undefined, { date: "2026-01-10", n: 2 }),
      { type: "start", now: late },
      { type: "tick", now: late + 8 * 60 * MIN },
    );
    expect(s.count).toEqual({ date: "2026-01-11", n: 1 });
  });

  it("keeps counting on the same date", () => {
    const s = createTimer(undefined, { date: localDate(T0), n: 2 });
    const done = run(s, { type: "start", now: T0 }, { type: "tick", now: T0 + 25 * MIN });
    expect(done.count.n).toBe(3);
  });

  it("countFor reads 0 on a new date", () => {
    expect(countFor({ date: "2026-01-10", n: 4 }, "2026-01-10")).toBe(4);
    expect(countFor({ date: "2026-01-10", n: 4 }, "2026-01-11")).toBe(0);
  });

  it("localDate formats with zero padding", () => {
    expect(localDate(new Date(2026, 2, 5, 12).getTime())).toBe("2026-03-05");
  });

  it("createTimer defaults to 25/5", () => {
    expect(createTimer().settings).toEqual({ focusMin: 25, breakMin: 5 });
  });
});
