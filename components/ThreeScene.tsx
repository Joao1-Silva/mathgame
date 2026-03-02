"use client";

/*
  © 2026 — codeado por Codex y Jonathan Silva
*/
import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { AnswerCubes, type AnswerCubeData } from "@/components/AnswerCubes";
import { ChickCharacter, type ChickMood } from "@/components/ChickCharacter";
import type { FeedbackState } from "@/lib/multiplication";
import styles from "./ThreeScene.module.css";

export interface JumpCommand {
  id: number;
  type: "option" | "center";
  targetIndex: number | null;
}

interface ThreeSceneProps {
  options: number[];
  selectedOptionIndex: number;
  correctOptionIndex: number;
  highlightCorrectOption: boolean;
  landedOptionIndex: number | null;
  feedback: FeedbackState;
  jumpCommand: JumpCommand | null;
  controlsLocked: boolean;
  isJumping: boolean;
  paused: boolean;
  onCubeTap: (index: number) => void;
  onJumpComplete: (command: JumpCommand) => void;
}

interface JumpState {
  command: JumpCommand;
  start: THREE.Vector3;
  end: THREE.Vector3;
  progress: number;
  duration: number;
}

const CENTER_PLATFORM = new THREE.Vector3(0, 0.55, 3.25);

function buildCubeData(options: number[], compact: boolean): AnswerCubeData[] {
  const compactSpacing = compact ? 1.35 : 2.15;
  const xPositions =
    options.length === 3
      ? compact
        ? [-1.45, 0, 1.45]
        : [-2.3, 0, 2.3]
      : options.length === 4
        ? compact
          ? [-1.95, -0.65, 0.65, 1.95]
          : [-3.2, -1.05, 1.05, 3.2]
        : options.map((_, index) => (index - (options.length - 1) / 2) * compactSpacing);

  return options.map((value, index) => ({
    index,
    value,
    position: [xPositions[index] ?? 0, 0, compact ? -0.6 : -0.85] satisfies [number, number, number]
  }));
}

