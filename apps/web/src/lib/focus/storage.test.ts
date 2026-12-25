import { STORAGE_ERROR, STORAGE_KEY, defaultStored, loadStored, saveStored } from "./storage";

const TODAY = "2026-01-10";
const store = (value: unknown) => ({ getItem: () => (typeof value === "string" ? value : JSON.stringify(value)) });

describe("loadStored", () => {
  it("returns defaults when nothing is saved", () => {
    expect(loadStored(TODAY, { getItem: () => null })).toEqual({ stored: defaultStored(TODAY), available: true });
  });

  it("defaults 25/5 and empty tasks", () => {
    expect(defaultStored(TODAY).settings).toEqual({ focusMin: 25, breakMin: 5 });
  });

  it("round-trips valid data", () => {
    const data = {
      tasks: [{ id: "a", title: "x", done: true }],
      settings: { focusMin: 30, breakMin: 10 },
      count: { date: TODAY, n: 3 },
    };
    expect(loadStored(TODAY, store(data))).toEqual({ stored: data, available: true });
  });

  it("tolerates damaged JSON", () => {
    expect(loadStored(TODAY, store("{not json")).stored).toEqual(defaultStored(TODAY));
  });

  it.each([null, 5, "str", []])("tolerates wrong top-level shape %j", (v) => {
    expect(loadStored(TODAY, store(JSON.stringify(v))).stored).toEqual(defaultStored(TODAY));
  });

  it("drops bad tasks and bad settings field by field", () => {
    const { stored } = loadStored(
      TODAY,
      store({
        tasks: [{ id: "a", title: "ok", done: false }, { id: 1 }, null],
        settings: { focusMin: 0, breakMin: "x" },
        count: { date: "garbage", n: 2 },
      }),
    );
    expect(stored.tasks).toHaveLength(1);
    expect(stored.settings).toEqual({ focusMin: 25, breakMin: 5 });
    expect(stored.count).toEqual({ date: TODAY, n: 0 });
  });

  it("ignores non-array tasks and negative or fractional counts", () => {
    expect(loadStored(TODAY, store({ tasks: "no", count: { date: TODAY, n: -1 } })).stored.tasks).toEqual([]);
    expect(loadStored(TODAY, store({ count: { date: TODAY, n: 1.5 } })).stored.count.n).toBe(0);
  });

  it("reads count as 0 on a new local date", () => {
    const { stored } = loadStored(TODAY, store({ count: { date: "2026-01-09", n: 7 } }));
    expect(stored.count).toEqual({ date: TODAY, n: 0 });
  });

  it("reports unavailable when storage throws", () => {
    const blocked = {
      getItem: () => {
        throw new Error("denied");
      },
    };
    expect(loadStored(TODAY, blocked)).toEqual({ stored: defaultStored(TODAY), available: false });
  });

  it("uses window.localStorage by default", () => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ settings: { focusMin: 7, breakMin: 3 } }));
    expect(loadStored(TODAY).stored.settings.focusMin).toBe(7);
    window.localStorage.clear();
  });
});

describe("saveStored", () => {
  it("writes JSON under the key", () => {
    const setItem = vi.fn();
    expect(saveStored(defaultStored(TODAY), { setItem })).toBe(true);
    expect(setItem).toHaveBeenCalledWith(STORAGE_KEY, JSON.stringify(defaultStored(TODAY)));
  });

  it("returns false when the browser refuses", () => {
    const setItem = () => {
      throw new Error("quota");
    };
    expect(saveStored(defaultStored(TODAY), { setItem })).toBe(false);
    expect(STORAGE_ERROR).toBe("Your data cannot be saved in this browser.");
  });

  it("uses window.localStorage by default", () => {
    expect(saveStored(defaultStored(TODAY))).toBe(true);
    expect(window.localStorage.getItem(STORAGE_KEY)).not.toBeNull();
    window.localStorage.clear();
  });
});
