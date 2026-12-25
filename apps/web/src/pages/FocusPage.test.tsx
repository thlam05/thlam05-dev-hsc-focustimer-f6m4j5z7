import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import axe from "axe-core";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { STORAGE_ERROR, STORAGE_KEY, localDate } from "@/lib/focus";
import FocusPage from "./FocusPage";

beforeEach(() => window.localStorage.clear());
afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe("FocusPage", () => {
  it("lets a long unbroken task title wrap inside its row", async () => {
    const user = userEvent.setup();
    render(<FocusPage />);
    const title = "W".repeat(80);
    await user.type(screen.getByLabelText("Task title"), `${title}{Enter}`);
    const text = screen.getByText(title);
    expect(text).toHaveClass("block", "min-w-0", "break-words", "[overflow-wrap:anywhere]");
    expect(text.closest("label")).toHaveClass("min-w-0", "flex-1");
    expect(screen.getByRole("button", { name: `Delete ${title}` })).toHaveClass("shrink-0");
  });

  it("shows the empty state and the finished counter at zero", () => {
    render(<FocusPage />);
    expect(screen.getByText("No tasks yet.")).toBeInTheDocument();
    expect(screen.getByText("Focus")).toBeInTheDocument();
    expect(screen.getByLabelText("Focus sessions finished today")).toHaveTextContent("0");
  });

  it("adds a task with Enter, marks it done and deletes it", async () => {
    const user = userEvent.setup();
    render(<FocusPage />);
    await user.type(screen.getByLabelText("Task title"), "Write report{Enter}");
    expect(screen.getByText("Write report")).toBeInTheDocument();
    expect(screen.getByLabelText("Task title")).toHaveValue("");

    await user.click(screen.getByRole("checkbox", { name: "Write report" }));
    expect(screen.getByText("Write report")).toHaveClass("line-through");

    await user.click(screen.getByRole("button", { name: "Delete Write report" }));
    expect(screen.getByText("No tasks yet.")).toBeInTheDocument();
  });

  it("renders task titles as text, not markup", async () => {
    const user = userEvent.setup();
    const { container } = render(<FocusPage />);
    await user.type(screen.getByLabelText("Task title"), "<b>bold</b>");
    await user.click(screen.getByRole("button", { name: "Add task" }));
    expect(screen.getByText("<b>bold</b>")).toBeInTheDocument();
    expect(container.querySelector("li b")).toBeNull();
  });

  it("rejects an empty and an over-long title, keeping the text", async () => {
    const user = userEvent.setup();
    render(<FocusPage />);
    await user.click(screen.getByRole("button", { name: "Add task" }));
    const input = screen.getByLabelText("Task title");
    expect(input).toHaveAccessibleDescription("Enter a task title.");

    const long = "a".repeat(81);
    await user.type(input, long);
    await user.click(screen.getByRole("button", { name: "Add task" }));
    expect(screen.getByText("Use 80 characters or fewer.")).toBeInTheDocument();
    expect(input).toHaveValue(long);
  });

  it("validates and saves settings", async () => {
    const user = userEvent.setup();
    render(<FocusPage />);
    const focus = screen.getByLabelText("Focus minutes");
    await user.clear(focus);
    await user.type(focus, "61");
    await user.click(screen.getByRole("button", { name: "Save settings" }));
    expect(screen.getByText("Enter a whole number from 1 to 60.")).toBeInTheDocument();

    await user.clear(focus);
    await user.type(focus, "10");
    await user.click(screen.getByRole("button", { name: "Save settings" }));
    expect(screen.getByText("Settings saved.")).toBeInTheDocument();
    expect(screen.getByText("10:00")).toBeInTheDocument();
  });

  it("counts a finished focus session and switches to Break", () => {
    vi.useFakeTimers();
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        tasks: [],
        settings: { focusMin: 1, breakMin: 1 },
        count: { date: localDate(Date.now()), n: 0 },
      }),
    );
    render(<FocusPage />);
    act(() => screen.getByRole("button", { name: "Start" }).click());
    act(() => {
      vi.advanceTimersByTime(60_500);
    });
    expect(screen.getByText("Break")).toBeInTheDocument();
    expect(screen.getByLabelText("Focus sessions finished today")).toHaveTextContent("1");
  });

  it("tells the user when data cannot be saved", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    render(<FocusPage />);
    expect(screen.getByText(STORAGE_ERROR)).toBeInTheDocument();
  });

  it("has no axe violations", async () => {
    const { container } = render(<FocusPage />);
    const results = await axe.run(container, { rules: { "color-contrast": { enabled: false } } });
    expect(results.violations).toEqual([]);
  });
});
