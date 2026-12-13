import { performance } from 'node:perf_hooks';

const requestCount = 12;
const concurrency = 3;
const timeoutMs = 3000;
const baseUrl = new URL(
  process.env.LOAD_TEST_BASE_URL ?? 'http://127.0.0.1:3001',
);

if (
  !['localhost', '127.0.0.1', '[::1]'].includes(baseUrl.hostname) ||
  baseUrl.username ||
  baseUrl.password
) {
  throw new Error(
    'The load check is restricted to localhost; it will not send requests to remote hosts.',
  );
}

const endpoint = new URL('/v1/courses?page=1&limit=10', baseUrl);
const durations = [];
const failures = [];
let nextRequest = 0;

async function worker() {
  while (nextRequest < requestCount) {
    const requestNumber = nextRequest++;
    const startedAt = performance.now();

    try {
      const response = await fetch(endpoint, {
        signal: AbortSignal.timeout(timeoutMs),
      });
      await response.arrayBuffer();
      durations[requestNumber] = performance.now() - startedAt;

      if (!response.ok) {
        failures.push(`request ${requestNumber + 1}: HTTP ${response.status}`);
      }
    } catch (error) {
      durations[requestNumber] = performance.now() - startedAt;
      failures.push(`request ${requestNumber + 1}: ${error.message}`);
    }
  }
}

const runStartedAt = performance.now();
await Promise.all(Array.from({ length: concurrency }, () => worker()));
const totalDurationMs = performance.now() - runStartedAt;
const sortedDurations = [...durations].sort((a, b) => a - b);
const p95Index = Math.max(0, Math.ceil(sortedDurations.length * 0.95) - 1);
const averageMs =
  durations.reduce((total, duration) => total + duration, 0) / durations.length;

console.log(`Target: ${endpoint}`);
console.log(
  `Requests: ${requestCount}; concurrency: ${concurrency}; duration: ${totalDurationMs.toFixed(1)} ms`,
);
console.log(
  `Responses: ${requestCount - failures.length} successful; ${failures.length} failed`,
);
console.log(
  `Latency: average ${averageMs.toFixed(1)} ms; p95 ${sortedDurations[p95Index].toFixed(1)} ms`,
);

for (const failure of failures) {
  console.error(failure);
}

if (failures.length > 0) {
  process.exitCode = 1;
}
