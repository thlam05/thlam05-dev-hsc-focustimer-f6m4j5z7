import { afterEach, describe, expect, it, vi } from "vitest";

const render = vi.fn();
const createRoot = vi.fn(() => ({ render }));
vi.mock("react-dom/client", () => ({ createRoot }));

afterEach(() => {
  vi.resetModules();
  createRoot.mockClear();
  render.mockClear();
  document.body.innerHTML = "";
});

describe("main", () => {
  it("mounts the app into #root", async () => {
    document.body.innerHTML = '<div id="root"></div>';
    await import("./main");
    expect(createRoot).toHaveBeenCalledWith(document.getElementById("root"));
    expect(render).toHaveBeenCalledTimes(1);
  });

  it("fails loudly when #root is missing", async () => {
    let caught: unknown;
    try {
      await import("./main");
    } catch (err) {
      caught = err;
    }
    expect(caught).toBeInstanceOf(Error);
    expect((caught as Error).message).toBe("Root element not found");
    expect(createRoot).not.toHaveBeenCalled();
  });
});
