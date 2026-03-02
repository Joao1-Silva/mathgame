"use client";

/*
  © 2026 — codeado por Codex y Jonathan Silva
*/
import { Suspense, useMemo } from "react";
import { useSearchParams } from "next/navigation";
import styles from "./game.module.css";
import { GameFullscreen } from "@/components/GameFullscreen";
import { parseGameConfig } from "@/lib/multiplication";

function GamePageContent() {
  const searchParams = useSearchParams();
  const config = useMemo(() => parseGameConfig(new URLSearchParams(searchParams.toString())), [searchParams]);

  return <GameFullscreen config={config} />;
}

export default function GamePage() {
  return (
    <Suspense
      fallback={
        <div className={styles.loaderWrap}>
          <div className={styles.loaderCard}>Preparando experiencia 3D...</div>
        </div>
      }
    >
      <GamePageContent />
    </Suspense>
  );
}
