import { useEffect, useReducer, useState, type FormEvent } from "react";
import { CenteredLayout } from "@/components/layout/centered-layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  STORAGE_ERROR,
  countFor,
  createTimer,
  isRunning,
  loadStored,
  localDate,
  remainingMs,
  saveStored,
  timerReducer,
  validateMinutes,
  validateTitle,
  type Task,
} from "@/lib/focus";

function formatClock(ms: number) {
  const total = Math.ceil(ms / 1000);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export default function FocusPage() {
  const [loaded] = useState(() => loadStored(localDate(Date.now())));
  const [tasks, setTasks] = useState<Task[]>(loaded.stored.tasks);
  const [timer, dispatch] = useReducer(timerReducer, undefined, () =>
    createTimer(loaded.stored.settings, loaded.stored.count),
  );
  const [now, setNow] = useState(() => Date.now());
  const [storageError, setStorageError] = useState(!loaded.available);

  const [title, setTitle] = useState("");
  const [titleError, setTitleError] = useState("");
  const [focusText, setFocusText] = useState(String(timer.settings.focusMin));
  const [breakText, setBreakText] = useState(String(timer.settings.breakMin));
  const [focusError, setFocusError] = useState("");
  const [breakError, setBreakError] = useState("");
  const [settingsSaved, setSettingsSaved] = useState(false);

  const running = isRunning(timer);
  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      const t = Date.now();
      setNow(t);
      dispatch({ type: "tick", now: t });
    }, 250);
    return () => window.clearInterval(id);
  }, [running]);

  const { settings, count } = timer;
  useEffect(() => {
    setStorageError(!saveStored({ tasks, settings, count }));
  }, [tasks, settings, count]);

  function send(type: "start" | "pause") {
    const t = Date.now();
    setNow(t);
    dispatch({ type, now: t });
  }

  function addTask(e: FormEvent) {
    e.preventDefault();
    const result = validateTitle(title);
    if (!result.ok) {
      setTitleError(result.error);
      return;
    }
    setTitleError("");
    setTasks((t) => [...t, { id: crypto.randomUUID(), title: result.title, done: false }]);
    setTitle("");
  }

  function saveSettings(e: FormEvent) {
    e.preventDefault();
    const focus = validateMinutes(focusText);
    const rest = validateMinutes(breakText);
    setFocusError(focus.ok ? "" : focus.error);
    setBreakError(rest.ok ? "" : rest.error);
    setSettingsSaved(false);
    if (!focus.ok || !rest.ok) return;
    dispatch({ type: "settings", settings: { focusMin: focus.value, breakMin: rest.value } });
    setSettingsSaved(true);
  }

  const modeLabel = timer.phase.startsWith("break") ? "Break" : "Focus";
  const remaining = remainingMs(timer, now);

  return (
    <CenteredLayout wide>
      <div className="w-full min-w-0 space-y-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-xl">Timer</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p role="status" className="text-sm text-muted-foreground">
              Mode: <span className="font-medium text-foreground">{modeLabel}</span>
            </p>
            <p className="text-5xl font-semibold tabular-nums" aria-label={`Time left ${formatClock(remaining)}`}>
              {formatClock(remaining)}
            </p>
            <p role="status" className="min-h-5 text-sm">
              {timer.message ?? ""}
            </p>
            <div className="flex flex-wrap gap-2">
              {running ? (
                <Button className="min-h-11" onClick={() => send("pause")}>
                  Pause
                </Button>
              ) : (
                <Button className="min-h-11" onClick={() => send("start")}>
                  Start
                </Button>
              )}
              <Button className="min-h-11" variant="outline" onClick={() => {
                  setNow(Date.now());
                  dispatch({ type: "reset" });
                }}>
                Reset
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card className="min-w-0">
          <CardHeader>
            <CardTitle className="text-xl">Tasks</CardTitle>
          </CardHeader>
          <CardContent className="min-w-0 space-y-4">
            <form onSubmit={addTask} noValidate className="space-y-2">
              <Label htmlFor="task-title">Task title</Label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <Input
                  id="task-title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  aria-invalid={titleError ? true : undefined}
                  aria-describedby={titleError ? "task-title-error" : undefined}
                  className="min-h-11"
                />
                <Button type="submit" className="min-h-11">
                  Add task
                </Button>
              </div>
              <p id="task-title-error" role="status" className="text-sm text-destructive">
                {titleError}
              </p>
            </form>
            {tasks.length === 0 ? (
              <p className="text-sm text-muted-foreground">No tasks yet.</p>
            ) : (
              <ul className="min-w-0 space-y-2">
                {tasks.map((task) => (
                  <li key={task.id} className="flex min-w-0 items-center gap-3">
                    <Checkbox
                      id={`done-${task.id}`}
                      checked={task.done}
                      onCheckedChange={(v) =>
                        setTasks((all) => all.map((t) => (t.id === task.id ? { ...t, done: v === true } : t)))
                      }
                    />
                    <Label htmlFor={`done-${task.id}`} className="min-w-0 flex-1 block">
                      <span
                        className={`block min-w-0 break-words [overflow-wrap:anywhere] ${task.done ? "text-muted-foreground line-through" : ""}`}
                      >
                        {task.title}
                      </span>
                    </Label>
                    <Button
                      type="button"
                      variant="outline"
                      className="min-h-11 shrink-0"
                      aria-label={`Delete ${task.title}`}
                      onClick={() => setTasks((all) => all.filter((t) => t.id !== task.id))}
                    >
                      Delete
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-xl">Settings</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={saveSettings} noValidate className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="focus-minutes">Focus minutes</Label>
                <Input
                  id="focus-minutes"
                  inputMode="numeric"
                  value={focusText}
                  onChange={(e) => setFocusText(e.target.value)}
                  aria-invalid={focusError ? true : undefined}
                  aria-describedby={focusError ? "focus-minutes-error" : undefined}
                  className="min-h-11"
                />
                <p id="focus-minutes-error" role="status" className="text-sm text-destructive">
                  {focusError}
                </p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="break-minutes">Break minutes</Label>
                <Input
                  id="break-minutes"
                  inputMode="numeric"
                  value={breakText}
                  onChange={(e) => setBreakText(e.target.value)}
                  aria-invalid={breakError ? true : undefined}
                  aria-describedby={breakError ? "break-minutes-error" : undefined}
                  className="min-h-11"
                />
                <p id="break-minutes-error" role="status" className="text-sm text-destructive">
                  {breakError}
                </p>
              </div>
              <Button type="submit" className="min-h-11">
                Save settings
              </Button>
              <p role="status" className="text-sm text-muted-foreground">
                {settingsSaved ? "Settings saved." : ""}
              </p>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-xl">Finished today</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <p>
              <span id="finished-label">Focus sessions finished today</span>:{" "}
              <strong aria-labelledby="finished-label" className="tabular-nums">
                {countFor(count, localDate(now))}
              </strong>
            </p>
            <p role="status" className="text-sm text-destructive">
              {storageError ? STORAGE_ERROR : ""}
            </p>
          </CardContent>
        </Card>
      </div>
    </CenteredLayout>
  );
}
