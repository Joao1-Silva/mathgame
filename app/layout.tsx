/*
  © 2026 — codeado por Codex y Jonathan Silva
*/
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Mathgame 3D",
  description: "Juego didáctico 3D para practicar tablas de multiplicar."
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover"
};

interface RootLayoutProps {
  children: ReactNode;
}

export default function RootLayout({ children }: RootLayoutProps) {
  return (
    <html lang="es">
      <body>
        <div className="appShell">
          <main className="pageContainer">{children}</main>
          <footer className="appFooter">© 2026 — codeado por Codex y Jonathan Silva</footer>
        </div>
      </body>
    </html>
  );
}
