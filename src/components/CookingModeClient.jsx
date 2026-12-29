"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Timer, Play, Pause, RotateCcw } from "lucide-react";
import { saveCookingSession } from "@/lib/actions/history";

export default function CookingModeClient({
  dish,
  version,
  steps = [],
  isSignedIn = false,
}) {
  const storageKey = `cook_state_${version.id}`;
  const [stepIdx, setStepIdx] = useState(0);
  const [servings, setServings] = useState(version.servings || 4);
  const [skillLevel, setSkillLevel] = useState("beginner");
  const [wakeLockActive, setWakeLockActive] = useState(false);

  // Multiple sleep-safe timers based on endTime timestamp
  const [timers, setTimers] = useState([]);
  const [now, setNow] = useState(null);
  const [alarmedIds, setAlarmedIds] = useState({});
  const [newMinutes, setNewMinutes] = useState(5);
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");

  function playBeep() {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(880, ctx.currentTime);
      osc.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.5);
    } catch {}
  }

  // Restore step & timers on reload
  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (typeof parsed.stepIdx === "number") setStepIdx(parsed.stepIdx);
        if (Array.isArray(parsed.timers)) setTimers(parsed.timers);
      }
    } catch {}
  }, [storageKey]);

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify({ stepIdx, timers }));
    } catch {}
  }, [storageKey, stepIdx, timers]);

  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => {
      const current = Date.now();
      setNow(current);
      setTimers((prev) =>
        prev.map((t) => {
          if (t.running && t.endTime && current >= t.endTime && !alarmedIds[t.id]) {
            playBeep();
            setAlarmedIds((a) => ({ ...a, [t.id]: true }));
          }
          return t;
        })
      );
    }, 500);
    return () => clearInterval(id);
  }, [alarmedIds]);

  async function toggleWakeLock() {
    if (!("wakeLock" in navigator)) return;
    try {
      await navigator.wakeLock.request("screen");
      setWakeLockActive(true);
    } catch {
      setWakeLockActive(false);
    }
  }

  function addTimer() {
    const durationMs = Math.max(1, Number(newMinutes)) * 60 * 1000;
    setTimers((prev) => [
      ...prev,
      {
        id: Date.now(),
        label: `Timer ${prev.length + 1} (${newMinutes}m)`,
        durationMs,
        remainingMs: durationMs,
        endTime: Date.now() + durationMs,
        running: true,
      },
    ]);
  }

  function toggleTimer(id) {
    setTimers((prev) =>
      prev.map((t) => {
        if (t.id !== id) return t;
        if (t.running) {
          return {
            ...t,
            running: false,
            remainingMs: Math.max(0, t.endTime - Date.now()),
            endTime: null,
          };
        }
        return {
          ...t,
          running: true,
          endTime: Date.now() + t.remainingMs,
        };
      })
    );
  }

  function resetTimer(id) {
    setTimers((prev) =>
      prev.map((t) =>
        t.id === id
          ? { ...t, running: false, remainingMs: t.durationMs, endTime: null }
          : t
      )
    );
  }

  function formatRemaining(t) {
    const currentNow = now ?? Date.now();
    const ms = t.running && t.endTime ? Math.max(0, t.endTime - currentNow) : t.remainingMs;
    const totalSec = Math.ceil(ms / 1000);
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }

  const currentStep = steps[stepIdx];
  const isLast = stepIdx >= steps.length - 1;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-stone-200 bg-white p-4">
        <div>
          <h1 className="text-xl font-bold text-stone-900">
            {dish.title} <span className="text-sm font-normal text-stone-500">({version.version_name})</span>
          </h1>
          <p className="text-xs text-stone-500">
            Step {Math.min(stepIdx + 1, Math.max(1, steps.length))} of {Math.max(1, steps.length)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <label className="flex items-center gap-1">
            Servings:
            <input
              type="number"
              min="1"
              value={servings}
              onChange={(e) => setServings(Number(e.target.value) || 1)}
              className="w-16 rounded border border-stone-300 px-2 py-1"
            />
          </label>
          <select
            value={skillLevel}
            onChange={(e) => setSkillLevel(e.target.value)}
            className="rounded border border-stone-300 px-2 py-1"
          >
            <option value="beginner">Beginner help</option>
            <option value="intermediate">Intermediate</option>
          </select>
          <button
            type="button"
            onClick={toggleWakeLock}
            className="rounded border border-stone-300 px-2.5 py-1 hover:bg-stone-50"
          >
            {wakeLockActive ? "Screen kept on" : "Keep screen on"}
          </button>
        </div>
      </div>

      {/* Step card */}
      <div className="rounded-2xl border border-stone-200 bg-white p-6 sm:p-8 space-y-4">
        {currentStep ? (
          <>
            <p className="text-xl leading-relaxed text-stone-900">
              {currentStep.instruction}
            </p>
            {skillLevel === "beginner" && currentStep.beginner_tip && (
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
                <strong>Beginner tip:</strong> {currentStep.beginner_tip}
              </div>
            )}
          </>
        ) : (
          <p className="text-stone-500">No steps listed for this recipe.</p>
        )}

        <div className="flex justify-between pt-4">
          <button
            type="button"
            disabled={stepIdx === 0}
            onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
            className="inline-flex items-center gap-1 rounded-lg border border-stone-300 px-4 py-2 text-sm font-medium disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            Previous
          </button>
          <button
            type="button"
            disabled={isLast}
            onClick={() => setStepIdx((i) => Math.min(steps.length - 1, i + 1))}
            className="inline-flex items-center gap-1 rounded-lg bg-orange-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-40"
          >
            Next
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Multiple manual timers */}
      <div className="rounded-xl border border-stone-200 bg-white p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="inline-flex items-center gap-2 text-sm font-semibold text-stone-900">
            <Timer className="h-4 w-4 text-orange-600" aria-hidden="true" />
            Timers (sleep-safe)
          </h2>
          <div className="flex items-center gap-2">
            <input
              type="number"
              min="1"
              value={newMinutes}
              onChange={(e) => setNewMinutes(Number(e.target.value) || 1)}
              className="w-16 rounded border border-stone-300 px-2 py-1 text-sm"
            />
            <span className="text-xs text-stone-500">min</span>
            <button
              type="button"
              onClick={addTimer}
              className="rounded-lg bg-stone-900 px-3 py-1.5 text-xs font-medium text-white"
            >
              Add timer
            </button>
          </div>
        </div>

        <div className="grid gap-2 sm:grid-cols-2">
          {timers.map((t) => {
            const rem = formatRemaining(t);
            const done = rem === "00:00";
            return (
              <div
                key={t.id}
                className={`flex items-center justify-between rounded-lg border p-3 ${
                  done ? "border-red-300 bg-red-50" : "border-stone-200 bg-stone-50"
                }`}
              >
                <div>
                  <div className="text-xs text-stone-500">{t.label}</div>
                  <div className="font-mono text-lg font-bold text-stone-900">
                    {rem} {done && "· Done!"}
                  </div>
                </div>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => toggleTimer(t.id)}
                    aria-label={t.running ? "Pause timer" : "Resume timer"}
                    className="rounded border border-stone-300 bg-white p-1.5"
                  >
                    {t.running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => resetTimer(t.id)}
                    aria-label="Reset timer"
                    className="rounded border border-stone-300 bg-white p-1.5"
                  >
                    <RotateCcw className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Save to history */}
      {isSignedIn && (
        <form
          action={async (fd) => {
            setError("");
            try {
              localStorage.removeItem(storageKey);
            } catch {}
            const res = await saveCookingSession(fd);
            if (res?.error) setError(res.error);
          }}
          className="rounded-xl border border-stone-200 bg-white p-5 space-y-3"
        >
          <h2 className="text-sm font-semibold text-stone-900">Finish &amp; save to cooking history</h2>
          <input type="hidden" name="versionId" value={version.id} />
          <input type="hidden" name="revisionId" value={version.current_revision_id || ""} />
          <input type="hidden" name="servings" value={servings} />
          {error && <p className="text-xs text-red-700">{error}</p>}
          <textarea
            name="notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={2}
            placeholder="Personal notes (e.g. added extra garlic, cooked 2 min less)..."
            className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
          />
          <button
            type="submit"
            className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700"
          >
            Finish &amp; save session
          </button>
        </form>
      )}
    </div>
  );
}
