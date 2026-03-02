"use client";

/*
  © 2026 — codeado por Codex y Jonathan Silva
*/
import dynamic from "next/dynamic";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react";
import styles from "./game.module.css";
import { GameHUD } from "@/components/GameHUD";
import { ResponsiveLayout } from "@/components/ResponsiveLayout";
import type { JumpCommand } from "@/components/ThreeScene";
import {
  type Difficulty,
  type FeedbackState,
  type GameMode,
  type MultiplicationQuestion,
  buildQuestions,
  calculateAccuracy,
  createPracticeExplanation,
  generateOptions,
  getChallengeSeconds,
  getCorrectPoints,
  INCORRECT_POINTS,
  parseGameConfig
} from "@/lib/multiplication";
import { saveBestScore, saveLastResult } from "@/lib/storage";

const DynamicThreeScene = dynamic(() => import("@/components/ThreeScene").then((module) => module.ThreeScene), {
  ssr: false,
  loading: () => <div className={styles.sceneLoader}>Cargando escena 3D del pollito...</div>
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

interface GameState {
  status: "playing" | "finished";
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
  | { type: "MOVE_SELECTION"; direction: -1 | 1 }
  | { type: "SET_SELECTION"; index: number }
  | { type: "START_JUMP" }
  | { type: "RESOLVE_JUMP"; selectedIndex: number }
  | { type: "PREPARE_RETRY" }
  | { type: "COMPLETE_CENTER_RESET" }
  | { type: "SHOW_HINT" }
  | { type: "ADVANCE_ROUND" }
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
  return state.status === "playing" && !state.isJumping && !state.roundLocked;
}

function gameReducer(state: GameState, action: GameAction): GameState {
  if (state.status === "finished" && action.type !== "TICK") {
    return state;
  }

  switch (action.type) {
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
        roundLocked: true
      };
    }
    case "PREPARE_RETRY": {
      if (state.status !== "playing" || state.isJumping || !state.practiceNeedsRetry) {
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
      if (state.status !== "playing") {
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
        roundLocked: true,
        pendingAdvance: false,
        practiceNeedsRetry: true,
        landedOptionIndex: action.selectedIndex,
        lastFeedback: "incorrect",
        lastResult: "incorrect",
        lastExplanation: createPracticeExplanation(currentQuestion)
      };
    }
    case "ADVANCE_ROUND": {
      if (state.status !== "playing") {
        return state;
      }

      const nextIndex = state.currentQuestionIndex + 1;
      if (nextIndex >= state.questions.length) {
        return {
          ...state,
          status: "finished",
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
      if (state.status !== "playing") {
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

function GamePageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [soundEnabled, setSoundEnabled] = useState<boolean>(false);
  const [jumpCommand, setJumpCommand] = useState<JumpCommand | null>(null);
  const jumpCounterRef = useRef(0);
  const didPersistResultRef = useRef(false);

  const config = useMemo(() => parseGameConfig(new URLSearchParams(searchParams.toString())), [searchParams]);
  const timeLimitSeconds = config.mode === "challenge" ? getChallengeSeconds(config.difficulty) : null;
  const questions = useMemo(
    () => buildQuestions(config.table, config.rangeMin, config.rangeMax),
    [config.rangeMax, config.rangeMin, config.table]
  );
  const initialState = useMemo(
    () =>
      createInitialGameState({
        questions,
        mode: config.mode,
        difficulty: config.difficulty,
        challengeSecondsLeft: timeLimitSeconds
      }),
    [config.difficulty, config.mode, questions, timeLimitSeconds]
  );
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
  const canJump = state.status === "playing" && !state.isJumping && !state.roundLocked && currentQuestion !== null;
  const activeHintText = currentQuestion ? createPracticeExplanation(currentQuestion) : "";

  useEffect(() => {
    if (state.status !== "playing") {
      return;
    }

    const timerId = window.setInterval(() => {
      dispatch({ type: "TICK" });
    }, 1000);

    return () => {
      window.clearInterval(timerId);
    };
  }, [state.status]);

  useEffect(() => {
    if (!state.pendingAdvance || state.status !== "playing") {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      dispatch({ type: "ADVANCE_ROUND" });
    }, 620);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [state.pendingAdvance, state.status]);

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

  const queueJump = useCallback((type: JumpCommand["type"], targetIndex: number | null) => {
    jumpCounterRef.current += 1;
    dispatch({ type: "START_JUMP" });
    setJumpCommand({
      id: jumpCounterRef.current,
      type,
      targetIndex
    });
  }, []);

  const moveLeft = useCallback(() => {
    dispatch({ type: "MOVE_SELECTION", direction: -1 });
  }, []);

  const moveRight = useCallback(() => {
    dispatch({ type: "MOVE_SELECTION", direction: 1 });
  }, []);

  const jumpToSelected = useCallback(() => {
    if (!canJump) {
      return;
    }
    queueJump("option", state.selectedOptionIndex);
  }, [canJump, queueJump, state.selectedOptionIndex]);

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
    if (state.status !== "playing" || state.isJumping || !state.practiceNeedsRetry) {
      return;
    }

    dispatch({ type: "PREPARE_RETRY" });
    queueJump("center", null);
  }, [queueJump, state.isJumping, state.practiceNeedsRetry, state.status]);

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

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.repeat) {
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
  }, [jumpToSelected, moveLeft, moveRight]);

  if (state.status === "finished") {
    return (
      <section className={styles.page}>
        <article className={`surface ${styles.redirectCard}`}>
          <h1>Procesando resultados...</h1>
          <p>Redirigiendo a la pantalla final.</p>
        </article>
      </section>
    );
  }

  return (
    <section className={styles.page}>
      <header className={styles.topBar}>
        <button type="button" className={styles.backButton} onClick={() => router.push("/")}>
          Volver al inicio
        </button>
        <p className={styles.modeLabel}>
          Modo {config.mode === "practice" ? "Práctica" : "Reto"} | Tabla {config.table}
        </p>
      </header>

      <ResponsiveLayout
        scene={
          <DynamicThreeScene
            options={state.options}
            selectedOptionIndex={state.selectedOptionIndex}
            correctOptionIndex={correctOptionIndex}
            highlightCorrectOption={highlightCorrectOption}
            landedOptionIndex={state.landedOptionIndex}
            feedback={state.lastFeedback}
            jumpCommand={jumpCommand}
            controlsLocked={!canJump}
            isJumping={state.isJumping}
            onCubeTap={handleCubeTap}
            onJumpComplete={handleJumpComplete}
          />
        }
        panel={
          <>
            <GameHUD
              score={state.score}
              combo={state.combo}
              bestCombo={state.bestCombo}
              answered={state.answeredCount}
              total={totalQuestions}
              progress={progress}
              mode={config.mode}
              challengeSecondsLeft={state.challengeSecondsLeft}
              feedback={state.lastFeedback}
              soundEnabled={soundEnabled}
              selectedOptionValue={selectedOptionValue}
              controlsDisabled={!canJump}
              retryDisabled={state.status !== "playing" || state.isJumping || !state.practiceNeedsRetry}
              practiceNeedsRetry={state.practiceNeedsRetry}
              onMoveLeft={moveLeft}
              onMoveRight={moveRight}
              onJump={jumpToSelected}
              onRetry={handleRetry}
              onToggleSound={() => setSoundEnabled((value) => !value)}
            />

            <article className={`surface ${styles.questionCard}`}>
              <h1 className={styles.questionTitle}>{currentQuestion?.prompt ?? "Sin preguntas disponibles"}</h1>
              <p className={styles.questionSub}>
                {currentQuestion
                  ? `Pregunta ${state.currentQuestionIndex + 1} de ${totalQuestions}`
                  : "No hay más preguntas en este rango."}
              </p>

              <ul className={styles.optionList}>
                {state.options.map((optionValue, index) => {
                  const isSelected = index === state.selectedOptionIndex;
                  const isHinted = highlightCorrectOption && index === correctOptionIndex;
                  return (
                    <li
                      key={`option-${currentQuestion?.id ?? "none"}-${optionValue}-${index}`}
                      className={`${styles.optionItem} ${isSelected ? styles.optionItemSelected : ""} ${
                        isHinted ? styles.optionItemHinted : ""
                      }`}
                    >
                      {optionValue}
                    </li>
                  );
                })}
              </ul>

              <div className={styles.actionRow}>
                <button
                  type="button"
                  className="btnSecondary"
                  onClick={() => dispatch({ type: "SHOW_HINT" })}
                  disabled={state.hintVisible || !currentQuestion}
                >
                  Mostrar pista
                </button>
                <p className={styles.statusRow}>
                  Si usas pista, un acierto vale {getCorrectPoints(true)} puntos en vez de {getCorrectPoints(false)}.
                </p>
              </div>

              {state.hintVisible && currentQuestion ? <p className={styles.hintBox}>{activeHintText}</p> : null}

              {config.mode === "practice" && state.lastResult === "incorrect" && state.lastExplanation ? (
                <p className={styles.explanationBox}>
                  Explicación: {state.lastExplanation} Pulsa “Intentar de nuevo” para regresar al centro.
                </p>
              ) : null}
            </article>
          </>
        }
      />
    </section>
  );
}

export default function GamePage() {
  return (
    <Suspense
      fallback={
        <section className={styles.page}>
          <div className={styles.sceneLoader}>Preparando juego del pollito...</div>
        </section>
      }
    >
      <GamePageContent />
    </Suspense>
  );
}
