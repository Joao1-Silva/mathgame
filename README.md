# Mathgame 3D

Juego didáctico 3D para aprender tablas de multiplicar con **Next.js App Router + TypeScript + React Three Fiber**.

## Características

- Home con selección de tabla (1-12), rango, modo y dificultad.
- Modo **Práctica** con explicación al fallar, pista y reintento.
- Modo **Reto** con temporizador según dificultad.
- Mecánica visual infantil:
  - Un **pollito 3D** salta entre cubos de respuestas.
  - Cada pregunta genera 3 o 4 opciones según dificultad.
  - Correcto: animación feliz y cubo verde.
  - Incorrecto: animación "oops", cubo rojo y explicación didáctica.
- Puntaje:
  - `+10` respuesta correcta.
  - `-5` respuesta incorrecta.
  - Si se usa pista, el acierto baja a `+6`.
- Combo de aciertos y mejor combo.
- Progreso por barra y contador.
- Persistencia en `localStorage`:
  - Mejor puntaje por tabla.
  - Último resultado para la pantalla `/results`.
- UI responsive:
  - Desktop: canvas grande + panel lateral con HUD.
  - Móvil/tablet: botones grandes de control y tap directo en cubos.
- Footer global:
  - `© 2026 — codeado por Codex y Jonathan Silva`

## Controles

- Desktop:
  - `← / →` o `A / D` para seleccionar cubo.
  - `Espacio` o `Enter` para saltar.
  - Click sobre cubo para saltar directo.
- Mobile/Tablet:
  - Botones grandes `Izquierda / Saltar / Derecha`.
  - Tap directo sobre cubos.

## Stack

- Next.js 16 (App Router)
- React + TypeScript
- Three.js con `@react-three/fiber` y `@react-three/drei`
- CSS Modules
- ESLint flat config (compatible con Next 16)

## Requisitos

- Node.js 20+ recomendado
- npm 10+ recomendado

## Instalación

```bash
npm install
```

## Ejecutar en local

```bash
npm run dev
```

Abrir: `http://localhost:3000`

## Scripts

- `npm run dev`: entorno de desarrollo
- `npm run build`: build de producción
- `npm run start`: servir build de producción
- `npm run lint`: validación ESLint
- `npm run typecheck`: validación TypeScript

## Deploy en Vercel

1. Sube el repositorio a GitHub.
2. Entra a [https://vercel.com](https://vercel.com) y crea un nuevo proyecto.
3. Importa el repositorio.
4. Vercel detecta Next.js automáticamente.
5. Comandos recomendados:
   - Install Command: `npm install`
   - Build Command: `npm run build`
   - Output: automático (Next.js)
6. Haz clic en **Deploy**.

No requiere hacks ni dependencias nativas especiales.

## Estructura principal

```txt
app/
  page.tsx
  game/page.tsx
  results/page.tsx
components/
  GameHUD.tsx
  ThreeScene.tsx
  ChickCharacter.tsx
  AnswerCubes.tsx
  ResponsiveLayout.tsx
lib/
  multiplication.ts
  storage.ts
```

## Notas de performance

- Escena 3D cargada con `dynamic(..., { ssr: false })`.
- Canvas con DPR limitado (`[1, 1.5]`).
- Geometrías simples y sin texturas pesadas.
- Sin librerías de física.
