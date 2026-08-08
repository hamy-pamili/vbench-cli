import test from "node:test";
import assert from "node:assert/strict";

import { cosine, formatReport, parseArgs, runBench } from "../src/vbench.ts";
import { parseVectors } from "../src/loader.ts";
import { mean, percentile, summarize } from "../src/stats.ts";

const SAMPLE = [
  '{"id":"a","values":[1,0,0]}',
  '{"id":"b","values":[0.9,0.1,0]}',
  '{"id":"c","values":[0,1,0]}',
].join("\n");

test("cosine of identical vectors is one", () => {
  assert.ok(Math.abs(cosine([1, 2, 3], [1, 2, 3]) - 1) < 1e-12);
});

test("cosine of orthogonal vectors is zero", () => {
  assert.equal(cosine([1, 0], [0, 1]), 0);
});

test("cosine handles zero vectors", () => {
  assert.equal(cosine([0, 0], [1, 1]), 0);
});

test("parseVectors reads jsonl streams", () => {
  const vectors = parseVectors(SAMPLE);
  assert.deepEqual(vectors.map((vector) => vector.id), ["a", "b", "c"]);
});

test("parseVectors reads a json array", () => {
  const vectors = parseVectors('[{"id":"x","values":[1,2]}]');
  assert.equal(vectors.length, 1);
});

test("parseVectors rejects mixed dimensions", () => {
  assert.throws(
    () => parseVectors('{"id":"a","values":[1]}\n{"id":"b","values":[1,2]}'),
    /dimensions/,
  );
});

test("parseArgs fills defaults", () => {
  const options = parseArgs(["vectors.json"]);
  assert.equal(options.iters, 200);
  assert.equal(options.top, 5);
  assert.equal(options.json, false);
});

test("parseArgs rejects non numeric iters", () => {
  assert.throws(() => parseArgs(["v.json", "--iters", "many"]), /positive integer/);
});

test("runBench reports top matches", () => {
  const report = runBench(parseVectors(SAMPLE), 4, 2, "sample.jsonl");
  assert.equal(report.vectors, 3);
  assert.equal(report.top.length, 2);
  assert.equal(report.latency.count, 4);
});

test("formatReport includes the summary line", () => {
  const report = runBench(parseVectors(SAMPLE), 2, 1, "sample.jsonl");
  assert.match(formatReport(report), /p95/);
});

test("summarize handles empty input", () => {
  assert.ok(Number.isNaN(summarize([]).p95));
});

test("percentile and mean agree on a small sample", () => {
  assert.equal(percentile([1, 2, 3, 4], 50), 2);
  assert.equal(mean([1, 2, 3]), 2);
});