function SceneContent({
  options,
  selectedOptionIndex,
  correctOptionIndex,
  highlightCorrectOption,
  landedOptionIndex,
  feedback,
  jumpCommand,
  controlsLocked,
  isJumping,
  paused,
  onCubeTap,
  onJumpComplete
}: ThreeSceneProps) {
  const { camera, size } = useThree();
  const compact = size.width < 560;
  const cubeData = useMemo(() => buildCubeData(options, compact), [compact, options]);
  const cubeAnchors = useMemo(
    () => cubeData.map((cube) => new THREE.Vector3(cube.position[0], 0.55, cube.position[2])),
    [cubeData]
  );
  const chickPositionRef = useRef(CENTER_PLATFORM.clone());
  const chickAnchorRef = useRef(CENTER_PLATFORM.clone());
  const jumpStateRef = useRef<JumpState | null>(null);
  const lastCommandIdRef = useRef(0);
  const onJumpCompleteRef = useRef(onJumpComplete);
  const cameraTargetRef = useRef(new THREE.Vector3(0, 5.8, 10.6));
  const cameraLookAtRef = useRef(new THREE.Vector3(0, 0.85, 0.25));
  const cameraLookAtTargetRef = useRef(new THREE.Vector3(0, 0.85, 0.25));

  useEffect(() => {
    onJumpCompleteRef.current = onJumpComplete;
  }, [onJumpComplete]);

  useEffect(() => {
    chickAnchorRef.current.copy(CENTER_PLATFORM);
    chickPositionRef.current.copy(CENTER_PLATFORM);
    jumpStateRef.current = null;
  }, [options]);

  useEffect(() => {
    if (!jumpCommand || jumpCommand.id === lastCommandIdRef.current) {
      return;
    }

    lastCommandIdRef.current = jumpCommand.id;
    const start = chickAnchorRef.current.clone();
    let end = CENTER_PLATFORM.clone();

    if (jumpCommand.type === "option" && jumpCommand.targetIndex !== null) {
      end = cubeAnchors[jumpCommand.targetIndex]?.clone() ?? end;
    }

    jumpStateRef.current = {
      command: jumpCommand,
      start,
      end,
      progress: 0,
      duration: 0.46
    };
  }, [cubeAnchors, jumpCommand]);

  useFrame((_, delta) => {
    const isPortrait = size.height > size.width;
    const isSmallViewport = size.width < 520;
    const targetY = isPortrait ? (isSmallViewport ? 5.25 : 5.7) : 5.8;
    const targetZ = isPortrait ? (isSmallViewport ? 9.6 : 10.8) : 10.6;
    const lookAtY = isPortrait ? 0.78 : 0.85;
    const lookAtZ = isPortrait ? (isSmallViewport ? 1.2 : 0.55) : 0.25;
    cameraTargetRef.current.set(0, targetY, targetZ);
    cameraLookAtTargetRef.current.set(0, lookAtY, lookAtZ);
    camera.position.lerp(cameraTargetRef.current, Math.min(1, delta * 3.1));
    cameraLookAtRef.current.lerp(cameraLookAtTargetRef.current, Math.min(1, delta * 3.1));
    camera.lookAt(cameraLookAtRef.current);

    if (paused) {
      return;
    }

    const jumpState = jumpStateRef.current;
    if (!jumpState) {
      chickPositionRef.current.lerp(chickAnchorRef.current, Math.min(1, delta * 9));
      return;
    }

    const nextProgress = Math.min(1, jumpState.progress + delta / jumpState.duration);
    jumpState.progress = nextProgress;
    const groundX = THREE.MathUtils.lerp(jumpState.start.x, jumpState.end.x, nextProgress);
    const groundY = THREE.MathUtils.lerp(jumpState.start.y, jumpState.end.y, nextProgress);
    const groundZ = THREE.MathUtils.lerp(jumpState.start.z, jumpState.end.z, nextProgress);
    const hopHeight = Math.sin(Math.PI * nextProgress) * 1.05;
    chickPositionRef.current.set(groundX, groundY + hopHeight, groundZ);

    if (nextProgress >= 1) {
      chickAnchorRef.current.copy(jumpState.end);
      chickPositionRef.current.copy(jumpState.end);
      jumpStateRef.current = null;
      onJumpCompleteRef.current(jumpState.command);
    }
  });

  const chickMood: ChickMood =
    paused
      ? "idle"
      : isJumping
        ? "jump"
      : feedback === "correct" && landedOptionIndex !== null
        ? "happy"
        : feedback === "incorrect" && landedOptionIndex !== null
          ? "oops"
          : "idle";

  return (
    <>
      <color attach="background" args={["#e8f6ff"]} />
      <fog attach="fog" args={["#e8f6ff", 6, 15]} />
      <ambientLight intensity={0.92} />
      <directionalLight position={[6, 8, 5]} intensity={1.08} castShadow />
      <hemisphereLight intensity={0.35} groundColor="#b6d8ff" color="#ffffff" />

      <mesh rotation-x={-Math.PI / 2} position={[0, -0.15, 0]} receiveShadow>
        <planeGeometry args={[15.5, 13.5]} />
        <meshStandardMaterial color="#d8ecff" />
      </mesh>

      <mesh position={[0, 0.2, 3.25]} receiveShadow castShadow>
        <cylinderGeometry args={[0.95, 1.08, 0.36, 24]} />
        <meshStandardMaterial color="#c4ddff" />
      </mesh>

      <AnswerCubes
        cubes={cubeData}
        selectedIndex={selectedOptionIndex}
        correctIndex={correctOptionIndex}
        highlightCorrectOption={highlightCorrectOption}
        landedOptionIndex={landedOptionIndex}
        feedback={feedback}
        disabled={controlsLocked || paused}
        onCubePress={onCubeTap}
      />

      <ChickCharacter positionRef={chickPositionRef} mood={chickMood} paused={paused} />
    </>
  );
}

export function ThreeScene(props: ThreeSceneProps) {
  return (
    <div className={styles.canvasWrap} aria-label="Escena 3D en pantalla completa">
      <Canvas
        shadows
        dpr={[1, 1.5]}
        camera={{ position: [0, 5.9, 10.2], fov: 52 }}
        gl={{
          antialias: false,
          powerPreference: "high-performance"
        }}
      >
        <SceneContent {...props} />
      </Canvas>
    </div>
  );
}
