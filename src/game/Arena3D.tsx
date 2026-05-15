/**
 * 3D Arena component - the cube where the snake lives.
 * Features proximity-based wall glow, grid lines, edges, corners, axis labels/lines.
 */
import * as THREE from 'three';
import React, { useMemo, useRef } from 'react';
import { Text } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { Vec3 } from './types';

interface Arena3DProps {
  gridSize: number;
  headPosition: Vec3;
}

// ── Pre-allocated colors to avoid GC pressure in useFrame ──
const COLOR_DANGER = new THREE.Color(0xff1010);
const COLOR_WARNING = new THREE.Color(0xff5533);
const COLOR_RED_PULSE = new THREE.Color(0xff0000);
const COLOR_CAUTION = new THREE.Color(0xffc133);
const COLOR_SAFE = new THREE.Color(0x4488ff);
const _targetColor = new THREE.Color();

// ── Wall face definitions (data-driven instead of 6 copy-pasted blocks) ──
interface WallDef {
  positionFn: (offset: number) => [number, number, number];
  rotation: [number, number, number];
  axis: 'x' | 'y' | 'z';
  side: 1 | -1;
}

const WALL_DEFS: WallDef[] = [
  { positionFn: (o) => [0, -o, 0],  rotation: [-Math.PI / 2, 0, 0],     axis: 'y', side: -1 },
  { positionFn: (o) => [0, o, 0],   rotation: [Math.PI / 2, 0, 0],      axis: 'y', side: 1 },
  { positionFn: (o) => [0, 0, o],   rotation: [0, 0, 0],                 axis: 'z', side: 1 },
  { positionFn: (o) => [0, 0, -o],  rotation: [0, Math.PI, 0],           axis: 'z', side: -1 },
  { positionFn: (o) => [-o, 0, 0],  rotation: [0, Math.PI / 2, 0],      axis: 'x', side: -1 },
  { positionFn: (o) => [o, 0, 0],   rotation: [0, -Math.PI / 2, 0],     axis: 'x', side: 1 },
];

// ── Corner coordinates (reused by edges and corner spheres) ──
const CORNER_SIGNS = [
  [-1, -1, -1], [-1, -1, 1], [-1, 1, -1], [-1, 1, 1],
  [1, -1, -1], [1, -1, 1], [1, 1, -1], [1, 1, 1],
];

const EDGE_PAIRS = [
  [0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3],
  [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7],
];

const _upVec = new THREE.Vector3(0, 1, 0);

/**
 * Wall face component with proximity-based glow effect.
 * Glows yellow→orange→red as snake approaches.
 */
function WallFace({ position, rotation, size, headPosition, axis, side, half }: {
  position: [number, number, number];
  rotation: [number, number, number];
  size: number;
  headPosition: Vec3;
  axis: 'x' | 'y' | 'z';
  side: 1 | -1;
  half: number;
}) {
  const meshRef = useRef<THREE.Mesh>(null);
  const glowRef = useRef<THREE.Mesh>(null);
  const smoothOpacity = useRef(0.05);
  const smoothColor = useRef(new THREE.Color(0x4488ff));

  useFrame((state, delta) => {
    if (!meshRef.current || !glowRef.current) return;

    const wallPos = half * side;
    const distance = Math.abs(
      axis === 'x' ? headPosition.x - wallPos :
      axis === 'y' ? headPosition.y - wallPos :
      headPosition.z - wallPos
    );

    const proximity = Math.max(0, 1 - distance / 4);
    const glowIntensity = proximity * proximity;
    const t = state.clock.elapsedTime;

    // Pulse intensity based on danger zone
    const pulse = distance <= 1
      ? 0.45 + Math.abs(Math.sin(t * 14)) * 0.75
      : distance <= 2
        ? 0.68 + Math.abs(Math.sin(t * 10)) * 0.45
        : distance <= 3
          ? 0.88 + Math.abs(Math.sin(t * 6)) * 0.18
          : 1;

    const targetOpacity = (0.05 + glowIntensity * 0.38) * pulse;

    // Determine color by distance — reuse pre-allocated colors
    if (distance <= 1) {
      _targetColor.copy(COLOR_DANGER);
    } else if (distance <= 2) {
      _targetColor.copy(COLOR_WARNING);
      const redPulse = 0.18 + (Math.sin(t * 6) * 0.5 + 0.5) * 0.22;
      _targetColor.lerp(COLOR_RED_PULSE, redPulse);
    } else if (distance <= 3) {
      _targetColor.copy(COLOR_CAUTION);
    } else {
      _targetColor.copy(COLOR_SAFE);
    }

    const lerpSpeed = 1 - Math.pow(0.001, delta);
    smoothOpacity.current += (targetOpacity - smoothOpacity.current) * lerpSpeed;
    smoothColor.current.lerp(_targetColor, lerpSpeed);

    const glowMat = glowRef.current.material as THREE.MeshBasicMaterial;
    glowMat.opacity = smoothOpacity.current;
    glowMat.color.copy(smoothColor.current);
  });

  return (
    <group position={position} rotation={rotation}>
      <mesh ref={meshRef}>
        <planeGeometry args={[size, size]} />
        <meshStandardMaterial color="#0a1428" transparent opacity={0.08} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <mesh ref={glowRef} position={[0, 0, 0.01 * side]}>
        <planeGeometry args={[size, size]} />
        <meshBasicMaterial color="#4488ff" transparent opacity={0.05} side={THREE.DoubleSide} depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>
    </group>
  );
}

