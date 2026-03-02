"use client";

/*
  © 2026 — codeado por Codex y Jonathan Silva
*/
import { useRef } from "react";
import type { MutableRefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

export type ChickMood = "idle" | "jump" | "happy" | "oops";

interface ChickCharacterProps {
  positionRef: MutableRefObject<THREE.Vector3>;
  mood: ChickMood;
  paused: boolean;
}

export function ChickCharacter({ positionRef, mood, paused }: ChickCharacterProps) {
  const chickRef = useRef<THREE.Group>(null);
  const targetScaleRef = useRef(new THREE.Vector3(1, 1, 1));

  useFrame(({ clock }, delta) => {
    const chick = chickRef.current;
    if (!chick) {
      return;
    }

    if (paused) {
      return;
    }

    const elapsed = clock.getElapsedTime();
    let bobOffset = Math.sin(elapsed * 4) * 0.04;
    let tilt = 0;

    if (mood === "jump") {
      bobOffset = Math.sin(elapsed * 11) * 0.02;
      targetScaleRef.current.set(0.94, 1.08, 0.94);
    } else if (mood === "happy") {
      bobOffset = Math.abs(Math.sin(elapsed * 11)) * 0.11;
      targetScaleRef.current.set(1.08, 0.94, 1.08);
    } else if (mood === "oops") {
      bobOffset = Math.sin(elapsed * 3.5) * 0.03;
      tilt = Math.sin(elapsed * 22) * 0.13;
      targetScaleRef.current.set(1.03, 0.98, 1.03);
    } else {
      targetScaleRef.current.set(1, 1, 1);
    }

    chick.position.set(positionRef.current.x, positionRef.current.y + bobOffset, positionRef.current.z);
    chick.rotation.z = THREE.MathUtils.damp(chick.rotation.z, tilt, 10, delta);
    chick.scale.lerp(targetScaleRef.current, Math.min(1, delta * 12));
  });

  return (
    <group ref={chickRef} castShadow receiveShadow>
      <mesh castShadow receiveShadow position={[0, 0.52, 0]}>
        <sphereGeometry args={[0.46, 22, 22]} />
        <meshStandardMaterial color="#ffd64d" />
      </mesh>

      <mesh castShadow receiveShadow position={[0, 0.94, 0.16]}>
        <sphereGeometry args={[0.28, 18, 18]} />
        <meshStandardMaterial color="#ffe26a" />
      </mesh>

      <mesh castShadow position={[0, 0.9, 0.45]} rotation={[Math.PI / 2, 0, 0]}>
        <coneGeometry args={[0.1, 0.24, 10]} />
        <meshStandardMaterial color="#ff9d2f" />
      </mesh>

      <mesh castShadow position={[-0.08, 0.98, 0.38]}>
        <sphereGeometry args={[0.03, 8, 8]} />
        <meshStandardMaterial color="#121212" />
      </mesh>
      <mesh castShadow position={[0.08, 0.98, 0.38]}>
        <sphereGeometry args={[0.03, 8, 8]} />
        <meshStandardMaterial color="#121212" />
      </mesh>

      <mesh castShadow receiveShadow position={[-0.14, 0.17, 0.04]}>
        <cylinderGeometry args={[0.03, 0.03, 0.2, 10]} />
        <meshStandardMaterial color="#e8861f" />
      </mesh>
      <mesh castShadow receiveShadow position={[0.14, 0.17, 0.04]}>
        <cylinderGeometry args={[0.03, 0.03, 0.2, 10]} />
        <meshStandardMaterial color="#e8861f" />
      </mesh>
    </group>
  );
}
