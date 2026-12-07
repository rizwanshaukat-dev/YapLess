// Remembers whether the first-run guide has been seen, and which step it reached.
// Kept in storage.local (survives browser restarts) so the guide shows only once.
const KEY = 'tour';

export function normalizeTour(raw) {
  const done = !!(raw && raw.done === true);
  const step = raw && Number.isInteger(raw.step) && raw.step >= 0 ? raw.step : 0;
  return { done, step: done ? 0 : step };
}

export async function loadTour(area) {
  const got = await area.get(KEY);
  return normalizeTour(got?.[KEY]);
}

export async function saveTour(area, state) {
  const next = normalizeTour(state);
  await area.set({ [KEY]: next });
  return next;
}