export default function Arena3D({ gridSize, headPosition }: Arena3DProps) {
  const half = Math.floor(gridSize / 2);
  const offset = half + 0.5;
  const size = offset * 2;

  // ── Grid markings on 3 faces (bottom, back, left) ──
  const gridMarkings = useMemo(() => {
    const markings: React.JSX.Element[] = [];
    const s = size;

    // Helper to reduce repetitive grid line code
    const addLine = (key: string, pos: [number, number, number], rot: [number, number, number], dims: [number, number], opacity: number) => {
      markings.push(
        <mesh key={key} position={pos} rotation={rot}>
          <planeGeometry args={dims} />
          <meshBasicMaterial color="#2244aa" transparent opacity={opacity} />
        </mesh>
      );
    };

    for (let i = -half; i <= half; i++) {
      // Bottom face
      addLine(`bg-x-${i}`, [0, -offset + 0.001, i], [-Math.PI / 2, 0, 0], [s, 0.02], 0.25);
      addLine(`bg-z-${i}`, [i, -offset + 0.001, 0], [-Math.PI / 2, 0, Math.PI / 2], [s, 0.02], 0.25);
      // Back face (z = -offset)
      addLine(`bk-x-${i}`, [i, 0, -offset + 0.001], [0, 0, 0], [0.02, s], 0.15);
      addLine(`bk-y-${i}`, [0, i, -offset + 0.001], [0, 0, 0], [s, 0.02], 0.15);
      // Left face (x = -offset)
      addLine(`lf-z-${i}`, [-offset + 0.001, i, 0], [0, Math.PI / 2, 0], [s, 0.02], 0.15);
      addLine(`lf-y-${i}`, [-offset + 0.001, 0, i], [0, Math.PI / 2, 0], [0.02, s], 0.15);
    }

    return markings;
  }, [half, offset, size]);

  // ── 12 edges + 8 corner spheres (computed from shared corner data) ──
  const corners = useMemo(
    () => CORNER_SIGNS.map(c => new THREE.Vector3(c[0] * offset, c[1] * offset, c[2] * offset)),
    [offset],
  );

  const edges = useMemo(() => {
    return EDGE_PAIRS.map(([a, b], i) => {
      const mid = new THREE.Vector3().addVectors(corners[a], corners[b]).multiplyScalar(0.5);
      const length = corners[a].distanceTo(corners[b]);
      const direction = new THREE.Vector3().subVectors(corners[b], corners[a]).normalize();
      const quaternion = new THREE.Quaternion().setFromUnitVectors(_upVec, direction);

      return (
        <mesh key={`edge-${i}`} position={mid} quaternion={quaternion}>
          <cylinderGeometry args={[0.04, 0.04, length, 6]} />
          <meshStandardMaterial color="#3355cc" emissive="#3355cc" emissiveIntensity={0.6} transparent opacity={0.7} />
        </mesh>
      );
    });
  }, [corners]);

  const cornerSpheres = useMemo(() => {
    return corners.map((c, i) => (
      <mesh key={`corner-${i}`} position={c}>
        <sphereGeometry args={[0.1, 12, 12]} />
        <meshStandardMaterial color="#5577ff" emissive="#5577ff" emissiveIntensity={1.2} />
      </mesh>
    ));
  }, [corners]);

  // ── Axis labels ──
  const axisLabels = useMemo(() => {
    const lo = offset + 0.8;
    const labels: { pos: [number, number, number]; color: string; text: string }[] = [
      { pos: [lo, -offset, -offset],  color: '#ff4466', text: 'X+' },
      { pos: [-lo, -offset, -offset], color: '#ff4466', text: 'X-' },
      { pos: [-offset, lo, -offset],  color: '#44ff66', text: 'Y+' },
      { pos: [-offset, -lo, -offset], color: '#44ff66', text: 'Y-' },
      { pos: [-offset, -offset, lo],  color: '#4488ff', text: 'Z+' },
      { pos: [-offset, -offset, -lo], color: '#4488ff', text: 'Z-' },
    ];
    return (
      <>
        {labels.map(({ pos, color, text }) => (
          <group key={text} position={pos}>
            <Text fontSize={0.6} color={color} anchorX="center" anchorY="middle" font={undefined}>{text}</Text>
          </group>
        ))}
      </>
    );
  }, [offset]);

  // ── Axis lines ──
  const axisLines = useMemo(() => {
    const e = offset - 0.01; // slight inset
    const axes: { pos: [number, number, number]; dims: [number, number, number]; color: string }[] = [
      { pos: [0, -e, -e],  dims: [offset * 2, 0.04, 0.04], color: '#ff4466' },
      { pos: [-e, 0, -e],  dims: [0.04, offset * 2, 0.04], color: '#44ff66' },
      { pos: [-e, -e, 0],  dims: [0.04, 0.04, offset * 2], color: '#4488ff' },
    ];
    return (
      <>
        {axes.map(({ pos, dims, color }, i) => (
          <mesh key={`axis-${i}`} position={pos}>
            <boxGeometry args={dims} />
            <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.8} transparent opacity={0.5} />
          </mesh>
        ))}
      </>
    );
  }, [offset]);

  // ── 6 walls generated from data instead of copy-paste ──
  const walls = useMemo(() => {
    return WALL_DEFS.map((def, i) => (
      <WallFace
        key={`wall-${i}`}
        position={def.positionFn(offset)}
        rotation={def.rotation}
        size={size}
        headPosition={headPosition}
        axis={def.axis}
        side={def.side}
        half={half}
      />
    ));
  }, [offset, size, headPosition, half]);

  return (
    <group>
      {walls}
      {gridMarkings}
      {edges}
      {cornerSpheres}
      {axisLines}
      {axisLabels}
    </group>
  );
}
