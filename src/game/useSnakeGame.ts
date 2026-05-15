/**
 * Main hook for the 3D Snake game.
 *
 * Combines state, tick logic, and keyboard controls into a single, self-contained hook.
 *
 * Input timing system (per tick):
 *   0% – 94%  → Input window: first input commits direction for the CURRENT move.
 *               Any further inputs during this phase are stored as a pre-buffer
 *               for the NEXT tick (instead of being discarded).
 *   94% – 100% → Pre-buffer only: all inputs go to the next-tick buffer.
 *
 * On each tick, the pre-buffered direction (if any) is promoted to committed,
 * so chained rapid turns (e.g. circular movement) feel fluid.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { Vec3, Direction, GameState, DIRECTION_VECTORS, OPPOSITE_DIRECTIONS } from './types';
import { GRID_SIZE, INITIAL_SPEED, INPUT_WINDOW_RATIO, MIN_SPEED, SPEED_INCREMENT } from './config';
import { randomGridPosition, vecEquals } from './utils/vector';
import { checkWallCollision, checkSelfCollision } from './utils/collision';

interface ControlCallbacks {
  changeDirection: (dir: Direction) => void;
  togglePause: () => void;
  resetGame: () => void;
}

function createInitialState(): GameState {
  const snake: Vec3[] = [
    { x: 0, y: 0, z: 0 },
    { x: -1, y: 0, z: 0 },
    { x: -2, y: 0, z: 0 },
  ];
  return {
    snake,
    direction: 'RIGHT',
    food: randomGridPosition(GRID_SIZE, snake),
    score: 0,
    gameOver: false,
    isPaused: false,
    speed: INITIAL_SPEED,
    gridSize: GRID_SIZE,
  };
}

export function useSnakeGame() {
  const [gameState, setGameState] = useState<GameState>(createInitialState);

  const resetGame = useCallback(() => {
    setGameState(createInitialState());
  }, []);

  const directionRef = useRef<Direction>(gameState.direction);
  const committedDirectionRef = useRef<Direction | null>(null);
  const bufferedDirectionRef = useRef<Direction | null>(null); // Pre-buffer for next tick
  const tickStartRef = useRef(performance.now());
  const tickDurationRef = useRef(gameState.speed);
  const pausedRef = useRef(gameState.isPaused);
  const gameOverRef = useRef(gameState.gameOver);

  const changeDirection = useCallback((newDir: Direction) => {
    if (pausedRef.current || gameOverRef.current) return;

    const elapsed = performance.now() - tickStartRef.current;
    const tickDuration = tickDurationRef.current;
    const inputWindow = tickDuration * INPUT_WINDOW_RATIO;

    // The direction the snake WILL move this tick (committed or current)
    const currentDir = directionRef.current;
    const effectiveDir = committedDirectionRef.current ?? currentDir;

    // Phase 1: Input window (0% – 94%) → commit direction for current move
    if (elapsed <= inputWindow) {
      if (!committedDirectionRef.current) {
        // No direction committed yet → commit for current tick
        if (newDir === currentDir || newDir === OPPOSITE_DIRECTIONS[currentDir]) return;
        committedDirectionRef.current = newDir;
        setGameState(prev => ({ ...prev, direction: newDir }));
      } else {
        // Already committed → store as pre-buffer for next tick instead of discarding
        if (newDir !== effectiveDir && newDir !== OPPOSITE_DIRECTIONS[effectiveDir]) {
          bufferedDirectionRef.current = newDir;
        }
      }
      return;
    }

    // Phase 2: After input window (94% – 100%) → pre-buffer for next tick
    // Inputs are never lost, they queue for the next move
    if (newDir !== effectiveDir && newDir !== OPPOSITE_DIRECTIONS[effectiveDir]) {
      bufferedDirectionRef.current = newDir;
    }
  }, []);

  const togglePause = useCallback(() => {
    setGameState(prev => ({ ...prev, isPaused: !prev.isPaused }));
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (gameState.gameOver) return;
      const key = e.key.toLowerCase();
      switch (key) {
        case 'w':
        case 'arrowup':
          e.preventDefault();
          changeDirection('UP');
          break;
        case 's':
        case 'arrowdown':
          e.preventDefault();
          changeDirection('DOWN');
          break;
        case 'a':
        case 'arrowleft':
          e.preventDefault();
          changeDirection('LEFT');
          break;
        case 'd':
        case 'arrowright':
          e.preventDefault();
          changeDirection('RIGHT');
          break;
        case ' ':
          e.preventDefault();
          changeDirection('BACKWARD');
          break;
        case 'shift':
          e.preventDefault();
          changeDirection('FORWARD');
          break;
        case 'p':
          e.preventDefault();
          togglePause();
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [changeDirection, gameState.gameOver, togglePause]);

  const tick = useCallback(() => {
    setGameState(prev => {
      if (prev.gameOver || prev.isPaused) return prev;

      let currentDir = directionRef.current;
      const nextDir = committedDirectionRef.current;
      if (nextDir && nextDir !== OPPOSITE_DIRECTIONS[currentDir] && nextDir !== currentDir) {
        currentDir = nextDir;
      }

      directionRef.current = currentDir;

      // Transfer pre-buffered direction to committed for the new tick
      committedDirectionRef.current = bufferedDirectionRef.current;
      bufferedDirectionRef.current = null;

      tickStartRef.current = performance.now();

      const head = prev.snake[0];
      const dirVec = DIRECTION_VECTORS[currentDir];
      const newHead: Vec3 = {
        x: head.x + dirVec.x,
        y: head.y + dirVec.y,
        z: head.z + dirVec.z,
      };

      if (checkWallCollision(newHead, prev.gridSize).collided) {
        return { ...prev, gameOver: true, direction: currentDir };
      }

      const ateFood = vecEquals(newHead, prev.food);
      if (checkSelfCollision(newHead, prev.snake, !ateFood).collided) {
        return { ...prev, gameOver: true, direction: currentDir };
      }

      const newSnake = [newHead, ...prev.snake];
      if (!ateFood) newSnake.pop();

      // If there's a buffered direction, update the displayed direction immediately
      const displayDir = committedDirectionRef.current ?? currentDir;

      return {
        ...prev,
        snake: newSnake,
        direction: displayDir,
        food: ateFood ? randomGridPosition(prev.gridSize, newSnake) : prev.food,
        score: ateFood ? prev.score + 10 : prev.score,
        speed: ateFood ? Math.max(MIN_SPEED, prev.speed - SPEED_INCREMENT) : prev.speed,
      };
    });
  }, []);

  useEffect(() => {
    directionRef.current = gameState.direction;
    pausedRef.current = gameState.isPaused;
    gameOverRef.current = gameState.gameOver;
    tickDurationRef.current = gameState.speed;
  }, [gameState.direction, gameState.isPaused, gameState.gameOver, gameState.speed]);

  const gameLoopRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (gameState.gameOver || gameState.isPaused) {
      if (gameLoopRef.current) {
        clearInterval(gameLoopRef.current);
        gameLoopRef.current = null;
      }
      return;
    }

    gameLoopRef.current = setInterval(tick, gameState.speed);
    return () => {
      if (gameLoopRef.current) {
        clearInterval(gameLoopRef.current);
        gameLoopRef.current = null;
      }
    };
  }, [tick, gameState.speed, gameState.gameOver, gameState.isPaused]);

  return {
    gameState,
    changeDirection,
    resetGame,
    togglePause,
  };
}
