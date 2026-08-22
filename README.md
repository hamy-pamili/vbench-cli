# vbench-cli

Benchmark cosine scoring over a small vector set and report p95 latency. Input is either a JSON array or a JSONL stream, so an export can be scored without preprocessing.

## Quick start

```console
$ git clone https://github.com/hamy-pamili/vbench-cli
$ cd vbench-cli
$ node --experimental-strip-types src/vbench.ts vectors.json --iters 200
file: vectors.json
vectors: 128  dims: 64  iters: 200
latency ms  mean 0.412  p50 0.398  p95 0.612  max 0.944

top matches for the last query
  1. vec-093  0.9123
  2. vec-041  0.8871
  3. vec-112  0.8604
```

Each JSONL line looks like `{"id": "vec-017", "values": [0.12, -0.4, 0.71]}`.

## How it works

- Loads the file once, accepting a JSON array or newline-delimited records.
- Validates that every record holds finite numbers and shares one dimension count.
- Rotates through the vectors as queries, scoring each against the rest with cosine similarity.
- Times every pass with the high-resolution clock and keeps the samples for the summary.

Scoring is brute force on purpose: the tool measures a full scan over a small set, not an index.

## Options

| flag | default | meaning |
| --- | --- | --- |
| `--iters` | `200` | number of scoring passes |
| `--top` | `5` | matches printed for the last query |
| `--json` | off | emit the full report as JSON |
| `--help` | - | print usage |

Exit codes: `0` success, `1` input or scoring error, `2` bad arguments.

## Output format

Text mode prints the latency summary plus the top matches for the final query. `--json` prints the same data as a single object:

```json
{
  "file": "vectors.json",
  "vectors": 128,
  "dims": 64,
  "iters": 200,
  "queries": 200,
  "latency": { "count": 200, "mean": 0.412, "p50": 0.398, "p95": 0.612, "max": 0.944 },
  "top": [{ "id": "vec-093", "score": 0.9123 }]
}
```

## Project layout

- `src/vbench.ts` - CLI, cosine scoring, benchmark loop
- `src/loader.ts` - JSON and JSONL parsing with validation
- `src/stats.ts` - mean, percentile, summary
- `tests/vbench.test.ts` - unit tests

## Development and tests

```console
$ node --test --experimental-strip-types tests/
```

Node 22 or newer is required and there are no npm dependencies.

## Limitations

Timings are wall-clock numbers from a single process, so compare runs on the same machine. Vectors stay in memory and the scan is linear in the record count. MIT licensed.
