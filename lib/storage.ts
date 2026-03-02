/*
  © 2026 — codeado por Codex y Jonathan Silva
*/
import type { GameResult } from "@/lib/multiplication";

const BEST_SCORES_KEY = "mathgame3d:best-scores";
const LAST_RESULT_KEY = "mathgame3d:last-result";

type BestScores = Record<string, number>;

function isBrowser(): boolean {
  return typeof window !== "undefined";
}

function parseJson<T>(raw: string | null, fallback: T): T {
  if (!raw) {
    return fallback;
  }
  try {
    const parsed = JSON.parse(raw) as T;
    return parsed;
  } catch {
    return fallback;
  }
}

export function getBestScores(): BestScores {
  if (!isBrowser()) {
    return {};
  }
  return parseJson<BestScores>(window.localStorage.getItem(BEST_SCORES_KEY), {});
}

export function getBestScoreByTable(table: number): number {
  const scores = getBestScores();
  return scores[String(table)] ?? 0;
}

export function saveBestScore(table: number, score: number): void {
  if (!isBrowser()) {
    return;
  }
  const key = String(table);
  const scores = getBestScores();
  const currentBest = scores[key] ?? 0;

  if (score <= currentBest) {
    return;
  }

  const updated: BestScores = {
    ...scores,
    [key]: score
  };
  window.localStorage.setItem(BEST_SCORES_KEY, JSON.stringify(updated));
}

export function saveLastResult(result: GameResult): void {
  if (!isBrowser()) {
    return;
  }
  window.localStorage.setItem(LAST_RESULT_KEY, JSON.stringify(result));
}

export function getLastResult(): GameResult | null {
  if (!isBrowser()) {
    return null;
  }
  return parseJson<GameResult | null>(window.localStorage.getItem(LAST_RESULT_KEY), null);
}
