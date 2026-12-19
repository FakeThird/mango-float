// File: server/services/ratelimit.service.js
// Purpose: Serial task queues that throttle outgoing requests to configured limits; one queue per provider.

const MAL_DEFAULT_LIMITS = [
  { max: 3, windowMs: 1000 },
  { max: 60, windowMs: 60000 },
];

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export function createLimiter(limits) {
  const maxWindowMs = Math.max(...limits.map((limit) => limit.windowMs));
  let timestamps = [];
  let chain = Promise.resolve();

  function computeWait(now) {
    let wait = 0;

    for (const { max, windowMs } of limits) {
      const recent = timestamps.filter((time) => now - time < windowMs);

      if (recent.length >= max) {
        const oldestCounted = recent[recent.length - max];
        wait = Math.max(wait, oldestCounted + windowMs - now);
      }
    }

    return wait;
  }

  return function schedule(task) {
    const run = chain.then(async () => {
      const wait = computeWait(Date.now());
      if (wait > 0) await sleep(wait);

      const now = Date.now();
      timestamps = timestamps.filter((time) => now - time < maxWindowMs);
      timestamps.push(now);

      return task();
    });

    chain = run.catch(() => {});
    return run;
  };
}

export const schedule = createLimiter(MAL_DEFAULT_LIMITS);