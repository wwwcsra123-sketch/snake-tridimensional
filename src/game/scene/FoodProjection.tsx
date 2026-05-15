/**
 * Food projection - vertical column that glows based on proximity and axis alignment.
 * Provides visual feedback to help locate food in 3D space.
 * 
 * Uses a hybrid system:
 * - LAYER 1: Distance-based gradual brightness
 * - LAYER 2: Plane alignment jumps (when sharing an axis with food)
 * - PULSE: Intensity oscillation based on how many axes are aligned
 */
import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { GameState } from '../types';

/** Shared dim/bright colors for the projection column */
const COLOR_DIM = new THREE.Color(0.2, 0.2, 0.25);
const COLOR_BRIGHT = new THREE.Color(3.5, 3.5, 3.5);

export default function FoodProjection({ gameState }: { gameState: GameState }) {
  const food = gameState.food;
  const head = gameState.snake[0];
  const half = Math.floor(gameState.gridSize / 2);
  const wallOffset = half + 0.5;
  const cubeSize = wallOffset * 2;

  const clippingPlanes = useMemo(
    () => [
      new THREE.Plane(new THREE.Vector3(1, 0, 0), wallOffset),
      new THREE.Plane(new THREE.Vector3(-1, 0, 0), wallOffset),
      new THREE.Plane(new THREE.Vector3(0, 0, 1), wallOffset),
      new THREE.Plane(new THREE.Vector3(0, 0, -1), wallOffset),
    ],
    [wallOffset],
  );

  // Mesh refs
  const coreRef = useRef<THREE.Mesh>(null);
  const glowRef = useRef<THREE.Mesh>(null);
  const glow2Ref = useRef<THREE.Mesh>(null);
  const floorImpactRef = useRef<THREE.Mesh>(null);
  const floorImpactGlowRef = useRef<THREE.Mesh>(null);
  const ceilingImpactRef = useRef<THREE.Mesh>(null);
  const ceilingImpactGlowRef = useRef<THREE.Mesh>(null);
  const leftWallImpactRef = useRef<THREE.Mesh>(null);
  const rightWallImpactRef = useRef<THREE.Mesh>(null);
  const frontWallImpactRef = useRef<THREE.Mesh>(null);
  const backWallImpactRef = useRef<THREE.Mesh>(null);

  // Smoothed values for fluid transitions
  const smoothBaseMix = useRef(0);
  const smoothThickness = useRef(0.5);
  const smoothGlowScale = useRef(0.5);
  const smoothGlow2Scale = useRef(0);
  const smoothCoreOpacity = useRef(0.05);
  const smoothGlowOpacity = useRef(0.02);
  const smoothGlow2Opacity = useRef(0);
  const smoothImpactOpacity = useRef(0.02);
  const smoothImpactGlowOpacity = useRef(0);
  const smoothImpactScale = useRef(1);
  const smoothColor = useRef(new THREE.Color(0.2, 0.2, 0.25));

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;

    const dx = Math.abs(head.x - food.x);
    const dy = Math.abs(head.y - food.y);
    const dz = Math.abs(head.z - food.z);
    const dist = dx + dy + dz;
    const maxDist = gameState.gridSize * 2;

    // ── LAYER 1: distance base (gradual) ──
    const proximity = Math.max(0, 1 - dist / maxDist);
    const baseMix = Math.pow(proximity, 1.8) * 0.4;

    // ── LAYER 2: plane alignment jumps ──
    const xAligned = dx === 0;
    const yAligned = dy === 0;
    const zAligned = dz === 0;

    let planeBonus = 0;
    if (yAligned) planeBonus += 0.25;
    if (xAligned) planeBonus += 0.2;
    if (zAligned) planeBonus += 0.2;

    const targetMix = Math.min(1, baseMix + planeBonus);

    // ── PULSE ──
    const axesAligned = (xAligned ? 1 : 0) + (yAligned ? 1 : 0) + (zAligned ? 1 : 0);
    const pulse = axesAligned >= 3
      ? 0.75 + Math.sin(t * 10) * 0.25
      : axesAligned >= 2
        ? 0.82 + Math.sin(t * 8) * 0.18
        : axesAligned >= 1
          ? 0.88 + Math.sin(t * 5) * 0.12
          : 1;

    // ── SMOOTH LERP ──
    const baseLerpSpeed = 1 - Math.pow(0.0005, delta);
    smoothBaseMix.current += (baseMix - smoothBaseMix.current) * baseLerpSpeed;
    const m = Math.min(1, smoothBaseMix.current + planeBonus);

    // Side wall reflection intensity
    const sideReflect = (d: number) => {
      const s = THREE.MathUtils.clamp(1 - d / 1.25, 0, 1);
      return Math.pow(s, 1.6) * m * pulse;
    };
    const leftReflect = sideReflect(food.x + wallOffset);
    const rightReflect = sideReflect(wallOffset - food.x);
    const backReflect = sideReflect(food.z + wallOffset);
    const frontReflect = sideReflect(wallOffset - food.z);

    // Target visual values
    const targetThickness = 0.5 + m * 1.3;
    const breathe = 0.9 + Math.sin(t * 3) * 0.1;
    const targetGlowScale = (0.5 + m * 2.8) * breathe;
    const targetGlow2Scale = m * 5.5;
    const targetCoreOpacity = (0.05 + m * 0.55) * pulse;
    const targetGlowOpacity = (0.02 + m * 0.25) * pulse;
    const targetGlow2Opacity = Math.pow(m, 2) * 0.12 * pulse;
    const targetImpactOpacity = (0.015 + m * 0.16) * pulse;
    const targetImpactGlowOpacity = Math.pow(m, 1.4) * 0.12 * pulse;
    const targetImpactScale = 0.9 + m * 1.3 + Math.sin(t * 4) * 0.04;
    const targetColor = COLOR_DIM.clone().lerp(COLOR_BRIGHT, m);

    // Visual response: rise fast, fall a bit slower
    const riseSpeed = 1 - Math.pow(0.00005, delta);
    const fallSpeed = 1 - Math.pow(0.002, delta);
    const pickSpeed = (target: number, current: number) => target > current ? riseSpeed : fallSpeed;

    smoothThickness.current += (targetThickness - smoothThickness.current) * pickSpeed(targetThickness, smoothThickness.current);
    smoothGlowScale.current += (targetGlowScale - smoothGlowScale.current) * pickSpeed(targetGlowScale, smoothGlowScale.current);
    smoothGlow2Scale.current += (targetGlow2Scale - smoothGlow2Scale.current) * pickSpeed(targetGlow2Scale, smoothGlow2Scale.current);
    smoothCoreOpacity.current += (targetCoreOpacity - smoothCoreOpacity.current) * pickSpeed(targetCoreOpacity, smoothCoreOpacity.current);
    smoothGlowOpacity.current += (targetGlowOpacity - smoothGlowOpacity.current) * pickSpeed(targetGlowOpacity, smoothGlowOpacity.current);
    smoothGlow2Opacity.current += (targetGlow2Opacity - smoothGlow2Opacity.current) * pickSpeed(targetGlow2Opacity, smoothGlow2Opacity.current);
    smoothImpactOpacity.current += (targetImpactOpacity - smoothImpactOpacity.current) * pickSpeed(targetImpactOpacity, smoothImpactOpacity.current);
    smoothImpactGlowOpacity.current += (targetImpactGlowOpacity - smoothImpactGlowOpacity.current) * pickSpeed(targetImpactGlowOpacity, smoothImpactGlowOpacity.current);
    smoothImpactScale.current += (targetImpactScale - smoothImpactScale.current) * pickSpeed(targetImpactScale, smoothImpactScale.current);
    smoothColor.current.lerp(targetColor, targetMix > smoothBaseMix.current ? riseSpeed : fallSpeed);

    // ── Apply to meshes ──
    const applyMesh = (ref: React.RefObject<THREE.Mesh | null>, pos: [number, number, number], opacity: number, scale?: number | [number, number, number]) => {
      if (!ref.current) return;
      ref.current.position.set(...pos);
      const mat = ref.current.material as THREE.MeshBasicMaterial;
      mat.color.copy(smoothColor.current);
      mat.opacity = opacity;
      if (typeof scale === 'number') ref.current.scale.setScalar(scale);
      else if (scale) ref.current.scale.set(...scale);
    };

    applyMesh(coreRef, [food.x, 0, food.z], smoothCoreOpacity.current, [smoothThickness.current, 1, smoothThickness.current]);
    applyMesh(glowRef, [food.x, 0, food.z], smoothGlowOpacity.current, [smoothGlowScale.current, 1, smoothGlowScale.current]);
    applyMesh(glow2Ref, [food.x, 0, food.z], smoothGlow2Opacity.current, [smoothGlow2Scale.current, 1, smoothGlow2Scale.current]);

    applyMesh(floorImpactRef, [food.x, -half - 0.49, food.z], smoothImpactOpacity.current, smoothImpactScale.current);
    applyMesh(floorImpactGlowRef, [food.x, -half - 0.485, food.z], smoothImpactGlowOpacity.current, smoothImpactScale.current * 1.35);
    applyMesh(ceilingImpactRef, [food.x, half + 0.49, food.z], smoothImpactOpacity.current * 0.9, smoothImpactScale.current * 0.92);
    applyMesh(ceilingImpactGlowRef, [food.x, half + 0.485, food.z], smoothImpactGlowOpacity.current * 0.9, smoothImpactScale.current * 1.2);

    applyMesh(leftWallImpactRef, [-wallOffset + 0.01, food.y, food.z], leftReflect * 0.22, 0.8 + leftReflect * 1.4);
    applyMesh(rightWallImpactRef, [wallOffset - 0.01, food.y, food.z], rightReflect * 0.22, 0.8 + rightReflect * 1.4);
    applyMesh(backWallImpactRef, [food.x, food.y, -wallOffset + 0.01], backReflect * 0.22, 0.8 + backReflect * 1.4);
    applyMesh(frontWallImpactRef, [food.x, food.y, wallOffset - 0.01], frontReflect * 0.22, 0.8 + frontReflect * 1.4);
  });

  /** Shared material props for additive blending meshes */
  const additiveMat = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: '#333340' } as const;

  return (
    <>
      <mesh ref={coreRef}>
        <cylinderGeometry args={[0.05, 0.05, cubeSize, 8]} />
        <meshBasicMaterial {...additiveMat} opacity={0.05} clippingPlanes={clippingPlanes} />
      </mesh>
      <mesh ref={glowRef}>
        <cylinderGeometry args={[0.22, 0.22, cubeSize, 10]} />
        <meshBasicMaterial {...additiveMat} opacity={0.02} side={THREE.DoubleSide} clippingPlanes={clippingPlanes} />
      </mesh>
      <mesh ref={glow2Ref}>
        <cylinderGeometry args={[0.5, 0.5, cubeSize, 10]} />
        <meshBasicMaterial {...additiveMat} opacity={0} side={THREE.DoubleSide} clippingPlanes={clippingPlanes} />
      </mesh>

      {/* Floor contact splash */}
      <mesh ref={floorImpactRef} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.18, 0.55, 24]} />
        <meshBasicMaterial {...additiveMat} opacity={0.02} side={THREE.DoubleSide} clippingPlanes={clippingPlanes} />
      </mesh>
      <mesh ref={floorImpactGlowRef} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.08, 0.9, 32]} />
        <meshBasicMaterial {...additiveMat} opacity={0} side={THREE.DoubleSide} clippingPlanes={clippingPlanes} />
      </mesh>

      {/* Ceiling contact splash */}
      <mesh ref={ceilingImpactRef} rotation={[Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.18, 0.48, 24]} />
        <meshBasicMaterial {...additiveMat} opacity={0.02} side={THREE.DoubleSide} clippingPlanes={clippingPlanes} />
      </mesh>
      <mesh ref={ceilingImpactGlowRef} rotation={[Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.08, 0.8, 32]} />
        <meshBasicMaterial {...additiveMat} opacity={0} side={THREE.DoubleSide} clippingPlanes={clippingPlanes} />
      </mesh>

      {/* Side wall reflections */}
      <mesh ref={leftWallImpactRef} rotation={[0, Math.PI / 2, 0]}>
        <ringGeometry args={[0.12, 0.7, 28]} />
        <meshBasicMaterial {...additiveMat} opacity={0} side={THREE.DoubleSide} />
      </mesh>
      <mesh ref={rightWallImpactRef} rotation={[0, -Math.PI / 2, 0]}>
        <ringGeometry args={[0.12, 0.7, 28]} />
        <meshBasicMaterial {...additiveMat} opacity={0} side={THREE.DoubleSide} />
      </mesh>
      <mesh ref={backWallImpactRef} rotation={[0, Math.PI, 0]}>
        <ringGeometry args={[0.12, 0.7, 28]} />
        <meshBasicMaterial {...additiveMat} opacity={0} side={THREE.DoubleSide} />
      </mesh>
      <mesh ref={frontWallImpactRef} rotation={[0, 0, 0]}>
        <ringGeometry args={[0.12, 0.7, 28]} />
        <meshBasicMaterial {...additiveMat} opacity={0} side={THREE.DoubleSide} />
      </mesh>
    </>
  );
}
