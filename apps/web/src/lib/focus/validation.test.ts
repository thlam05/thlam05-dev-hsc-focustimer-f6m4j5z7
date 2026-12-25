import { validateMinutes, validateTitle } from "./validation";

describe("validateTitle", () => {
  it("trims and accepts", () => {
    expect(validateTitle("  Write  ")).toEqual({ ok: true, title: "Write" });
  });
  it("rejects blank and spaces-only", () => {
    expect(validateTitle("")).toEqual({ ok: false, error: "Enter a task title." });
    expect(validateTitle("   ")).toEqual({ ok: false, error: "Enter a task title." });
  });
  it("accepts 80 and rejects 81 characters", () => {
    expect(validateTitle("a".repeat(80)).ok).toBe(true);
    expect(validateTitle("a".repeat(81))).toEqual({ ok: false, error: "Use 80 characters or fewer." });
  });
  it("counts length after trimming", () => {
    expect(validateTitle(` ${"a".repeat(80)} `).ok).toBe(true);
  });
});

describe("validateMinutes", () => {
  it.each(["1", "60", " 25 ", 5])("accepts %s", (raw) => {
    expect(validateMinutes(raw).ok).toBe(true);
  });
  it.each(["0", "61", "1.5", "", "  ", "abc", "-3", "1e1"])("rejects %j", (raw) => {
    expect(validateMinutes(raw)).toEqual({ ok: false, error: "Enter a whole number from 1 to 60." });
  });
  it("returns the numeric value", () => {
    expect(validateMinutes("45")).toEqual({ ok: true, value: 45 });
  });
});
