import { readFile, writeFile } from "node:fs/promises";
import { gunzipSync } from "node:zlib";

const [input, output] = process.argv.slice(2);
if (!input || !output) throw new Error("Usage: paired-summary.mjs input.json[.gz] output.json");
const bytes = await readFile(input);
const { results } = JSON.parse(input.endsWith(".gz") ? gunzipSync(bytes) : bytes);
const quantile = (values, fraction) => {
  const sorted = [...values].sort((a, b) => a - b);
  const position = (sorted.length - 1) * fraction;
  const index = Math.floor(position);
  return sorted[index] + (sorted[Math.ceil(position)] - sorted[index]) * (position - index);
};
const distribution = (values) => {
  if (!values.length) return null;
  const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
  return {
    count: values.length,
    median: quantile(values, 0.5),
    q1: quantile(values, 0.25),
    q3: quantile(values, 0.75),
    min: Math.min(...values),
    max: Math.max(...values),
    sampleSd:
      values.length > 1
        ? Math.sqrt(
            values.reduce((sum, value) => sum + (value - mean) ** 2, 0) / (values.length - 1),
          )
        : null,
  };
};
const sample = (row) => row.data.scenarios[0].samples.findLast((entry) => entry.phase === "warm");
const metric = process.env.METRIC ?? "readyMs";
const measurement = (row) =>
  metric === "totalSuiteMs" ? row.data.totalSuiteMs : sample(row)[metric];
const candidateVariant = process.env.CANDIDATE_VARIANT ?? "candidate";
const references = (process.env.REFERENCE_VARIANTS ?? "original,previous").split(",");
const comparisons = [];
for (const profile of new Set(results.map((row) => row.profile))) {
  for (const scenario of new Set(
    results.filter((row) => row.profile === profile).map((row) => row.scenario),
  )) {
    for (const reference of references) {
      const pairs = [];
      for (const candidate of results.filter(
        (row) =>
          row.profile === profile && row.scenario === scenario && row.variant === candidateVariant,
      )) {
        const baseline = results.find(
          (row) =>
            row.profile === profile &&
            row.scenario === scenario &&
            row.variant === reference &&
            row.round === candidate.round,
        );
        if (!baseline) continue;
        const before = measurement(baseline);
        const after = measurement(candidate);
        pairs.push({
          round: candidate.round,
          before,
          after,
          deltaMs: after - before,
          deltaPercent: (after / before - 1) * 100,
          candidateFirst: results.indexOf(candidate) < results.indexOf(baseline),
        });
      }
      if (pairs.length)
        comparisons.push({
          profile,
          scenario,
          reference,
          before: distribution(pairs.map((pair) => pair.before)),
          after: distribution(pairs.map((pair) => pair.after)),
          deltaMs: distribution(pairs.map((pair) => pair.deltaMs)),
          deltaPercent: distribution(pairs.map((pair) => pair.deltaPercent)),
          fasterPairs: pairs.filter((pair) => pair.deltaMs < 0).length,
          candidateFirst: distribution(
            pairs.filter((pair) => pair.candidateFirst).map((pair) => pair.deltaMs),
          ),
          candidateSecond: distribution(
            pairs.filter((pair) => !pair.candidateFirst).map((pair) => pair.deltaMs),
          ),
          pairs,
        });
    }
  }
}
const samples = results.flatMap((row) => row.data.scenarios[0].samples);
const summary = {
  candidateVariant,
  metric,
  documents: results.length,
  distinctTimeOrigins: new Set(results.map((row) => row.data.environment.timeOrigin)).size,
  retainedSamples: samples.length,
  invalidSamples: samples.filter(
    (entry) =>
      entry.status !== "ready" ||
      entry.rendered !== entry.expected ||
      entry.updates !== entry.expected ||
      entry.sizeMismatch ||
      entry.errors.length ||
      entry.hydrationErrors.length,
  ),
  comparisons,
};
await writeFile(output, JSON.stringify(summary, null, 2) + "\n");
