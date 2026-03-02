"use client";

/*
  © 2026 — codeado por Codex y Jonathan Silva
*/
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react";
import styles from "./GameFullscreen.module.css";
import type { JumpCommand } from "@/components/ThreeScene";
import { GameHUDOverlay } from "@/components/GameHUDOverlay";
import {
  type Difficulty,
  type FeedbackState,
  type GameConfig,
  type GameMode,
  type MultiplicationQuestion,
  buildQuestions,
  calculateAccuracy,
  createPracticeExplanation,
  generateOptions,
  getChallengeSeconds,
  getCorrectPoints,
  INCORRECT_POINTS
} from "@/lib/multiplication";
import { saveBestScore, saveLastResult } from "@/lib/storage";

const DynamicThreeScene = dynamic(() => import("@/components/ThreeScene").then((module) => module.ThreeScene), {
  ssr: false,
  loading: () => (
    <div className={styles.sceneLoader}>
      <div className={styles.loaderPill}>Cargando escena 3D...</div>
    </div>
  )
});

let audioContext: AudioContext | null = null;

function playFeedbackTone(isCorrect: boolean): void {
  if (typeof window === "undefined") {
    return;
  }

  const Context =
    window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Context) {
    return;
  }

  if (!audioContext) {
    audioContext = new Context();
  }

  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  oscillator.type = "triangle";
  oscillator.frequency.value = isCorrect ? 780 : 230;
  gain.gain.setValueAtTime(0.0001, audioContext.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.09, audioContext.currentTime + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, audioContext.currentTime + 0.22);

  oscillator.connect(gain);
  gain.connect(audioContext.destination);
  oscillator.start();
  oscillator.stop(audioContext.currentTime + 0.22);
}

interface GameFullscreenProps {
  config: GameConfig;
}

interface GameState {
  status: "playing" | "finished";
  paused: boolean;
  mode: GameMode;
  difficulty: Difficulty;
  questions: MultiplicationQuestion[];
  currentQuestionIndex: number;
  options: number[];
  selectedOptionIndex: number;
  highlightedOptionIndex: number | null;
  landedOptionIndex: number | null;
  isJumping: boolean;
  roundLocked: boolean;
  pendingAdvance: boolean;
  practiceNeedsRetry: boolean;
  hintVisible: boolean;
  hintUsedOnCurrent: boolean;
  score: number;
  correct: number;
  incorrect: number;
  combo: number;
  bestCombo: number;
  answeredCount: number;
  lastFeedback: FeedbackState;
  lastResult: FeedbackState;
  lastExplanation: string;
  elapsedSeconds: number;
  challengeSecondsLeft: number | null;
}

type GameAction =
  | { type: "RESET"; payload: GameState }
  | { type: "MOVE_SELECTION"; direction: -1 | 1 }
  | { type: "SET_SELECTION"; index: number }
  | { type: "START_JUMP" }
  | { type: "RESOLVE_JUMP"; selectedIndex: number }
  | { type: "PREPARE_RETRY" }
  | { type: "COMPLETE_CENTER_RESET" }
  | { type: "SHOW_HINT" }
  | { type: "ADVANCE_ROUND" }
  | { type: "PAUSE" }
  | { type: "RESUME" }
  | { type: "TICK" };

function getCurrentQuestion(state: GameState): MultiplicationQuestion | null {
  return state.questions[state.currentQuestionIndex] ?? null;
}

function createInitialGameState({
  questions,
  mode,
  difficulty,
  challengeSecondsLeft
}: {
  questions: MultiplicationQuestion[];
  mode: GameMode;
  difficulty: Difficulty;
  challengeSecondsLeft: number | null;
}): GameState {
  const currentQuestion = questions[0] ?? null;
  const initialOptions = currentQuestion ? generateOptions(currentQuestion.answer, difficulty) : [];

  return {
    status: currentQuestion ? "playing" : "finished",
    paused: false,
    mode,
    difficulty,
    questions,
    currentQuestionIndex: 0,
    options: initialOptions,
    selectedOptionIndex: 0,
    highlightedOptionIndex: null,
    landedOptionIndex: null,
    isJumping: false,
    roundLocked: false,
    pendingAdvance: false,
    practiceNeedsRetry: false,
    hintVisible: false,
    hintUsedOnCurrent: false,
    score: 0,
    correct: 0,
    incorrect: 0,
    combo: 0,
    bestCombo: 0,
    answeredCount: 0,
    lastFeedback: null,
    lastResult: null,
    lastExplanation: "",
    elapsedSeconds: 0,
    challengeSecondsLeft
  };
}

