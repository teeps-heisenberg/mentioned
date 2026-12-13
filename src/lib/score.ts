import { brandKey } from "./brand";
import { domainOf } from "./url";

export type ModelName = "chatgpt" | "claude" | "gemini";

export type Source = { url: string; title: string };

export type ScoredAnswer = {
  model: ModelName;
  status: "ok" | "error";
  mentioned: boolean | null;
  competitors: readonly string[];
  sources: readonly Source[];
};

export type ModelCount = { mentioned: number; answered: number };

export type CompetitorShare = {
  name: string;
  /** How many answers named it, over all models and per model. */
  answers: number;
  share: number;
  perModel: Partial<Record<ModelName, number>>;
};

export type Score = {
  mentionedCount: number;
  /** Answers that worked. Zero means "could not check", which is not the same as not mentioned. */
  answeredCount: number;
  perModel: Partial<Record<ModelName, ModelCount>>;
  competitorShare: CompetitorShare[];
  topSources: { domain: string; answers: number }[];
};

/** Counts a run. Answers that failed are left out of every number. */
export function scoreRun(answers: readonly ScoredAnswer[]): Score {
  const perModel: Partial<Record<ModelName, ModelCount>> = {};
  for (const { model, status, mentioned } of answers) {
    const count = (perModel[model] ??= { mentioned: 0, answered: 0 });
    if (status !== "ok") continue;
    count.answered += 1;
    if (mentioned) count.mentioned += 1;
  }

  const worked = answers.filter(({ status }) => status === "ok");
  return {
    mentionedCount: worked.filter(({ mentioned }) => mentioned).length,
    answeredCount: worked.length,
    perModel,
    competitorShare: shareOfCompetitors(worked),
    topSources: rankSources(worked),
  };
}

function shareOfCompetitors(worked: readonly ScoredAnswer[]): CompetitorShare[] {
  const byKey = new Map<string, CompetitorShare>();
  for (const { model, competitors } of worked) {
    const counted = new Set<string>();
    for (const name of competitors) {
      const key = brandKey(name);
      if (counted.has(key)) continue;
      counted.add(key);
      const entry = byKey.get(key) ?? { name, answers: 0, share: 0, perModel: {} };
      entry.answers += 1;
      entry.perModel[model] = (entry.perModel[model] ?? 0) + 1;
      byKey.set(key, entry);
    }
  }
  return [...byKey.values()]
    .map((entry) => ({ ...entry, share: entry.answers / worked.length }))
    .sort((a, b) => b.answers - a.answers);
}

function rankSources(worked: readonly ScoredAnswer[]): Score["topSources"] {
  const counts = new Map<string, number>();
  for (const { sources } of worked) {
    const domains = new Set(sources.map(({ url }) => domainOf(url)).filter((d) => d !== null));
    for (const domain of domains) counts.set(domain, (counts.get(domain) ?? 0) + 1);
  }
  return [...counts]
    .map(([domain, answers]) => ({ domain, answers }))
    .sort((a, b) => b.answers - a.answers);
}
