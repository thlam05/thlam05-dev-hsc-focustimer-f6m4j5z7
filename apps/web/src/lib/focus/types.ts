export interface Task {
  id: string;
  title: string;
  done: boolean;
}

export interface Settings {
  focusMin: number;
  breakMin: number;
}

export interface DailyCount {
  /** Local date, YYYY-MM-DD. */
  date: string;
  n: number;
}

export interface Stored {
  tasks: Task[];
  settings: Settings;
  count: DailyCount;
}

export const DEFAULT_SETTINGS: Settings = { focusMin: 25, breakMin: 5 };
