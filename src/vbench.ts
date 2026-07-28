import { performance } from "node:perf_hooks";
import { pathToFileURL } from "node:url";

import { loadVectors } from "./loader.ts";
import type { Vector } from "./loader.ts";
import { summarize } from "./stats.ts";
import type { Summary } from "./stats.ts";

const USAGE = "usage: vbench <vectors.json|vectors.jsonl> [--iters 200] [--top 5] [--json]";

export type Options = {
  file: string;
  iters: number;
  top: number;
  json: boolean;
};

export type Hit = {
  id: string;
  score: number;
};

export type BenchReport = {
  file: string;
  vectors: number;
  dims: number;
  iters: number;
  queries: number;
  latency: Summary;
  top: Hit[];
};

export function cosine(a: number[], b: number[]): number {
  const length = Math.min(a.length, b.length);
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < length; i += 1) {
    const x = a[i] ?? 0;
    const y = b[i] ?? 0;
    dot += x * y;
    normA += x * x;
    normB += y * y;
  }
  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

export function parseArgs(argv: string[]): Options {
  const options: Options = { file: "", iters: 200, top: 5, json: false };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i] ?? "";
    if (arg === "--json") {
      options.json = true;
    } else if (arg === "--iters" || arg === "--top") {
      const value = argv[i + 1];
      if (value === undefined) throw new Error(`${arg} needs a value`);
      const parsed = Number.parseInt(value, 10);
      if (!Number.isInteger(parsed) || parsed <= 0) {
        throw new Error(`${arg} must be a positive integer`);
      }
      if (arg === "--iters") options.iters = parsed;
      else options.top = parsed;
      i += 1;
    } else if (arg.startsWith("-")) {
      throw new Error(`unknown flag: ${arg}`);
    } else if (options.file === "") {
      options.file = arg;
    } else {
      throw new Error(`unexpected argument: ${arg}`);
    }
  }
  return options;
}

export function runBench(vectors: Vector[], iters: number, top: number, file: string): BenchReport {
  if (vectors.length < 2) throw new Error("need at least two vectors to score");
  const dims = vectors[0]?.values.length ?? 0;
  const latencies: number[] = [];
  let hits: Hit[] = [];
  for (let iter = 0; iter < iters; iter += 1) {
    const query = vectors[iter % vectors.length] as Vector;
    const start = performance.now();
    const scores: Hit[] = [];
    for (const candidate of vectors) {
      if (candidate.id === query.id) continue;
      scores.push({ id: candidate.id, score: cosine(query.values, candidate.values) });
    }
    scores.sort((a, b) => b.score - a.score);
    latencies.push(performance.now() - start);
    hits = scores.slice(0, top);
  }
  return {
    file,
    vectors: vectors.length,
    dims,
    iters,
    queries: iters,
    latency: summarize(latencies),
    top: hits,
  };
}

export function formatReport(report: BenchReport): string {
  const lines = [
    `file: ${report.file}`,
    `vectors: ${report.vectors}  dims: ${report.dims}  iters: ${report.iters}`,
    `latency ms  mean ${report.latency.mean.toFixed(3)}  p50 ${report.latency.p50.toFixed(3)}  p95 ${report.latency.p95.toFixed(3)}  max ${report.latency.max.toFixed(3)}`,
    "",
    "top matches for the last query",
  ];
  report.top.forEach((hit, index) => {
    lines.push(`  ${index + 1}. ${hit.id}  ${hit.score.toFixed(4)}`);
  });
  return lines.join("\n");
}

export async function main(argv: string[]): Promise<number> {
  if (argv.includes("--help") || argv.includes("-h")) {
    console.log(USAGE);
    return 0;
  }
  let options: Options;
  try {
    options = parseArgs(argv);
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    console.error(USAGE);
    return 2;
  }
  if (options.file === "") {
    console.error(USAGE);
    return 2;
  }
  try {
    const vectors = await loadVectors(options.file);
    const report = runBench(vectors, options.iters, options.top, options.file);
    if (options.json) {
      console.log(JSON.stringify(report, null, 2));
    } else {
      console.log(formatReport(report));
    }
    return 0;
  } catch (error) {
    console.error(`vbench: ${error instanceof Error ? error.message : String(error)}`);
    return 1;
  }
}

const entry = process.argv[1];
if (entry !== undefined && import.meta.url === pathToFileURL(entry).href) {
  const code = await main(process.argv.slice(2));
  process.exitCode = code;
}
