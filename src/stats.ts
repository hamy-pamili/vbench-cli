export type Summary = {
  count: number;
  mean: number;
  p50: number;
  p95: number;
  max: number;
};

export function mean(samples: number[]): number {
  if (samples.length === 0) return Number.NaN;
  let total = 0;
  for (const sample of samples) total += sample;
  return total / samples.length;
}

export function percentile(samples: number[], p: number): number {
  if (samples.length === 0) return Number.NaN;
  const clamped = Math.min(100, Math.max(0, p));
  const sorted = [...samples].sort((a, b) => a - b);
  const rank = Math.ceil((clamped / 100) * sorted.length) - 1;
  const index = Math.min(sorted.length - 1, Math.max(0, rank));
  return sorted[index] as number;
}

export function summarize(samples: number[]): Summary {
  return {
    count: samples.length,
    mean: mean(samples),
    p50: percentile(samples, 50),
    p95: percentile(samples, 95),
    max: samples.length === 0 ? Number.NaN : Math.max(...samples),
  };
}
