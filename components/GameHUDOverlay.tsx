"use client";

/*
  © 2026 — codeado por Codex y Jonathan Silva
*/
import styles from "./GameHUDOverlay.module.css";
import type { FeedbackState, GameMode } from "@/lib/multiplication";
import { formatTime } from "@/lib/multiplication";

interface GameHUDOverlayProps {
  questionText: string;
  score: number;
  combo: number;
  bestCombo: number;
  answered: number;
  total: number;
  progress: number;
  mode: GameMode;
  challengeSecondsLeft: number | null;
  feedback: FeedbackState;
  selectedOptionValue: number | null;
  options: number[];
  selectedOptionIndex: number;
  hintVisible: boolean;
  hintText: string;
  explanation: string;
  practiceNeedsRetry: boolean;
  paused: boolean;
  controlsDisabled: boolean;
  soundEnabled: boolean;
  onMoveLeft: () => void;
  onMoveRight: () => void;
  onJump: () => void;
  onRetry: () => void;
  onHint: () => void;
  onPause: () => void;
  onResume: () => void;
  onRestart: () => void;
  onExit: () => void;
  onToggleSound: () => void;
}

export function GameHUDOverlay({
  questionText,
  score,
  combo,
  bestCombo,
  answered,
  total,
  progress,
  mode,
  challengeSecondsLeft,
  feedback,
  selectedOptionValue,
  options,
  selectedOptionIndex,
  hintVisible,
  hintText,
  explanation,
  practiceNeedsRetry,
  paused,
  controlsDisabled,
  soundEnabled,
  onMoveLeft,
  onMoveRight,
  onJump,
  onRetry,
  onHint,
  onPause,
  onResume,
  onRestart,
  onExit,
  onToggleSound
}: GameHUDOverlayProps) {
  return (
    <div className={styles.layer} aria-live="polite">
      <header className={styles.topRow}>
        <article className={styles.questionCard}>
          <p className={styles.questionLabel}>Pregunta</p>
          <h1 className={styles.questionText}>{questionText}</h1>
          <p className={styles.progressText}>
            Progreso: {answered}/{total}
          </p>
          <div className={styles.progressTrack} role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
            <div className={styles.progressValue} style={{ width: `${progress}%` }} />
          </div>
        </article>

        <aside className={styles.metricsCard}>
          <p className={styles.metricLine}>Puntaje: {score}</p>
          <p className={styles.metricLine}>Combo: {combo}</p>
          <p className={styles.metricLine}>Mejor combo: {bestCombo}</p>
          {mode === "challenge" && challengeSecondsLeft !== null ? (
            <p className={styles.metricLine}>Tiempo: {formatTime(challengeSecondsLeft)}</p>
          ) : null}
          <div className={styles.actions}>
            <button type="button" className={styles.actionButton} onClick={onToggleSound}>
              Sonido {soundEnabled ? "ON" : "OFF"}
            </button>
            <button type="button" className={styles.actionButton} onClick={onPause}>
              {paused ? "Reanudar" : "Pausar"}
            </button>
            <button type="button" className={styles.actionDanger} onClick={onExit}>
              Salir
            </button>
          </div>
        </aside>
      </header>

      <section className={styles.centerInfo}>
        <p
          className={`${styles.feedback} ${
            feedback === "correct" ? styles.feedbackCorrect : feedback === "incorrect" ? styles.feedbackIncorrect : ""
          }`}
        >
          {feedback === "correct"
            ? "¡Buen salto!"
            : feedback === "incorrect"
              ? "Oops, intenta otra estrategia"
              : "Selecciona un cubo y salta"}
        </p>
        <ul className={styles.optionList}>
          {options.map((value, index) => (
            <li
              key={`hud-option-${value}-${index}`}
              className={`${styles.optionChip} ${selectedOptionIndex === index ? styles.optionSelected : ""}`}
            >
              {value}
            </li>
          ))}
        </ul>
        <p className={styles.selectionText}>Opción seleccionada: {selectedOptionValue ?? "-"}</p>
      </section>

      <footer className={styles.bottomRow}>
        <div className={styles.controlsCard}>
          <p className={styles.controlsHint}>Teclado: ← / → o A / D para elegir, Espacio o Enter para saltar.</p>
          <div className={styles.mobileControls}>
            <button type="button" className={styles.controlButton} onClick={onMoveLeft} disabled={controlsDisabled}>
              Izquierda
            </button>
            <button type="button" className={styles.jumpButton} onClick={onJump} disabled={controlsDisabled}>
              Saltar
            </button>
            <button type="button" className={styles.controlButton} onClick={onMoveRight} disabled={controlsDisabled}>
              Derecha
            </button>
          </div>
          <div className={styles.secondaryControls}>
            {mode === "practice" ? (
              <button type="button" className={styles.secondaryButton} onClick={onHint} disabled={hintVisible || paused}>
                Mostrar pista
              </button>
            ) : null}
            {practiceNeedsRetry ? (
              <button type="button" className={styles.secondaryButton} onClick={onRetry} disabled={controlsDisabled}>
                Intentar de nuevo
              </button>
            ) : null}
          </div>
          {hintVisible && mode === "practice" ? <p className={styles.hintBox}>{hintText}</p> : null}
          {explanation ? <p className={styles.explanationBox}>Explicación: {explanation}</p> : null}
        </div>

        <p className={styles.copyright}>© 2026 — codeado por Codex y Jonathan Silva</p>
      </footer>

      {paused ? (
        <div className={styles.pauseBackdrop} role="dialog" aria-modal="true" aria-label="Juego pausado">
          <article className={styles.pauseModal}>
            <h2 className={styles.pauseTitle}>Juego en pausa</h2>
            <p className={styles.pauseText}>Puedes reanudar, reiniciar o volver al inicio.</p>
            <div className={styles.pauseActions}>
              <button type="button" className={styles.pausePrimary} onClick={onResume}>
                Reanudar
              </button>
              <button type="button" className={styles.pauseSecondary} onClick={onRestart}>
                Reiniciar
              </button>
              <button type="button" className={styles.pauseSecondary} onClick={onExit}>
                Volver al inicio
              </button>
            </div>
          </article>
        </div>
      ) : null}
    </div>
  );
}
