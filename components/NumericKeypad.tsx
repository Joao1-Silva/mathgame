"use client";

/*
  © 2026 — codeado por Codex y Jonathan Silva
*/
import styles from "./NumericKeypad.module.css";

interface NumericKeypadProps {
  disabled: boolean;
  onDigit: (digit: string) => void;
  onBackspace: () => void;
  onClear: () => void;
  onSubmit: () => void;
}

const DIGITS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"];

export function NumericKeypad({ disabled, onDigit, onBackspace, onClear, onSubmit }: NumericKeypadProps) {
  return (
    <section className={styles.keypad} aria-label="Teclado numérico móvil">
      <div className={styles.grid}>
        {DIGITS.slice(0, 9).map((digit) => (
          <button
            key={digit}
            type="button"
            className={styles.keyButton}
            onClick={() => onDigit(digit)}
            disabled={disabled}
            aria-label={`Ingresar ${digit}`}
          >
            {digit}
          </button>
        ))}
        <button type="button" className={styles.actionButton} onClick={onClear} disabled={disabled}>
          Limpiar
        </button>
        <button
          type="button"
          className={styles.keyButton}
          onClick={() => onDigit(DIGITS[9])}
          disabled={disabled}
          aria-label="Ingresar 0"
        >
          0
        </button>
        <button type="button" className={styles.actionButton} onClick={onBackspace} disabled={disabled}>
          Borrar
        </button>
      </div>
      <button type="button" className={styles.submitButton} onClick={onSubmit} disabled={disabled}>
        Responder
      </button>
    </section>
  );
}
