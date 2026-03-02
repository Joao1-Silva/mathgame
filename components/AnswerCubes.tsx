"use client";

/*
  © 2026 — codeado por Codex y Jonathan Silva
*/
import { Text } from "@react-three/drei";
import type { FeedbackState } from "@/lib/multiplication";

export interface AnswerCubeData {
  index: number;
  value: number;
  position: [number, number, number];
}

interface AnswerCubesProps {
  cubes: AnswerCubeData[];
  selectedIndex: number;
  correctIndex: number;
  highlightCorrectOption: boolean;
  landedOptionIndex: number | null;
  feedback: FeedbackState;
  disabled: boolean;
  onCubePress: (index: number) => void;
}

function getCubeColor({
  index,
  selectedIndex,
  correctIndex,
  highlightCorrectOption,
  landedOptionIndex,
  feedback
}: {
  index: number;
  selectedIndex: number;
  correctIndex: number;
  highlightCorrectOption: boolean;
  landedOptionIndex: number | null;
  feedback: FeedbackState;
}): string {
  if (landedOptionIndex === index && feedback === "correct") {
    return "#8adfa1";
  }
  if (landedOptionIndex === index && feedback === "incorrect") {
    return "#ff8fa0";
  }
  if (highlightCorrectOption && correctIndex === index) {
    return "#9be8ac";
  }
  if (selectedIndex === index) {
    return "#ffe08d";
  }
  return "#d8ebff";
}

export function AnswerCubes({
  cubes,
  selectedIndex,
  correctIndex,
  highlightCorrectOption,
  landedOptionIndex,
  feedback,
  disabled,
  onCubePress
}: AnswerCubesProps) {
  return (
    <group>
      {cubes.map((cube) => {
        const color = getCubeColor({
          index: cube.index,
          selectedIndex,
          correctIndex,
          highlightCorrectOption,
          landedOptionIndex,
          feedback
        });

        return (
          <group
            key={`${cube.index}-${cube.value}`}
            position={cube.position}
            onPointerDown={(event) => {
              event.stopPropagation();
              if (!disabled) {
                onCubePress(cube.index);
              }
            }}
          >
            <mesh position={[0, -0.33, 0]} receiveShadow>
              <cylinderGeometry args={[0.64, 0.72, 0.22, 24]} />
              <meshStandardMaterial color="#b7d6ff" />
            </mesh>
            <mesh position={[0, 0.16, 0]} castShadow receiveShadow>
              <boxGeometry args={[1.2, 0.9, 1.2]} />
              <meshStandardMaterial color={color} />
            </mesh>
            <Text position={[0, 0.95, 0]} fontSize={0.52} color="#103056" anchorX="center" anchorY="middle">
              {String(cube.value)}
            </Text>
          </group>
        );
      })}
    </group>
  );
}
