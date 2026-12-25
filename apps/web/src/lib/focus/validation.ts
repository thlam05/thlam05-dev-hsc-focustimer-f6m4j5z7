export const TITLE_MAX = 80;
export const MINUTES_MIN = 1;
export const MINUTES_MAX = 60;

export const TITLE_EMPTY_ERROR = "Enter a task title.";
export const TITLE_LONG_ERROR = "Use 80 characters or fewer.";
export const MINUTES_ERROR = "Enter a whole number from 1 to 60.";

export type TitleResult = { ok: true; title: string } | { ok: false; error: string };
export type MinutesResult = { ok: true; value: number } | { ok: false; error: string };

export function validateTitle(raw: string): TitleResult {
  const title = raw.trim();
  if (title.length === 0) return { ok: false, error: TITLE_EMPTY_ERROR };
  if (title.length > TITLE_MAX) return { ok: false, error: TITLE_LONG_ERROR };
  return { ok: true, title };
}

export function validateMinutes(raw: string | number): MinutesResult {
  const text = String(raw).trim();
  if (!/^\d+$/.test(text)) return { ok: false, error: MINUTES_ERROR };
  const value = Number(text);
  if (value < MINUTES_MIN || value > MINUTES_MAX) return { ok: false, error: MINUTES_ERROR };
  return { ok: true, value };
}
