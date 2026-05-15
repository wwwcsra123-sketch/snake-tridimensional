import { Vec3 } from '../types';

/**
 * Check if two 3D vectors are equal by comparing their x, y, z components.
 */
export function vecEquals(a: Vec3, b: Vec3): boolean {
  return a.x === b.x && a.y === b.y && a.z === b.z;
}

/**
 * Add two 3D vectors and return the result.
 */
export function vecAdd(a: Vec3, b: Vec3): Vec3 {
  return {
    x: a.x + b.x,
    y: a.y + b.y,
    z: a.z + b.z,
  };
}

/**
 * Subtract vector b from vector a.
 */
export function vecSubtract(a: Vec3, b: Vec3): Vec3 {
  return {
    x: a.x - b.x,
    y: a.y - b.y,
    z: a.z - b.z,
  };
}

/**
 * Calculate Euclidean distance between two 3D points.
 */
export function vecDistance(a: Vec3, b: Vec3): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dz = b.z - a.z;
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

/**
 * Calculate squared distance between two 3D points (faster, no sqrt).
 */
export function vecDistanceSquared(a: Vec3, b: Vec3): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dz = b.z - a.z;
  return dx * dx + dy * dy + dz * dz;
}

/**
 * Scale a vector by a scalar multiplier.
 */
export function vecScale(v: Vec3, scalar: number): Vec3 {
  return {
    x: v.x * scalar,
    y: v.y * scalar,
    z: v.z * scalar,
  };
}

/**
 * Get the length (magnitude) of a vector.
 */
export function vecLength(v: Vec3): number {
  return Math.sqrt(v.x * v.x + v.y * v.y + v.z * v.z);
}

/**
 * Normalize a vector to unit length (magnitude = 1).
 */
export function vecNormalize(v: Vec3): Vec3 {
  const len = vecLength(v);
  if (len === 0) return { x: 0, y: 0, z: 0 };
  return vecScale(v, 1 / len);
}

/**
 * Calculate dot product of two vectors.
 */
export function vecDot(a: Vec3, b: Vec3): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}

/**
 * Generate a random grid position that doesn't collide with any excluded positions.
 * Used for placing food on the grid.
 */
export function randomGridPosition(gridSize: number, exclude: Vec3[]): Vec3 {
  const half = Math.floor(gridSize / 2);
  let pos: Vec3;
  do {
    pos = {
      x: Math.floor(Math.random() * gridSize) - half,
      y: Math.floor(Math.random() * gridSize) - half,
      z: Math.floor(Math.random() * gridSize) - half,
    };
  } while (exclude.some(e => vecEquals(e, pos)));
  return pos;
}
