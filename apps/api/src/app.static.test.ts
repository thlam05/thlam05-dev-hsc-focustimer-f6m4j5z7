import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import request from "supertest";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp } from "./app";

afterEach(() => vi.restoreAllMocks());

describe("built web client", () => {
  it("is served, with index.html as the fallback, when web/dist exists", async () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "focus-api-"));
    fs.mkdirSync(path.join(root, "api"));
    fs.mkdirSync(path.join(root, "web", "dist"), { recursive: true });
    fs.writeFileSync(path.join(root, "web", "dist", "index.html"), "<p>focus app</p>");
    vi.spyOn(process, "cwd").mockReturnValue(path.join(root, "api"));

    const app = createApp();
    const index = await request(app).get("/");
    expect(index.status).toBe(200);
    expect(index.text).toContain("focus app");
    const deep = await request(app).get("/some/route");
    expect(deep.text).toContain("focus app");
    expect((await request(app).get("/api/health")).body).toEqual({ status: "ok" });

    fs.rmSync(root, { recursive: true, force: true });
  });

  it("is skipped when web/dist is missing", async () => {
    vi.spyOn(process, "cwd").mockReturnValue(path.join(os.tmpdir(), "focus-api-missing", "api"));
    const res = await request(createApp()).get("/");
    expect(res.status).toBe(404);
  });
});
