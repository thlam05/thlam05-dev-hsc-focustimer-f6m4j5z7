import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { STORAGE_KEY, localDate } from "@/lib/focus";
import FocusPage from "./FocusPage";

function seed(focusMin: number, breakMin: number, tasks: unknown[] = []) {
  window.localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({
      tasks,
      settings: { focusMin, breakMin },
      count: { date: localDate(Date.now()), n: 0 },
    }),
  );
}

const press = (name: string) => act(() => screen.getByRole("button", { name }).click());

beforeEach(() => {
  window.localStorage.clear();
  vi.useFakeTimers();
});
afterEach(() => vi.useRealTimers());

describe("FocusPage timer flow", () => {
  it("pauses, resumes and resets", () => {
    seed(1, 1);
    render(<FocusPage />);
    press("Start");
    act(() => {
      vi.advanceTimersByTime(20_000);
    });
    press("Pause");
    expect(screen.getByRole("button", { name: "Start" })).toBeInTheDocument();
    expect(screen.getByLabelText("Time left 00:40")).toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(30_000);
    });
    expect(screen.getByLabelText("Time left 00:40")).toBeInTheDocument();
    press("Start");
    act(() => {
      vi.advanceTimersByTime(10_000);
    });
    expect(screen.getByLabelText("Time left 00:30")).toBeInTheDocument();
    press("Reset");
    expect(screen.getByLabelText("Time left 01:00")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Start" })).toBeInTheDocument();
  });

  it("announces the end of focus and of the break", () => {
    seed(1, 1);
    render(<FocusPage />);
    press("Start");
    act(() => {
      vi.advanceTimersByTime(61_000);
    });
    expect(screen.getByText("Focus time is over. Your break has started.")).toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(60_000);
    });
    expect(screen.getByText("Break is over. Press Start for the next focus session.")).toBeInTheDocument();
    expect(screen.getByText("Focus")).toBeInTheDocument();
  });

  it("restores saved tasks and toggles their done state", () => {
    seed(25, 5, [{ id: "a", title: "Saved task", done: false }]);
    render(<FocusPage />);
    const box = screen.getByRole("checkbox", { name: "Saved task" });
    act(() => box.click());
    expect(box).toBeChecked();
    expect(JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "{}").tasks[0].done).toBe(true);
    act(() => box.click());
    expect(box).not.toBeChecked();
  });
});
