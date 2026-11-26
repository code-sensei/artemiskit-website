/**
 * Public evaluation data for the leaderboard, benchmark and report pages.
 *
 * Each file in src/data/evaluations is one published evaluation: aggregate results only, exported
 * from the evaluation workspace. Pages read it at build time, so every number on the site is
 * server-rendered and traceable to a single dataset file.
 *
 * Two kinds exist. Regression evaluations (the Ling release) compare models under thinking
 * conditions. Model-coverage evaluations (`kind: 'model-coverage'`) report frozen suites per model
 * and workflow track with bootstrap intervals. They are kept apart so neither kind's charts pick up
 * the other's models.
 */
export type Condition = 'thinking-on' | 'thinking-off';

export interface Model { id: string; name: string; provider: string; providerName: string; access: string }
export interface Benchmark {
  id: string; name: string; short: string; cases: number; packCases?: number; groups?: number; tests: string;
  graders: string; status: 'stable' | 'new'; availability: string; runsPerCase: number | string;
  /** False keeps a benchmark's results on the leaderboard and reports but gives it no benchmark page. */
  listed: boolean;
  conditions: Condition[];
}
export interface Rate { passed: number | null; total: number; rate: number | null }
export interface Result extends Rate {
  benchmark: string; model: string; condition: Condition; note?: string;
  groups?: Array<Rate & { id: string; label: string }>;
}
export interface Operational {
  model: string; condition: Condition; requests: number; p50Ms: number; p95Ms: number;
  meanCompletionTokens: number; meanReasoningTokens: number; firstTryTransportErrorRate: number;
  reasoningInContent: number;
}
export interface Fidelity { model: string; condition: Condition; value: string; channel: string; trials: number; exact: number; masked: number }
export interface Finding { id: string; severity: 'high' | 'medium'; title: string; summary: string; baseline: string; candidate: string }
export interface Evaluation {
  schemaVersion: 1;
  evaluation: {
    id: string; reportSlug: string; title: string; published: string; testedOn: string; subject: string;
    baseline: string; settings: string; requests: number; pdf: string; limitations: string[];
  };
  models: Model[]; benchmarks: Benchmark[]; results: Result[]; operational: Operational[];
  contactDataFidelity: Fidelity[]; confirmations: Array<{ case: string; label: string; condition: Condition; baseline: Rate; candidate: Rate }>;
  findings: Finding[]; pairedPackComparison: { better: number; worse: number; tie: number };
  packOverall: { cases: number; rates: Record<string, number> };
}

export type Track = 'strict' | 'recoverable';
/** Fence-normalised diagnostic score: secondary, never pooled with the strict score or ranked on. */
export interface CoverageDiagnostic extends Rate { ci95FileClustered: [number, number] | null }
export interface CoverageRate extends Rate {
  /** Case-clustered interval, kept for comparison. */
  ci95: [number, number] | null;
  /** Primary interval: resamples whole suite files, so cases sharing a file move together. */
  ci95FileClustered: [number, number] | null;
  primaryInterval: 'ci95FileClustered';
  /** Bound rate: persistent timeouts count as failures. Equals the pass rate when there were none. */
  bound: Rate & { ci95FileClustered: [number, number] | null };
  diagnostic?: CoverageDiagnostic;
  outcomes: { pass: number; incorrect: number; toolFailed: number; invalidOutput: number };
  excluded: { infrastructure: number; timeout: number; harness: number };
  exploratoryCases?: number;
  rateExcludingExploratory?: number | null;
}
export interface CoverageResult extends CoverageRate {
  benchmark: string; model: string; track?: Track;
  groups: Array<CoverageRate & { id: string; label: string }>;
}
export interface CoverageModel extends Model { attribution: string; requestedModel: string; observedModels: string[] }
export interface CoverageSuite { id: string; name: string; cases: number; tests: string; status: 'new'; listed: false; frozen: string }
export interface CoveragePairedStats {
  shared: number; firstBetter: number; secondBetter: number; tied: number; difference: number | null;
  ci95: [number, number] | null; ci95FileClustered: [number, number] | null; primaryInterval: 'ci95FileClustered';
  mcnemarExactP: number | null; mde80: number | null;
  /** Set only when the primary interval excludes zero. */
  ahead: 'first' | 'second' | null;
}
export interface CoveragePaired extends CoveragePairedStats {
  benchmark: string; track?: Track; first: string; second: string;
  concentration: Record<'firstBetter' | 'secondBetter', { files: number; largestInOneFile: number }>;
  bound: CoveragePairedStats & { directionDiffers: boolean };
  diagnostic?: CoveragePairedStats;
}
export interface CoverageEvaluation {
  schemaVersion: 2;
  kind: 'model-coverage';
  evaluation: {
    id: string; reportSlug: string; title: string; status: 'preliminary' | 'final'; statusNote: string;
    published: string; testedFrom: string; testedTo: string;
    endpoint: string; runsPerCase: number; dataNote: string; attribution: string; limitations: string[];
    settings: {
      maxTokens: number; temperature: { promptCases: string; workflows: string }; reasoning: string; other: string;
      requestTimeoutSeconds: number; workflowFiles: number; workflowsWithTemperature: number; workflowsEngineTemperature: number;
    };
  };
  method: {
    qualityRate: string; outcomeClasses: Record<string, string>; scoring: string; timeouts: string; boundRate: string;
    grading: string; operationalCompletion: string; exclusions: string[]; pairedComparison: string; ranking: string;
    diagnostic: {
      label: string; method: string; use: string; fencedReplies: Record<string, number>;
      passingOnlyWithoutFence: Record<string, number>; passingOnlyWithoutFenceAfterToolCalls: Record<string, number>;
    };
    interval: { method: string; resamples: number; seed: number; sensitivity: string; note: string };
  };
  models: CoverageModel[];
  benchmarks: CoverageSuite[];
  tracks: {
    strict: { published: true; description: string };
    recoverable: { published: boolean; complete: boolean; description: string; filesScored?: Record<string, number>; filesTotal?: number };
  };
  results: CoverageResult[];
  paired: CoveragePaired[];
  operational: Array<{ model: string; track: Track; scheduled: number; scored: number; completion: number | null }>;
  disclosures: { referencePrefixedWorkflows: number; workflowFiles: number };
}

