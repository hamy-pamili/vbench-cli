import { readFile } from "node:fs/promises";

export type Vector = {
  id: string;
  values: number[];
};

function toVector(raw: unknown, index: number): Vector {
  if (typeof raw !== "object" || raw === null) {
    throw new Error(`record ${index}: expected an object`);
  }
  const record = raw as { id?: unknown; values?: unknown; vector?: unknown };
  const values = record.values ?? record.vector;
  if (!Array.isArray(values) || values.length === 0) {
    throw new Error(`record ${index}: missing numeric values`);
  }
  const numbers = values.map((value) => {
    if (typeof value !== "number" || !Number.isFinite(value)) {
      throw new Error(`record ${index}: values must be finite numbers`);
    }
    return value;
  });
  const id = typeof record.id === "string" && record.id.length > 0 ? record.id : `vec-${index}`;
  return { id, values: numbers };
}

export function parseVectors(text: string): Vector[] {
  const trimmed = text.trim();
  if (trimmed.length === 0) return [];
  const rows: unknown[] = [];
  if (trimmed.startsWith("[")) {
    const parsed: unknown = JSON.parse(trimmed);
    if (!Array.isArray(parsed)) throw new Error("expected a JSON array of vectors");
    rows.push(...parsed);
  } else {
    for (const line of trimmed.split("\n")) {
      const entry = line.trim();
      if (entry.length === 0) continue;
      rows.push(JSON.parse(entry));
    }
  }
  const vectors = rows.map((row, index) => toVector(row, index));
  const dims = vectors[0]?.values.length ?? 0;
  vectors.forEach((vector, index) => {
    if (vector.values.length !== dims) {
      throw new Error(`record ${index}: expected ${dims} dimensions, got ${vector.values.length}`);
    }
  });
  return vectors;
}

export async function loadVectors(path: string): Promise<Vector[]> {
  const text = await readFile(path, "utf8");
  return parseVectors(text);
}
