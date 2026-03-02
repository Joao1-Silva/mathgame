/*
  © 2026 — codeado por Codex y Jonathan Silva
*/
export type GameMode = "practice" | "challenge";

export type Difficulty = "easy" | "medium" | "hard";

export type FeedbackState = "correct" | "incorrect" | null;

export interface MultiplicationQuestion {
  id: string;
  table: number;
  multiplier: number;
  prompt: string;
  answer: number;
}

export interface GameConfig {
  table: number;
  rangeMin: number;
  rangeMax: number;
  mode: GameMode;
  difficulty: Difficulty;
}

export interface GameResult {
  table: number;
  rangeMin: number;
  rangeMax: number;
  mode: GameMode;
  difficulty: Difficulty;
  totalQuestions: number;
  answeredQuestions: number;
  correct: number;
  incorrect: number;
  accuracy: number;
  bestCombo: number;
  score: number;
  elapsedSeconds: number;
  timeLimitSeconds: number | null;
  timeRemainingSeconds: number | null;
  finishedByTimeout: boolean;
  completedAt: string;
}

export const BASE_CORRECT_POINTS = 10;
export const INCORRECT_POINTS = -5;
export const HINT_PENALTY = 4;

const MAX_TABLE = 12;
const MIN_TABLE = 1;

const CHALLENGE_SECONDS: Record<Difficulty, number> = {
  easy: 150,
  medium: 105,
  hard: 70
};

const DEFAULT_CONFIG: GameConfig = {
  table: 7,
  rangeMin: 1,
  rangeMax: 12,
  mode: "practice",
  difficulty: "easy"
};

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function parseInteger(raw: string | null, fallback: number): number {
  if (!raw) {
    return fallback;
  }
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function isValidMode(raw: string | null): raw is GameMode {
  return raw === "practice" || raw === "challenge";
}

function isValidDifficulty(raw: string | null): raw is Difficulty {
  return raw === "easy" || raw === "medium" || raw === "hard";
}

function shuffle<T>(items: T[]): T[] {
  const cloned = [...items];
  for (let index = cloned.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [cloned[index], cloned[swapIndex]] = [cloned[swapIndex], cloned[index]];
  }
  return cloned;
}

function getOptionCount(difficulty: Difficulty): number {
  return difficulty === "easy" ? 3 : 4;
}

export function parseGameConfig(searchParams: URLSearchParams): GameConfig {
  const table = clamp(parseInteger(searchParams.get("table"), DEFAULT_CONFIG.table), MIN_TABLE, MAX_TABLE);
  const rawMin = clamp(parseInteger(searchParams.get("min"), DEFAULT_CONFIG.rangeMin), MIN_TABLE, MAX_TABLE);
  const rawMax = clamp(parseInteger(searchParams.get("max"), DEFAULT_CONFIG.rangeMax), MIN_TABLE, MAX_TABLE);
  const rangeMin = Math.min(rawMin, rawMax);
  const rangeMax = Math.max(rawMin, rawMax);
  const modeParam = searchParams.get("mode");
  const difficultyParam = searchParams.get("difficulty");

  return {
    table,
    rangeMin,
    rangeMax,
    mode: isValidMode(modeParam) ? modeParam : DEFAULT_CONFIG.mode,
    difficulty: isValidDifficulty(difficultyParam) ? difficultyParam : DEFAULT_CONFIG.difficulty
  };
}

export function buildQuestions(table: number, rangeMin: number, rangeMax: number): MultiplicationQuestion[] {
  const multipliers = Array.from({ length: rangeMax - rangeMin + 1 }, (_, offset) => offset + rangeMin);
  const randomized = shuffle(multipliers);

  return randomized.map((multiplier) => ({
    id: `q-${table}-${multiplier}`,
    table,
    multiplier,
    prompt: `${table} × ${multiplier} = ?`,
    answer: table * multiplier
  }));
}

export function generateOptions(correctAnswer: number, difficulty: Difficulty): number[] {
  const optionCount = getOptionCount(difficulty);
  const candidateSet = new Set<number>([correctAnswer]);

  for (let offset = 1; offset <= 5; offset += 1) {
    candidateSet.add(correctAnswer + offset);
    if (correctAnswer - offset > 0) {
      candidateSet.add(correctAnswer - offset);
    }
  }

  if (correctAnswer > 9) {
    const reversed = Number.parseInt(String(correctAnswer).split("").reverse().join(""), 10);
    if (Number.isFinite(reversed) && reversed > 0) {
      candidateSet.add(reversed);
    }
  }

  candidateSet.add(correctAnswer + 10);
  if (correctAnswer - 10 > 0) {
    candidateSet.add(correctAnswer - 10);
  }

  const distractors = Array.from(candidateSet).filter((candidate) => candidate > 0 && candidate !== correctAnswer);

  let seed = 6;
  while (distractors.length < optionCount - 1) {
    const nextCandidate = correctAnswer + (seed % 2 === 0 ? seed : -seed);
    if (nextCandidate > 0 && !distractors.includes(nextCandidate)) {
      distractors.push(nextCandidate);
    }
    seed += 1;
  }

  const selectedDistractors = shuffle(distractors).slice(0, optionCount - 1);
  return shuffle([correctAnswer, ...selectedDistractors]);
}

export function getChallengeSeconds(difficulty: Difficulty): number {
  return CHALLENGE_SECONDS[difficulty];
}

export function getCorrectPoints(hintUsed: boolean): number {
  return hintUsed ? BASE_CORRECT_POINTS - HINT_PENALTY : BASE_CORRECT_POINTS;
}

export function formatTime(totalSeconds: number): string {
  const safeSeconds = Math.max(totalSeconds, 0);
  const minutes = Math.floor(safeSeconds / 60);
  const seconds = safeSeconds % 60;
  const paddedSeconds = String(seconds).padStart(2, "0");
  return `${minutes}:${paddedSeconds}`;
}

export function calculateAccuracy(correct: number, answered: number): number {
  if (answered === 0) {
    return 0;
  }
  return Number(((correct / answered) * 100).toFixed(1));
}

export function createPracticeExplanation(question: MultiplicationQuestion): string {
  const repeated = Array.from({ length: question.multiplier }, () => question.table).join(" + ");
  return `${question.table} × ${question.multiplier} = ${question.table} sumado ${question.multiplier} veces (${repeated}) = ${question.answer}.`;
}