function canInteract(state: GameState): boolean {
  return state.status === "playing" && !state.paused && !state.isJumping && !state.roundLocked;
}

function gameReducer(state: GameState, action: GameAction): GameState {
  if (action.type === "RESET") {
    return action.payload;
  }

  if (state.status === "finished" && action.type !== "TICK") {
    return state;
  }

  switch (action.type) {
    case "PAUSE":
      if (state.status !== "playing") {
        return state;
      }
      return {
        ...state,
        paused: true
      };
    case "RESUME":
      if (state.status !== "playing") {
        return state;
      }
      return {
        ...state,
        paused: false
      };
    case "MOVE_SELECTION": {
      if (!canInteract(state) || state.options.length === 0) {
        return state;
      }
      const nextIndex = (state.selectedOptionIndex + action.direction + state.options.length) % state.options.length;
      return {
        ...state,
        selectedOptionIndex: nextIndex
      };
    }
    case "SET_SELECTION": {
      if (!canInteract(state)) {
        return state;
      }
      if (action.index < 0 || action.index >= state.options.length) {
        return state;
      }
      return {
        ...state,
        selectedOptionIndex: action.index
      };
    }
    case "START_JUMP": {
      if (!canInteract(state)) {
        return state;
      }
      return {
        ...state,
        isJumping: true,
        roundLocked: true,
        practiceNeedsRetry: false
      };
    }
    case "PREPARE_RETRY": {
      if (state.status !== "playing" || state.isJumping || state.paused || !state.practiceNeedsRetry) {
        return state;
      }
      return {
        ...state,
        practiceNeedsRetry: false,
        roundLocked: false,
        lastFeedback: null,
        lastResult: null,
        landedOptionIndex: null
      };
    }
    case "COMPLETE_CENTER_RESET": {
      if (state.status !== "playing") {
        return state;
      }
      return {
        ...state,
        isJumping: false,
        roundLocked: false,
        lastFeedback: null,
        lastResult: null,
        landedOptionIndex: null
      };
    }
    case "SHOW_HINT": {
      if (state.status !== "playing" || state.paused || state.mode !== "practice") {
        return state;
      }

      const currentQuestion = getCurrentQuestion(state);
      if (!currentQuestion) {
        return state;
      }

      const highlightedOptionIndex = state.options.findIndex((option) => option === currentQuestion.answer);
      return {
        ...state,
        hintVisible: true,
        hintUsedOnCurrent: true,
        highlightedOptionIndex: highlightedOptionIndex >= 0 ? highlightedOptionIndex : null
      };
    }
    case "RESOLVE_JUMP": {
      if (state.status !== "playing") {
        return state;
      }

      const currentQuestion = getCurrentQuestion(state);
      if (!currentQuestion) {
        return {
          ...state,
          isJumping: false,
          roundLocked: false
        };
      }

      const selectedValue = state.options[action.selectedIndex];
      const isCorrect = selectedValue === currentQuestion.answer;
      const pointsDelta = isCorrect ? getCorrectPoints(state.hintUsedOnCurrent) : INCORRECT_POINTS;
      const combo = isCorrect ? state.combo + 1 : 0;
      const bestCombo = Math.max(state.bestCombo, combo);
      const hasMoreQuestions = state.currentQuestionIndex + 1 < state.questions.length;

      if (isCorrect) {
        return {
          ...state,
          status: hasMoreQuestions ? "playing" : "finished",
          paused: false,
          answeredCount: state.answeredCount + 1,
          score: state.score + pointsDelta,
          correct: state.correct + 1,
          combo,
          bestCombo,
          isJumping: false,
          roundLocked: hasMoreQuestions,
          pendingAdvance: hasMoreQuestions,
          practiceNeedsRetry: false,
          hintVisible: false,
          hintUsedOnCurrent: false,
          highlightedOptionIndex: null,
          landedOptionIndex: action.selectedIndex,
          lastFeedback: "correct",
          lastResult: "correct",
          lastExplanation: ""
        };
      }

      if (state.mode === "challenge") {
        return {
          ...state,
          status: hasMoreQuestions ? "playing" : "finished",
          paused: false,
          answeredCount: state.answeredCount + 1,
          score: state.score + pointsDelta,
          incorrect: state.incorrect + 1,
          combo: 0,
          bestCombo,
          isJumping: false,
          roundLocked: hasMoreQuestions,
          pendingAdvance: hasMoreQuestions,
          practiceNeedsRetry: false,
          landedOptionIndex: action.selectedIndex,
          lastFeedback: "incorrect",
          lastResult: "incorrect",
          lastExplanation: createPracticeExplanation(currentQuestion)
        };
      }

      return {
        ...state,
        score: state.score + pointsDelta,
        incorrect: state.incorrect + 1,
        combo: 0,
        bestCombo,
        isJumping: false,
        roundLocked: false,
        pendingAdvance: false,
        practiceNeedsRetry: true,
        landedOptionIndex: action.selectedIndex,
        lastFeedback: "incorrect",
        lastResult: "incorrect",
        lastExplanation: createPracticeExplanation(currentQuestion)
      };
    }
    case "ADVANCE_ROUND": {
      if (state.status !== "playing" || state.paused) {
        return state;
      }

      const nextIndex = state.currentQuestionIndex + 1;
      if (nextIndex >= state.questions.length) {
        return {
          ...state,
          status: "finished",
          paused: false,
          pendingAdvance: false,
          roundLocked: false,
          isJumping: false
        };
      }

      const nextQuestion = state.questions[nextIndex];
      return {
        ...state,
        currentQuestionIndex: nextIndex,
        options: generateOptions(nextQuestion.answer, state.difficulty),
        selectedOptionIndex: 0,
        highlightedOptionIndex: null,
        landedOptionIndex: null,
        isJumping: false,
        roundLocked: false,
        pendingAdvance: false,
        practiceNeedsRetry: false,
        hintVisible: false,
        hintUsedOnCurrent: false,
        lastFeedback: null,
        lastResult: null,
        lastExplanation: ""
      };
    }
    case "TICK": {
      if (state.status !== "playing" || state.paused) {
        return state;
      }

      const elapsedSeconds = state.elapsedSeconds + 1;
      if (state.challengeSecondsLeft === null) {
        return {
          ...state,
          elapsedSeconds
        };
      }

      const nextChallengeSeconds = state.challengeSecondsLeft - 1;
      if (nextChallengeSeconds <= 0) {
        return {
          ...state,
          status: "finished",
          paused: false,
          elapsedSeconds,
          challengeSecondsLeft: 0,
          pendingAdvance: false,
          roundLocked: true,
          isJumping: false
        };
      }

      return {
        ...state,
        elapsedSeconds,
        challengeSecondsLeft: nextChallengeSeconds
      };
    }
    default:
      return state;
  }
}

