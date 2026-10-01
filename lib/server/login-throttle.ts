// In-memory, so limits reset on restart and only hold for a single app process.
const WINDOW_MS = 15 * 60 * 1000;
const MAX_PER_EMAIL = 5;
const MAX_PER_IP = 20;
const MAX_TRACKED_KEYS = 10_000;

const failures = new Map<string, number[]>();

function recent(key: string, now: number) {
  const kept = (failures.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
  if (kept.length) failures.set(key, kept);
  else failures.delete(key);
  return kept;
}

export function isLoginBlocked(email: string, ip: string, now = Date.now()) {
  return recent(`e:${email}`, now).length >= MAX_PER_EMAIL || recent(`i:${ip}`, now).length >= MAX_PER_IP;
}

export function recordLoginFailure(email: string, ip: string, now = Date.now()) {
  if (failures.size >= MAX_TRACKED_KEYS) {
    for (const key of failures.keys()) recent(key, now);
    if (failures.size >= MAX_TRACKED_KEYS) failures.clear();
  }
  for (const key of [`e:${email}`, `i:${ip}`]) {
    failures.set(key, [...recent(key, now), now]);
  }
}

export function clearLoginFailures(email: string) {
  failures.delete(`e:${email}`);
}

export function resetLoginThrottle() {
  failures.clear();
}
