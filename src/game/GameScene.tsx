/**
 * Main 3D game scene.
 * Orchestrates all scene sub-components within a React Three Fiber Canvas.
 *
 * Sub-components extracted to src/game/scene/ for modularity:
 * - Lights: Scene lighting setup
 * - HeadProjection: Floor projection/crosshair for spatial awareness
 * - FoodProjection: Proximity-based food column indicator
 * - DirectionArrow: Direction indicator above snake head
 * - FoodIndicator: Subtle line from head to food
 * - CameraController: Orbit controls with gamepad support
 */
import React, { useCallback, useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { Stars } from '@react-three/drei';
import * as THREE from 'three';
import Snake3D from './Snake3D';
import Food3D from './Food3D';
import Arena3D from './Arena3D';
import { GameState } from './types';
import { CAMERA_INITIAL_POSITION } from './config';
import {
  Lights,
  HeadProjection,
  FoodProjection,
  DirectionArrow,
  FoodIndicator,
  CameraController,
} from './scene';

interface GameSceneProps {
  gameState: GameState;
  onCameraResetReady?: (resetFn: () => void) => void;
  cameraValuesRef?: React.RefObject<{ rx: number; ry: number; zoom: number }>;
}

interface SceneContentProps {
  gameState: GameState;
  onCameraResetReady: (resetFn: () => void) => void;
  cameraValuesRef: React.RefObject<{ rx: number; ry: number; zoom: number }>;
}

function SceneContent({ gameState, onCameraResetReady, cameraValuesRef }: SceneContentProps) {
  const head = gameState.snake[0];

  return (
    <>
      <color attach="background" args={['#070714']} />
      <fog attach="fog" args={['#070714', 40, 70]} />
      <Lights />
      <Stars radius={40} depth={50} count={1500} factor={2.5} saturation={0.5} fade speed={0.8} />

      <Arena3D gridSize={gameState.gridSize} headPosition={head} />
      <Snake3D segments={gameState.snake} />
      <Food3D position={gameState.food} />
      <HeadProjection gameState={gameState} />
      <FoodProjection gameState={gameState} />
      <DirectionArrow gameState={gameState} />
      <FoodIndicator gameState={gameState} />

      <CameraController
        gameOver={gameState.gameOver}
        onResetReady={onCameraResetReady}
        cameraValuesRef={cameraValuesRef}
      />
    </>
  );
}

const defaultCameraValuesRef = { current: { rx: 0, ry: 0, zoom: 0 } };

// Memoize static Canvas props to avoid recreating objects each render
const CANVAS_CAMERA = {
  position: [CAMERA_INITIAL_POSITION.x, CAMERA_INITIAL_POSITION.y, CAMERA_INITIAL_POSITION.z] as [number, number, number],
  fov: 50,
};
const CANVAS_STYLE = { background: 'transparent' } as const;
const CANVAS_GL = { antialias: true, alpha: true } as const;
const onCanvasCreated = ({ gl }: { gl: THREE.WebGLRenderer }) => {
  gl.localClippingEnabled = true;
};

export default function GameScene({ gameState, onCameraResetReady, cameraValuesRef }: GameSceneProps) {
  // Memoize to avoid creating a new function reference each render → prevents CameraController re-mount
  const handleResetReady = useCallback((resetFn: () => void) => {
    if (onCameraResetReady) {
      onCameraResetReady(resetFn);
    }
  }, [onCameraResetReady]);

  const resolvedCameraRef = useMemo(
    () => cameraValuesRef ?? defaultCameraValuesRef,
    [cameraValuesRef],
  );

  return (
    <Canvas
      camera={CANVAS_CAMERA}
      style={CANVAS_STYLE}
      gl={CANVAS_GL}
      onCreated={onCanvasCreated}
    >
      <SceneContent
        gameState={gameState}
        onCameraResetReady={handleResetReady}
        cameraValuesRef={resolvedCameraRef}
      />
    </Canvas>
  );
}