export function GameFullscreen({ config }: GameFullscreenProps) {
  const router = useRouter();
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [jumpCommand, setJumpCommand] = useState<JumpCommand | null>(null);
  const jumpCounterRef = useRef(0);
  const didPersistResultRef = useRef(false);
  const timeLimitSeconds = config.mode === "challenge" ? getChallengeSeconds(config.difficulty) : null;

  const buildFreshState = useCallback((): GameState => {
    const questions = buildQuestions(config.table, config.rangeMin, config.rangeMax);
    return createInitialGameState({
      questions,
      mode: config.mode,
      difficulty: config.difficulty,
      challengeSecondsLeft: timeLimitSeconds
    });
  }, [config.difficulty, config.mode, config.rangeMax, config.rangeMin, config.table, timeLimitSeconds]);

  const initialState = useMemo(() => buildFreshState(), [buildFreshState]);
  const [state, dispatch] = useReducer(gameReducer, initialState);

  const totalQuestions = state.questions.length;
  const currentQuestion = state.questions[state.currentQuestionIndex] ?? null;
  const correctOptionIndex = currentQuestion
    ? state.options.findIndex((optionValue) => optionValue === currentQuestion.answer)
    : -1;
  const highlightCorrectOption = state.highlightedOptionIndex !== null && correctOptionIndex >= 0;
  const selectedOptionValue = state.options[state.selectedOptionIndex] ?? null;
  const progress = totalQuestions === 0 ? 0 : Math.round((state.answeredCount / totalQuestions) * 100);
  const attemptsCount = state.correct + state.incorrect;
  const canJump = canInteract(state) && currentQuestion !== null;
  const controlsDisabled = !canJump || state.paused;
  const activeHintText = currentQuestion ? createPracticeExplanation(currentQuestion) : "";

  useEffect(() => {
    const html = document.documentElement;
    const body = document.body;

    const prevHtmlOverflow = html.style.overflow;
    const prevHtmlHeight = html.style.height;
    const prevBodyOverflow = body.style.overflow;
    const prevBodyHeight = body.style.height;

    html.classList.add("gameFullscreenActive");
    body.classList.add("gameFullscreenActive");
    html.style.overflow = "hidden";
    html.style.height = "100dvh";
    body.style.overflow = "hidden";
    body.style.height = "100dvh";

    return () => {
      html.classList.remove("gameFullscreenActive");
      body.classList.remove("gameFullscreenActive");
      html.style.overflow = prevHtmlOverflow;
      html.style.height = prevHtmlHeight;
      body.style.overflow = prevBodyOverflow;
      body.style.height = prevBodyHeight;
    };
  }, []);

  useEffect(() => {
    if (state.status !== "playing" || state.paused) {
      return;
    }

    const timerId = window.setInterval(() => {
      dispatch({ type: "TICK" });
    }, 1000);

    return () => {
      window.clearInterval(timerId);
    };
  }, [state.paused, state.status]);

  useEffect(() => {
    if (!state.pendingAdvance || state.status !== "playing" || state.paused) {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      dispatch({ type: "ADVANCE_ROUND" });
    }, 620);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [state.paused, state.pendingAdvance, state.status]);

  useEffect(() => {
    if (state.status !== "finished" || didPersistResultRef.current) {
      return;
    }

    didPersistResultRef.current = true;
    const result = {
      table: config.table,
      rangeMin: config.rangeMin,
      rangeMax: config.rangeMax,
      mode: config.mode,
      difficulty: config.difficulty,
      totalQuestions,
      answeredQuestions: state.answeredCount,
      correct: state.correct,
      incorrect: state.incorrect,
      accuracy: calculateAccuracy(state.correct, attemptsCount),
      bestCombo: state.bestCombo,
      score: state.score,
      elapsedSeconds: state.elapsedSeconds,
      timeLimitSeconds,
      timeRemainingSeconds: state.challengeSecondsLeft,
      finishedByTimeout:
        config.mode === "challenge" && state.challengeSecondsLeft === 0 && state.answeredCount < totalQuestions,
      completedAt: new Date().toISOString()
    };

    saveLastResult(result);
    saveBestScore(config.table, state.score);
    router.replace("/results");
  }, [
    attemptsCount,
    config.difficulty,
    config.mode,
    config.rangeMax,
    config.rangeMin,
    config.table,
    router,
    state.answeredCount,
    state.bestCombo,
    state.challengeSecondsLeft,
    state.correct,
    state.elapsedSeconds,
    state.incorrect,
    state.score,
    state.status,
    timeLimitSeconds,
    totalQuestions
  ]);

  const queueJump = useCallback(
    (type: JumpCommand["type"], targetIndex: number | null) => {
      if (!canJump) {
        return;
      }

      jumpCounterRef.current += 1;
      dispatch({ type: "START_JUMP" });
      setJumpCommand({
        id: jumpCounterRef.current,
        type,
        targetIndex
      });
    },
    [canJump]
  );

  const moveLeft = useCallback(() => {
    dispatch({ type: "MOVE_SELECTION", direction: -1 });
  }, []);

  const moveRight = useCallback(() => {
    dispatch({ type: "MOVE_SELECTION", direction: 1 });
  }, []);

  const jumpToSelected = useCallback(() => {
    queueJump("option", state.selectedOptionIndex);
  }, [queueJump, state.selectedOptionIndex]);

  const handleCubeTap = useCallback(
    (index: number) => {
      if (!canJump) {
        return;
      }
      dispatch({ type: "SET_SELECTION", index });
      queueJump("option", index);
    },
    [canJump, queueJump]
  );

  const handleRetry = useCallback(() => {
    if (state.status !== "playing" || state.isJumping || state.paused || !state.practiceNeedsRetry) {
      return;
    }
    dispatch({ type: "PREPARE_RETRY" });
    queueJump("center", null);
  }, [queueJump, state.isJumping, state.paused, state.practiceNeedsRetry, state.status]);

  const handleJumpComplete = useCallback(
    (command: JumpCommand) => {
      if (command.type === "center") {
        dispatch({ type: "COMPLETE_CENTER_RESET" });
        return;
      }

      if (command.targetIndex === null || !currentQuestion || state.status !== "playing") {
        dispatch({ type: "COMPLETE_CENTER_RESET" });
        return;
      }

      const selectedValue = state.options[command.targetIndex];
      const isCorrect = selectedValue === currentQuestion.answer;

      if (soundEnabled) {
        playFeedbackTone(isCorrect);
      }

      dispatch({
        type: "RESOLVE_JUMP",
        selectedIndex: command.targetIndex
      });
    },
    [currentQuestion, soundEnabled, state.options, state.status]
  );

  const restartGame = useCallback(() => {
    const freshState = buildFreshState();
    didPersistResultRef.current = false;
    jumpCounterRef.current = 0;
    setJumpCommand(null);
    dispatch({ type: "RESET", payload: freshState });
  }, [buildFreshState]);

  const togglePause = useCallback(() => {
    dispatch({ type: state.paused ? "RESUME" : "PAUSE" });
  }, [state.paused]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.repeat) {
        return;
      }

      if (event.key === "Escape" && state.status === "playing") {
        event.preventDefault();
        togglePause();
        return;
      }

      if (state.paused) {
        return;
      }

      if (event.key === "ArrowLeft" || event.key.toLowerCase() === "a") {
        event.preventDefault();
        moveLeft();
        return;
      }

      if (event.key === "ArrowRight" || event.key.toLowerCase() === "d") {
        event.preventDefault();
        moveRight();
        return;
      }

      if (event.key === " " || event.key === "Enter") {
        event.preventDefault();
        jumpToSelected();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [jumpToSelected, moveLeft, moveRight, state.paused, state.status, togglePause]);

  return (
    <section className={styles.root} aria-label="Juego inmersivo de tablas de multiplicar">
      <DynamicThreeScene
        options={state.options}
        selectedOptionIndex={state.selectedOptionIndex}
        correctOptionIndex={correctOptionIndex}
        highlightCorrectOption={highlightCorrectOption}
        landedOptionIndex={state.landedOptionIndex}
        feedback={state.lastFeedback}
        jumpCommand={jumpCommand}
        controlsLocked={!canJump || state.paused}
        isJumping={state.isJumping}
        paused={state.paused}
        onCubeTap={handleCubeTap}
        onJumpComplete={handleJumpComplete}
      />

      <GameHUDOverlay
        questionText={currentQuestion?.prompt ?? "Sin preguntas disponibles"}
        score={state.score}
        combo={state.combo}
        bestCombo={state.bestCombo}
        answered={state.answeredCount}
        total={totalQuestions}
        progress={progress}
        mode={config.mode}
        challengeSecondsLeft={state.challengeSecondsLeft}
        feedback={state.lastFeedback}
        selectedOptionValue={selectedOptionValue}
        options={state.options}
        selectedOptionIndex={state.selectedOptionIndex}
        hintVisible={state.hintVisible}
        hintText={activeHintText}
        explanation={config.mode === "practice" && state.lastResult === "incorrect" ? state.lastExplanation : ""}
        practiceNeedsRetry={state.practiceNeedsRetry}
        paused={state.paused}
        controlsDisabled={controlsDisabled}
        soundEnabled={soundEnabled}
        onMoveLeft={moveLeft}
        onMoveRight={moveRight}
        onJump={jumpToSelected}
        onRetry={handleRetry}
        onHint={() => dispatch({ type: "SHOW_HINT" })}
        onPause={togglePause}
        onResume={() => dispatch({ type: "RESUME" })}
        onRestart={restartGame}
        onExit={() => router.push("/")}
        onToggleSound={() => setSoundEnabled((value) => !value)}
      />
    </section>
  );
}
