"use client";

/*
  © 2026 — codeado por Codex y Jonathan Silva
*/
import type { ReactNode } from "react";
import styles from "./ResponsiveLayout.module.css";

interface ResponsiveLayoutProps {
  scene: ReactNode;
  panel: ReactNode;
}

export function ResponsiveLayout({ scene, panel }: ResponsiveLayoutProps) {
  return (
    <section className={styles.wrapper}>
      <div className={styles.scene}>{scene}</div>
      <div className={styles.panel}>{panel}</div>
    </section>
  );
}
