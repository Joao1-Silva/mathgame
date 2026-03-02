"use client";

/*
  © 2026 — codeado por Codex y Jonathan Silva
*/
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import styles from "./results.module.css";
import type { GameResult } from "@/lib/multiplication";
import { formatTime } from "@/lib/multiplication";
import { getLastResult } from "@/lib/storage";

export default function ResultsPage() {
  const router = useRouter();
  const [result] = useState<GameResult | null>(() => getLastResult());

  const retryUrl = useMemo(() => {
    if (!result) {
      return "/";
    }
    const query = new URLSearchParams({
      table: String(result.table),
      min: String(result.rangeMin),
      max: String(result.rangeMax),
      mode: result.mode,
      difficulty: result.difficulty
    });
    return `/game?${query.toString()}`;
  }, [result]);

  if (!result) {
    return (
      <section className={styles.wrapper}>
        <article className={`surface ${styles.emptyCard}`}>
          <h1 className={styles.title}>No hay resultados aún</h1>
          <p className={styles.subtitle}>Completa una partida para ver estadísticas.</p>
          <button type="button" className="btnPrimary" onClick={() => router.push("/")}>
            Ir al inicio
          </button>
        </article>
      </section>
    );
  }

  return (
    <section className={styles.wrapper}>
      <article className={`surface ${styles.summaryCard}`}>
        <h1 className={styles.title}>Resultados</h1>
        <p className={styles.subtitle}>
          Tabla {result.table} | Rango {result.rangeMin}..{result.rangeMax} |{" "}
          {result.mode === "challenge" ? "Modo Reto" : "Modo Práctica"}
        </p>
        {result.finishedByTimeout ? <p className={styles.subtitle}>Finalizado por tiempo agotado.</p> : null}

        <div className={styles.metricsGrid}>
          <article className={styles.metric}>
            <p className={styles.metricLabel}>Puntaje final</p>
            <p className={styles.metricValue}>{result.score}</p>
          </article>
          <article className={styles.metric}>
            <p className={styles.metricLabel}>Aciertos / Fallos</p>
            <p className={styles.metricValue}>
              {result.correct} / {result.incorrect}
            </p>
          </article>
          <article className={styles.metric}>
            <p className={styles.metricLabel}>Accuracy</p>
            <p className={styles.metricValue}>{result.accuracy}%</p>
          </article>
          <article className={styles.metric}>
            <p className={styles.metricLabel}>Mejor combo</p>
            <p className={styles.metricValue}>{result.bestCombo}</p>
          </article>
          <article className={styles.metric}>
            <p className={styles.metricLabel}>Tiempo usado</p>
            <p className={styles.metricValue}>{formatTime(result.elapsedSeconds)}</p>
          </article>
          <article className={styles.metric}>
            <p className={styles.metricLabel}>Preguntas respondidas</p>
            <p className={styles.metricValue}>
              {result.answeredQuestions}/{result.totalQuestions}
            </p>
          </article>
        </div>
      </article>

      <div className={styles.actions}>
        <button type="button" className="btnPrimary" onClick={() => router.push(retryUrl)}>
          Reintentar
        </button>
        <button type="button" className="btnSecondary" onClick={() => router.push("/")}>
          Volver al inicio
        </button>
      </div>
    </section>
  );
}
