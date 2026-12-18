// File: server/services/ratelimit.service.js
// Purpose: Serial task queue throttling outgoing MAL requests (3 per second, 60 per minute).

const LIMITS = [
  { max: 3, windowMs: 1000 },
  { max: 60, windowMs: 60000 },
];

const MAX_WINDOW_MS = Math.max(...LIMITS.map((limit) => limit.windowMs));

let timestamps = [];
let chain = Promise.resolve();

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function computeWait(now) {
  let wait = 0;
  for (const { max, windowMs } of LIMITS) {
    const recent = timestamps.filter((time) => now - time < windowMs);
    if (recent.length >= max) {
      const oldestCounted = recent[recent.length - max];
      wait = Math.max(wait, oldestCounted + windowMs - now);
    }
  }
  return wait;
}

export function schedule(task) {
  const run = chain.then(async () => {
    const wait = computeWait(Date.now());
    if (wait > 0) await sleep(wait);

    const now = Date.now();
    timestamps = timestamps.filter((time) => now - time < MAX_WINDOW_MS);
    timestamps.push(now);

    return task();
  });

  chain = run.catch(() => {});
  return run;
}