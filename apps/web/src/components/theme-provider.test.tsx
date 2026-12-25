import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ThemeProvider, useTheme } from "./theme-provider";

function Probe() {
  const { theme, setTheme } = useTheme();
  return (
    <>
      <p>theme:{theme}</p>
      <button onClick={() => setTheme("dark")}>dark</button>
      <button onClick={() => setTheme("light")}>light</button>
      <button onClick={() => setTheme("system")}>system</button>
    </>
  );
}

type Listener = () => void;

function mockMedia(matches: boolean) {
  const listeners = new Set<Listener>();
  const media = {
    matches,
    addEventListener: (_: string, l: Listener) => listeners.add(l),
    removeEventListener: (_: string, l: Listener) => listeners.delete(l),
  };
  vi.stubGlobal("matchMedia", () => media);
  return {
    listeners,
    flip(next: boolean) {
      media.matches = next;
      listeners.forEach((l) => l());
    },
  };
}

beforeEach(() => {
  window.localStorage.clear();
  document.documentElement.className = "";
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("ThemeProvider", () => {
  it("defaults to system and follows the OS preference", () => {
    const media = mockMedia(true);
    render(
      <ThemeProvider>
        <Probe />
      </ThemeProvider>,
    );
    expect(screen.getByText("theme:system")).toBeInTheDocument();
    expect(document.documentElement).toHaveClass("dark");
    act(() => media.flip(false));
    expect(document.documentElement).not.toHaveClass("dark");
    expect(document.documentElement.style.colorScheme).toBe("light");
  });

  it("applies and stores an explicit choice, and stops listening to the OS", async () => {
    const media = mockMedia(false);
    const user = userEvent.setup();
    render(
      <ThemeProvider>
        <Probe />
      </ThemeProvider>,
    );
    expect(media.listeners.size).toBe(1);
    await user.click(screen.getByText("dark"));
    expect(document.documentElement).toHaveClass("dark");
    expect(window.localStorage.getItem("theme")).toBe("dark");
    expect(media.listeners.size).toBe(0);
    await user.click(screen.getByText("light"));
    expect(document.documentElement).not.toHaveClass("dark");
    await user.click(screen.getByText("system"));
    expect(media.listeners.size).toBe(1);
  });

  it("reads a stored choice and ignores an invalid one", () => {
    mockMedia(false);
    window.localStorage.setItem("theme", "dark");
    const first = render(
      <ThemeProvider>
        <Probe />
      </ThemeProvider>,
    );
    expect(screen.getByText("theme:dark")).toBeInTheDocument();
    first.unmount();
    window.localStorage.setItem("theme", "purple");
    render(
      <ThemeProvider defaultTheme="light">
        <Probe />
      </ThemeProvider>,
    );
    expect(screen.getByText("theme:light")).toBeInTheDocument();
  });

  it("keeps working when storage is blocked", async () => {
    mockMedia(false);
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    const user = userEvent.setup();
    render(
      <ThemeProvider>
        <Probe />
      </ThemeProvider>,
    );
    expect(screen.getByText("theme:system")).toBeInTheDocument();
    await user.click(screen.getByText("dark"));
    expect(screen.getByText("theme:dark")).toBeInTheDocument();
  });

  it("has an inert default context outside a provider", async () => {
    const user = userEvent.setup();
    render(<Probe />);
    await user.click(screen.getByText("dark"));
    expect(screen.getByText("theme:system")).toBeInTheDocument();
  });
});
