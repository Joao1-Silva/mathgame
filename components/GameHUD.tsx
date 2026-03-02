"use client";

/*
  © 2026 — codeado por Codex y Jonathan Silva
*/
import styles from "./GameHUD.module.css";
import type { FeedbackState, GameMode } from "@/lib/multiplication";
import { formatTime } from "@/lib/multiplication";

interface GameHUDProps {
  score: number;
  combo: number;
  bestCombo: number;
  answered: number;
  total: number;
  progress: number;
  mode: GameMode;
  challengeSecondsLeft: number | null;
  feedback: FeedbackState;
  soundEnabled: boolean;
  selectedOptionValue: number | null;
  controlsDisabled: boolean;
  retryDisabled: boolean;
  practiceNeedsRetry: boolean;
  onMoveLeft: () => void;
  onMoveRight: () => void;
  onJump: () => void;
  onRetry: () => void;
  onToggleSound: () => void;
}

export function GameHUD({
  score,
  combo,
  bestCombo,
  answered,
  total,
  progress,
  mode,
  challengeSecondsLeft,
  feedback,
  soundEnabled,
  selectedOptionValue,
  controlsDisabled,
  retryDisabled,
  practiceNeedsRetry,
  onMoveLeft,
  onMoveRight,
  onJump,
  onRetry,
  onToggleSound
}: GameHUDProps) {
  return (
    <section className={`surface ${styles.hud}`} aria-live="polite">
      <div className={styles.row}>
        <article className={styles.metric}>
          <span className={styles.metricLabel}>Puntaje</span>
          <p className={styles.metricValue}>{score}</p>
        </article>
        <article className={styles.metric}>
          <span className={styles.metricLabel}>Combo</span>
          <p className={styles.metricValue}>{combo}</p>
        </article>
        <article className={styles.metric}>
          <span className={styles.metricLabel}>Mejor combo</span>
          <p className={styles.metricValue}>{bestCombo}</p>
        </article>
      </div>

      <div>
        <div className={styles.statusRow}>
          <strong>
            Progreso: {answered}/{total}
          </strong>
          {mode === "challenge" && challengeSecondsLeft !== null ? <strong>Tiempo: {formatTime(challengeSecondsLeft)}</strong> : null}
        </div>
        <div className={styles.progressTrack} role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
          <div className={styles.progressValue} style={{ width: `${progress}%` }} />
        </div>
      </div>

      <div className={styles.statusRow}>
        <p
          className={`${styles.feedback} ${
            feedback === "correct" ? styles.correct : feedback === "incorrect" ? styles.incorrect : ""
          }`}
        >
          {feedback === "correct"
            ? "¡Buen salto!"
            : feedback === "incorrect"
              ? "Oops, ese cubo no era"
              : "Selecciona un cubo y salta"}
        </p>
        <button className={styles.soundButton} type="button" onClick={onToggleSound}>
          Sonido: {soundEnabled ? "ON" : "OFF"}
        </button>
      </div>

      <div className={styles.controlsWrap}>
        <p className={styles.controlHint}>Opción seleccionada: {selectedOptionValue ?? "-"}</p>
        <p className={styles.desktopHint}>Teclado: ← / → o A / D para elegir, Espacio o Enter para saltar.</p>
        <div className={styles.controlsRow}>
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
        {practiceNeedsRetry ? (
          <button type="button" className={styles.retryButton} onClick={onRetry} disabled={retryDisabled}>
            Intentar de nuevo
          </button>
        ) : null}
      </div>
    </section>
  );
}