const files = import.meta.glob<Evaluation | CoverageEvaluation>('../data/evaluations/*.json', { eager: true, import: 'default' });
const isCoverage = (e: Evaluation | CoverageEvaluation): e is CoverageEvaluation =>
  (e as CoverageEvaluation).kind === 'model-coverage';
const newestFirst = (a: { evaluation: { published: string } }, b: { evaluation: { published: string } }) =>
  b.evaluation.published.localeCompare(a.evaluation.published);

/** Every published regression evaluation, newest first. */
export const evaluations: Evaluation[] = Object.values(files)
  .filter((e): e is Evaluation => !isCoverage(e))
  .sort(newestFirst);
/** Every published model-coverage evaluation, newest first. */
export const coverageEvaluations: CoverageEvaluation[] = Object.values(files).filter(isCoverage).sort(newestFirst);

export const models: Model[] = dedupe(evaluations.flatMap((e) => e.models));
export const benchmarks: Benchmark[] = dedupe(evaluations.flatMap((e) => e.benchmarks));
/** Benchmarks shown in the index and given their own page. */
export const listedBenchmarks: Benchmark[] = benchmarks.filter((b) => b.listed);
export const results: Result[] = evaluations.flatMap((e) => e.results);
export const operational: Operational[] = evaluations.flatMap((e) => e.operational);

function dedupe<T extends { id: string }>(items: T[]): T[] {
  return [...new Map(items.map((item) => [item.id, item])).values()];
}

/** Series slot per model, assigned in publication order so a model keeps its colour everywhere. */
export function seriesSlot(modelId: string): number {
  return (models.findIndex((m) => m.id === modelId) % 3) + 1;
}

/**
 * Series slot for a model-coverage model. Slots 4 and 5 are reserved for these models so they never
 * share a colour with a regression-evaluation model on the same page.
 */
export function coverageSlot(ev: CoverageEvaluation, modelId: string): number {
  return 4 + Math.max(0, ev.models.findIndex((m) => m.id === modelId)) % 2;
}

export function coverageResult(ev: CoverageEvaluation, benchmark: string, model: string, track?: Track) {
  return ev.results.find((r) => r.benchmark === benchmark && r.model === model && r.track === track);
}

/** "78.8–93.8%" for a 95% interval. */
export const pctRange = (ci: [number, number] | null | undefined, digits = 1) =>
  ci ? `${(ci[0] * 100).toFixed(digits)}–${(ci[1] * 100).toFixed(digits)}%` : '–';

/** "20 to 26 November 2026" for a test window. */
export function formatRange(from: string, to: string): string {
  if (from === to) return formatDate(from);
  const a = new Date(`${from}T00:00:00Z`), b = new Date(`${to}T00:00:00Z`);
  const sameMonth = a.getUTCFullYear() === b.getUTCFullYear() && a.getUTCMonth() === b.getUTCMonth();
  return sameMonth ? `${a.getUTCDate()} to ${formatDate(to)}` : `${formatDate(from)} to ${formatDate(to)}`;
}

export function modelName(modelId: string): string {
  return models.find((m) => m.id === modelId)?.name ?? modelId;
}

export function result(benchmark: string, model: string, condition: Condition): Result | undefined {
  return results.find((r) => r.benchmark === benchmark && r.model === model && r.condition === condition);
}

export function ops(model: string, condition: Condition): Operational | undefined {
  return operational.find((o) => o.model === model && o.condition === condition);
}

export const pct = (value: number | null | undefined, digits = 1) =>
  value == null ? '–' : `${(value * 100).toFixed(digits)}%`;
export const seconds = (ms: number) => `${(ms / 1000).toFixed(1)} s`;
export const statusLabel = (status: Benchmark['status']) => (status === 'stable' ? 'Stable' : 'New');
export const conditionLabel = (c: Condition) => (c === 'thinking-on' ? 'Thinking on' : 'Thinking off');
export const formatDate = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
