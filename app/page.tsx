"use client";

/*
  © 2026 — codeado por Codex y Jonathan Silva
*/
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import styles from "./home.module.css";
import { type Difficulty, type GameMode, getChallengeSeconds } from "@/lib/multiplication";
import { getBestScoreByTable } from "@/lib/storage";

const TABLE_OPTIONS = Array.from({ length: 12 }, (_, index) => index + 1);

const DIFFICULTY_LABELS: Record<Difficulty, string> = {
  easy: "Fácil",
  medium: "Medio",
  hard: "Difícil"
};

export default function HomePage() {
  const router = useRouter();
  const [table, setTable] = useState<number>(7);
  const [rangeMin, setRangeMin] = useState<number>(1);
  const [rangeMax, setRangeMax] = useState<number>(12);
  const [mode, setMode] = useState<GameMode>("practice");
  const [difficulty, setDifficulty] = useState<Difficulty>("easy");
  const [bestScore, setBestScore] = useState<number>(0);

  useEffect(() => {
    setBestScore(getBestScoreByTable(table));
  }, [table]);

  function startGame(): void {
    const min = Math.min(rangeMin, rangeMax);
    const max = Math.max(rangeMin, rangeMax);
    const query = new URLSearchParams({
      table: String(table),
      min: String(min),
      max: String(max),
      mode,
      difficulty
    });
    router.push(`/game?${query.toString()}`);
  }

  return (
    <section className={styles.wrapper}>
      <article className={`surface ${styles.hero}`}>
        <h1 className={styles.title}>Mathgame 3D</h1>
        <p className={styles.subtitle}>
          Entrena tablas de multiplicar con una escena 3D ligera y dinámica. Elige modo práctica para aprender con
          pistas o modo reto para competir contra el tiempo.
        </p>
        <p className={styles.bestScore}>Mejor puntaje en tabla {table}: {bestScore}</p>
      </article>

      <article className={`surface ${styles.formCard}`}>
        <div className={styles.fieldGroup}>
          <label className={styles.fieldLabel} htmlFor="table-select">
            Tabla
          </label>
          <select
            id="table-select"
            className={styles.select}
            value={table}
            onChange={(event) => setTable(Number(event.target.value))}
          >
            {TABLE_OPTIONS.map((option) => (
              <option key={option} value={option}>
                Tabla del {option}
              </option>
            ))}
          </select>
        </div>

        <div className={styles.fieldGroup}>
          <span className={styles.fieldLabel}>Rango</span>
          <div className={styles.rangeRow}>
            <label>
              <span className="visuallyHidden">Inicio del rango</span>
              <select
                className={styles.select}
                value={rangeMin}
                onChange={(event) => setRangeMin(Number(event.target.value))}
              >
                {TABLE_OPTIONS.map((option) => (
                  <option key={`min-${option}`} value={option}>
                    Desde {option}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span className="visuallyHidden">Fin del rango</span>
              <select
                className={styles.select}
                value={rangeMax}
                onChange={(event) => setRangeMax(Number(event.target.value))}
              >
                {TABLE_OPTIONS.map((option) => (
                  <option key={`max-${option}`} value={option}>
                    Hasta {option}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        <div className={styles.fieldGroup}>
          <span className={styles.fieldLabel}>Modo</span>
          <div className={styles.modeRow} role="radiogroup" aria-label="Modo de juego">
            <button
              type="button"
              className={`${styles.optionButton} ${mode === "practice" ? styles.optionButtonActive : ""}`}
              aria-pressed={mode === "practice"}
              onClick={() => setMode("practice")}
            >
              Práctica
            </button>
            <button
              type="button"
              className={`${styles.optionButton} ${mode === "challenge" ? styles.optionButtonActive : ""}`}
              aria-pressed={mode === "challenge"}
              onClick={() => setMode("challenge")}
            >
              Reto
            </button>
          </div>
        </div>

        <div className={styles.fieldGroup}>
          <span className={styles.fieldLabel}>Dificultad</span>
          <div className={styles.difficultyRow} role="radiogroup" aria-label="Dificultad">
            {(Object.keys(DIFFICULTY_LABELS) as Difficulty[]).map((level) => (
              <button
                key={level}
                type="button"
                className={`${styles.optionButton} ${difficulty === level ? styles.optionButtonActive : ""}`}
                aria-pressed={difficulty === level}
                onClick={() => setDifficulty(level)}
              >
                {DIFFICULTY_LABELS[level]}
              </button>
            ))}
          </div>
          <p className={styles.challengeHint}>
            En reto: {DIFFICULTY_LABELS[difficulty]} = {getChallengeSeconds(difficulty)} segundos.
          </p>
        </div>

        <button className={`btnPrimary ${styles.playButton}`} type="button" onClick={startGame}>
          Jugar
        </button>
      </article>
    </section>
  );
}
