import { Vec3, Direction, DIRECTION_VECTORS } from '../types';
import { vecEquals } from './vector';

/**
 * Result of a collision detection check.
 */
export interface CollisionResult {
  collided: boolean;
  type: 'none' | 'wall' | 'self';
  message?: string;
}

/**
 * Check if a position is outside the valid game grid boundaries.
 * Valid range is [-half, half] for each axis where half = Math.floor(gridSize / 2).
 */
export function checkWallCollision(position: Vec3, gridSize: number): CollisionResult {
  const half = Math.floor(gridSize / 2);

  if (position.x < -half || position.x > half) {
    return { collided: true, type: 'wall', message: 'Hit x boundary' };
  }
  if (position.y < -half || position.y > half) {
    return { collided: true, type: 'wall', message: 'Hit y boundary' };
  }
  if (position.z < -half || position.z > half) {
    return { collided: true, type: 'wall', message: 'Hit z boundary' };
  }

  return { collided: false, type: 'none' };
}

/**
 * Check if the snake's head position collides with its own body.
 */
export function checkSelfCollision(
  headPosition: Vec3,
  snakeBody: Vec3[],
  excludeTailSegment: boolean = true,
): CollisionResult {
  const segmentsToCheck = excludeTailSegment ? snakeBody.slice(0, -1) : snakeBody;

  for (let i = 0; i < segmentsToCheck.length; i++) {
    if (vecEquals(headPosition, segmentsToCheck[i])) {
      return {
        collided: true,
        type: 'self',
        message: `Head hit body at segment ${i}`,
      };
    }
  }

  return { collided: false, type: 'none' };
}

/**
 * Predict the next head position based on current head and direction.
 */
export function predictNextHead(head: Vec3, direction: Direction): Vec3 {
  const dirVec = DIRECTION_VECTORS[direction];
  return {
    x: head.x + dirVec.x,
    y: head.y + dirVec.y,
    z: head.z + dirVec.z,
  };
}

/**
 * Perform a complete collision check on a predicted head position.
 */
export function checkCollisions(
  newHeadPosition: Vec3,
  snake: Vec3[],
  gridSize: number,
  excludeTail: boolean = true,
): CollisionResult {
  const wallCollision = checkWallCollision(newHeadPosition, gridSize);
  if (wallCollision.collided) {
    return wallCollision;
  }

  return checkSelfCollision(newHeadPosition, snake, excludeTail);
}
