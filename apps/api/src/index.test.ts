import { afterEach, describe, expect, it, vi } from "vitest";

const listen = vi.fn((_port: number, cb: () => void) => cb());
vi.mock("./app", () => ({ createApp: () => ({ listen }) }));

afterEach(() => {
  vi.resetModules();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  listen.mockClear();
});

describe("server entry", () => {
  it("listens on PORT", async () => {
    vi.stubEnv("PORT", "5123");
    const log = vi.spyOn(console, "log").mockImplementation(() => undefined);
    await import("./index");
    expect(listen).toHaveBeenCalledWith(5123, expect.any(Function));
    expect(log).toHaveBeenCalledWith("API listening on http://localhost:5123");
  });

  it("defaults to port 5000", async () => {
    vi.stubEnv("PORT", "");
    delete process.env.PORT;
    vi.spyOn(console, "log").mockImplementation(() => undefined);
    await import("./index");
    expect(listen).toHaveBeenCalledWith(5000, expect.any(Function));
  });
});
