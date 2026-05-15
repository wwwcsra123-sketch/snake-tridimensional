/**
 * Camera controller with orbit controls, gamepad stick/zoom support, and reset functionality.
 * Auto-rotates when game is over.
 */
import React, { useRef, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { CAMERA_INITIAL_POSITION } from '../config';

interface CameraControllerProps {
  gameOver: boolean;
  onResetReady: (resetFn: () => void) => void;
  cameraValuesRef: React.RefObject<{ rx: number; ry: number; zoom: number }>;
}

const CAMERA_POS = new THREE.Vector3(
  CAMERA_INITIAL_POSITION.x,
  CAMERA_INITIAL_POSITION.y,
  CAMERA_INITIAL_POSITION.z,
);

export default function CameraController({ gameOver, onResetReady, cameraValuesRef }: CameraControllerProps) {
  const controlsRef = useRef<any>(null);
  const { camera } = useThree();

  useMemo(() => {
    const resetCamera = () => {
      if (controlsRef.current) {
        camera.position.copy(CAMERA_POS);
        controlsRef.current.target.set(0, 0, 0);
        controlsRef.current.update();
      }
    };
    onResetReady(resetCamera);
  }, [camera, onResetReady]);

  // Gamepad: right stick → orbit, L1/R1 → zoom
  useFrame((_, delta) => {
    if (!controlsRef.current) return;
    const { rx, ry, zoom } = cameraValuesRef.current;
    const hasRotation = Math.abs(rx) > 0.02 || Math.abs(ry) > 0.02;
    const hasZoom = Math.abs(zoom) > 0.01;
    if (!hasRotation && !hasZoom) return;

    const target = controlsRef.current.target as THREE.Vector3;
    const spherical = new THREE.Spherical();
    spherical.setFromVector3(camera.position.clone().sub(target));

    if (hasRotation) {
      const rotSpeed = 2.5 * delta;
      spherical.theta -= rx * rotSpeed;
      spherical.phi = THREE.MathUtils.clamp(spherical.phi - ry * rotSpeed, 0.1, Math.PI - 0.1);
    }

    if (hasZoom) {
      const zoomSpeed = 15 * delta;
      spherical.radius = THREE.MathUtils.clamp(spherical.radius + zoom * zoomSpeed, 10, 35);
    }

    camera.position.copy(new THREE.Vector3().setFromSpherical(spherical).add(target));
    controlsRef.current.update();
  });

  return (
    <OrbitControls
      ref={controlsRef}
      enablePan={false}
      minDistance={10}
      maxDistance={35}
      enableDamping
      dampingFactor={0.08}
      autoRotate={gameOver}
      autoRotateSpeed={1.5}
      target={[0, 0, 0]}
    />
  );
}
