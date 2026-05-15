import { useState, useCallback, useEffect, useRef } from 'react';
import GameScene from './game/GameScene';
import Controls from './game/Controls';
import HUD from './game/HUD';
import Overlay from './game/Overlay';
import GamepadPanel from './game/GamepadPanel';
import SnakeTitle from './components/SnakeTitle';
import { useSnakeGame } from './game/useSnakeGame';
import { useGamepad, GamepadInputMode } from './game/useGamepad';
import { Direction, GamepadProps } from './game/types';
import GameButton from './game/GameButton';

/**
 * Navigation layouts (2D grids):
 *
 * StartScreen (depth 0):        vertical list
 *   row 0: [JUGAR]
 *   row 1: [Mando Panel]
 *
 * Mando sub-menu (depth 1):     2D grid
 *   row 0: [D-Pad(0)]  [Stick(1)]
 *   row 1: [Desconectar(2)]
 *
 * Overlay (pause/gameover):      horizontal row
 *   row 0: [Primary(0)]  [Secondary(1)]
 */

// ── Start Screen ──
function StartScreen({ onStart, gp, highlightIndex, navDepth, showHighlight, subHighlightIndex }: {
  onStart: () => void;
  gp: GamepadProps;
  highlightIndex: number;
  navDepth: number;
  showHighlight: boolean;
  subHighlightIndex: number;
}) {
  const isGp = gp.lastDevice === 'gamepad' && gp.gpState.connected;
  const stickMode = gp.inputMode === 'stick';
  const mk = isGp ? (stickMode ? 'Stick' : 'D-Pad') : '';

  const playRef = useRef<HTMLDivElement>(null);
  const mandoRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!showHighlight) return;
    const target = navDepth === 0
      ? (highlightIndex === 0 ? playRef.current : mandoRef.current)
      : mandoRef.current;
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [highlightIndex, navDepth, showHighlight]);

  // Right stick → scroll page (only on start screen with gamepad)
  useEffect(() => {
    if (!isGp) return;
    let rafId = 0;
    const scrollLoop = () => {
      rafId = requestAnimationFrame(scrollLoop);
      const container = scrollContainerRef.current;
      if (!container) return;
      const { ry } = gp.cameraValuesRef.current;
      if (Math.abs(ry) > 0.1) {
        container.scrollTop += ry * 8;
      }
    };
    rafId = requestAnimationFrame(scrollLoop);
    return () => cancelAnimationFrame(rafId);
  }, [isGp, gp.cameraValuesRef]);

  // Inline action hints that follow the highlighted element
  const actionHints = showHighlight ? (
    <div className="flex items-center justify-center gap-4 mt-2 text-[12px] animate-[fadeIn_200ms_ease-out]">
      <span className="flex items-center gap-1.5 text-white/55">
        <kbd className="bg-white/10 text-white/85 px-1.5 py-0.5 rounded text-[11px] font-mono font-bold">↑↓←→</kbd>
        <span>Navegar</span>
      </span>
      <span className="flex items-center gap-1.5 text-white/55">
        <kbd className="bg-white/10 text-white/85 px-1.5 py-0.5 rounded text-[11px] font-mono font-bold">✕</kbd>
        <span>Confirmar</span>
      </span>
      {navDepth === 1 && (
        <span className="flex items-center gap-1.5 text-white/55">
          <kbd className="bg-white/10 text-white/85 px-1.5 py-0.5 rounded text-[11px] font-mono font-bold">△</kbd>
          <span>Volver</span>
        </span>
      )}
    </div>
  ) : null;

  return (
    <div ref={scrollContainerRef} className="h-screen overflow-y-auto bg-[#070714] text-white">
      <div className="min-h-full flex flex-col items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-xl mx-auto flex flex-col items-center text-center">
          <SnakeTitle />

          <div ref={playRef} className="mb-8">
          <GameButton onClick={onStart} variant="primary" size="lg" highlighted={showHighlight && navDepth === 0 && highlightIndex === 0}>
            🎮  JUGAR
          </GameButton>
          {showHighlight && navDepth === 0 && highlightIndex === 0 && actionHints}
        </div>

        <div className="w-full bg-black/30 backdrop-blur-sm border border-white/6 rounded-2xl p-4 sm:p-6 mb-6">
          <div className="text-[11px] text-white/45 uppercase tracking-[0.2em] mb-4 font-bold">Controles</div>

          {/* Movimiento */}
          <div className="grid grid-cols-3 gap-4 sm:gap-5 text-[12px] sm:text-[13px]">
            <div className="flex flex-col items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-cyan-400" />
              <span className="text-cyan-400 font-bold text-[11px] tracking-[0.15em]">EJE X</span>
              <kbd className="bg-white/10 px-2 py-1 rounded text-cyan-300 font-mono text-[11px] sm:text-[12px]">{isGp ? `${mk} ←→` : 'A · D'}</kbd>
            </div>
            <div className="flex flex-col items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-green-400" />
              <span className="text-green-400 font-bold text-[11px] tracking-[0.15em]">EJE Y</span>
              <kbd className="bg-white/10 px-2 py-1 rounded text-green-300 font-mono text-[11px] sm:text-[12px]">{isGp ? `${mk} ↑↓` : 'W · S'}</kbd>
            </div>
            <div className="flex flex-col items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-purple-400" />
              <span className="text-purple-400 font-bold text-[11px] tracking-[0.15em]">EJE Z</span>
              <kbd className="bg-white/10 px-2 py-1 rounded text-purple-300 font-mono text-[11px] sm:text-[12px]">{isGp ? 'L2 · R2' : 'Shift · Space'}</kbd>
            </div>
          </div>

          {/* Otros controles — formato compacto */}
          <div className="flex flex-wrap justify-center gap-x-5 gap-y-2 mt-4 pt-4 border-t border-white/5 text-[11px] sm:text-[12px]">
            <span className="text-amber-300/75"><kbd className="bg-white/8 px-1.5 py-0.5 rounded font-mono text-[11px]">{isGp ? 'Stick Der.' : '🖱'}</kbd> Cámara</span>
            <span className="text-amber-300/75"><kbd className="bg-white/8 px-1.5 py-0.5 rounded font-mono text-[11px]">{isGp ? 'L1·R1' : '⇅ Rueda'}</kbd> Zoom</span>
            <span className="text-rose-300/75"><kbd className="bg-white/8 px-1.5 py-0.5 rounded font-mono text-[11px]">{isGp ? 'Options' : 'P'}</kbd> Pausa</span>
          </div>
        </div>

        <div
          ref={mandoRef}
          className={`w-full max-w-md transition-all duration-200 rounded-xl ${
            showHighlight && navDepth === 0 && highlightIndex === 1
              ? 'ring-2 ring-cyan-400/80 shadow-[0_0_16px_rgba(0,220,255,0.25)] pb-2 sm:pb-2.5'
              : ''
          }`}
        >
          <GamepadPanel
            state={gp.gpState}
            inputMode={gp.inputMode}
            onConnect={gp.startWaiting}
            onDisconnect={gp.disconnect}
            onInputModeChange={gp.setInputMode}
            subHighlightIndex={showHighlight && navDepth === 1 ? subHighlightIndex : -1}
          />
          {showHighlight && ((navDepth === 0 && highlightIndex === 1) || navDepth === 1) && actionHints}
        </div>
        </div>
      </div>
    </div>
  );
}

// ── Navigation logic for mando sub-menu (2D grid) ──
// Layout:  row0: [D-Pad(0)] [Stick(1)]
//          row1: [Desconectar(2)]
function navigateMandoSub(current: number, dir: 'up' | 'down' | 'left' | 'right'): number | 'exit' {
  switch (current) {
    case 0: // D-Pad
      if (dir === 'right') return 1;
      if (dir === 'down') return 2;
      if (dir === 'up') return 'exit';
      return current;
    case 1: // Stick Izq.
      if (dir === 'left') return 0;
      if (dir === 'down') return 2;
      if (dir === 'up') return 'exit';
      return current;
    case 2: // Desconectar
      if (dir === 'up') return 0;
      return current;
    default:
      return current;
  }
}

// ── Navigation logic for overlay (horizontal row) ──
// Layout: [Primary(0)] [Secondary(1)]
function navigateOverlay(current: number, dir: 'up' | 'down' | 'left' | 'right'): number {
  if (dir === 'left') return 0;
  if (dir === 'right') return 1;
  // up/down also wrap between the two
  if (dir === 'up') return current <= 0 ? 1 : current - 1;
  if (dir === 'down') return current >= 1 ? 0 : current + 1;
  return current;
}

// ── APP — gamepad + navigation lives here, shared across screens ──
export default function App() {
  const [started, setStarted] = useState(false);
  const [inputMode, setInputMode] = useState<GamepadInputMode>('dpad');

  // Navigation state
  const [highlightIndex, setHighlightIndex] = useState(0);
  const [navDepth, setNavDepth] = useState(0);
  const [subHighlightIndex, setSubHighlightIndex] = useState(0);

  // Refs for latest values inside callbacks
  const highlightIndexRef = useRef(0);
  const navDepthRef = useRef(0);
  const subHighlightIndexRef = useRef(0);
  const screenRef = useRef<'menu' | 'game' | 'pause' | 'gameover'>('menu');

  useEffect(() => { highlightIndexRef.current = highlightIndex; }, [highlightIndex]);
  useEffect(() => { navDepthRef.current = navDepth; }, [navDepth]);
  useEffect(() => { subHighlightIndexRef.current = subHighlightIndex; }, [subHighlightIndex]);

  const dirRef = useRef<(d: Direction) => void>(() => {});
  const pauseRef = useRef(() => {});
  const camResetRef = useRef(() => {});
  const confirmRef = useRef(() => {});
  const backRef = useRef(() => {});
  const navigateRef = useRef<(dir: 'up' | 'down' | 'left' | 'right') => void>(() => {});
  const gameOverRef = useRef(false);
  const pausedRef = useRef(true);
  const isInMenuRef = useRef(true);

  const onNavigate = useCallback((dir: 'up' | 'down' | 'left' | 'right') => {
    navigateRef.current(dir);
  }, []);

  const onConfirm = useCallback(() => {
    confirmRef.current();
  }, []);

  const onBack = useCallback(() => {
    backRef.current();
  }, []);

  const { state: gpState, startWaiting, disconnect, vibrate, cameraValuesRef, lastDevice } = useGamepad({
    onDirection: (d) => dirRef.current(d),
    onPause: () => pauseRef.current(),
    onCameraReset: () => camResetRef.current(),
    onNavigate,
    onConfirm,
    onBack,
    isGameOverRef: gameOverRef,
    isPausedRef: pausedRef,
    isInMenuRef,
    inputMode,
  });

  const gpProps: GamepadProps = { gpState, inputMode, setInputMode, startWaiting, disconnect, lastDevice, cameraValuesRef, vibrate };

  const showHighlight = lastDevice === 'gamepad' && gpState.connected;

  const handleExit = useCallback(() => {
    setStarted(false);
    setHighlightIndex(0);
    setNavDepth(0);
    setSubHighlightIndex(0);
    screenRef.current = 'menu';
    dirRef.current = () => {};
    pauseRef.current = () => {};
    camResetRef.current = () => {};
    confirmRef.current = () => {};
    backRef.current = () => {};
    navigateRef.current = () => {};
    gameOverRef.current = false;
    pausedRef.current = true;
    isInMenuRef.current = true;
  }, []);

  // ── START SCREEN ──
  if (!started) {
    pausedRef.current = true;
    gameOverRef.current = false;
    isInMenuRef.current = true;
    screenRef.current = 'menu';

    // Navigation: 2D aware
    navigateRef.current = (dir) => {
      const depth = navDepthRef.current;
      if (depth === 0) {
        // Top level: vertical list [JUGAR, Mando]
        if (dir === 'up') setHighlightIndex(prev => prev <= 0 ? 1 : prev - 1);
        else if (dir === 'down') setHighlightIndex(prev => prev >= 1 ? 0 : prev + 1);
        // left/right do nothing at top level
      } else if (depth === 1) {
        // Inside mando sub-menu: 2D grid
        const result = navigateMandoSub(subHighlightIndexRef.current, dir);
        if (result === 'exit') {
          setNavDepth(0);
          setSubHighlightIndex(0);
        } else {
          setSubHighlightIndex(result);
        }
      }
    };

    // Confirm
    confirmRef.current = () => {
      const depth = navDepthRef.current;
      const idx = highlightIndexRef.current;
      const subIdx = subHighlightIndexRef.current;

      if (depth === 0) {
        if (idx === 0) {
          setStarted(true);
          setHighlightIndex(0);
          setNavDepth(0);
          setSubHighlightIndex(0);
        } else if (idx === 1) {
          if (gpState.connected) {
            setNavDepth(1);
            setSubHighlightIndex(0);
          }
        }
      } else if (depth === 1) {
        if (subIdx === 0) setInputMode('dpad');
        else if (subIdx === 1) setInputMode('stick');
        else if (subIdx === 2) {
          disconnect();
          setNavDepth(0);
          setHighlightIndex(0);
        }
      }
    };

    // Back: depth 1 → depth 0
    backRef.current = () => {
      const depth = navDepthRef.current;
      if (depth === 1) {
        setNavDepth(0);
        setSubHighlightIndex(0);
      }
    };

    return (
      <StartScreen
        onStart={() => { setStarted(true); setHighlightIndex(0); setNavDepth(0); setSubHighlightIndex(0); }}
        gp={gpProps}
        highlightIndex={highlightIndex}
        navDepth={navDepth}
        showHighlight={showHighlight}
        subHighlightIndex={subHighlightIndex}
      />
    );
  }

  isInMenuRef.current = false;

  return (
    <GameScreenConnected
      gp={gpProps}
      onExit={handleExit}
      dirRef={dirRef}
      pauseRef={pauseRef}
      camResetRef={camResetRef}
      confirmRef={confirmRef}
      backRef={backRef}
      navigateRef={navigateRef}
      gameOverRef={gameOverRef}
      pausedRef={pausedRef}
      highlightIndex={highlightIndex}
      setHighlightIndex={setHighlightIndex}
      showHighlight={showHighlight}
    />
  );
}

// ── GAME SCREEN ──
function GameScreenConnected({
  gp, onExit, dirRef, pauseRef, camResetRef, confirmRef, backRef, navigateRef, gameOverRef, pausedRef,
  highlightIndex, setHighlightIndex, showHighlight,
}: {
  gp: GamepadProps;
  onExit: () => void;
  dirRef: React.MutableRefObject<(d: Direction) => void>;
  pauseRef: React.MutableRefObject<() => void>;
  camResetRef: React.MutableRefObject<() => void>;
  confirmRef: React.MutableRefObject<() => void>;
  backRef: React.MutableRefObject<() => void>;
  navigateRef: React.MutableRefObject<(dir: 'up' | 'down' | 'left' | 'right') => void>;
  gameOverRef: React.MutableRefObject<boolean>;
  pausedRef: React.MutableRefObject<boolean>;
  highlightIndex: number;
  setHighlightIndex: React.Dispatch<React.SetStateAction<number>>;
  showHighlight: boolean;
}) {
  const { gameState, changeDirection, resetGame, togglePause } = useSnakeGame();
  const [resetCameraFn, setResetCameraFn] = useState<(() => void) | null>(null);
  const highlightIndexRef = useRef(highlightIndex);
  useEffect(() => { highlightIndexRef.current = highlightIndex; }, [highlightIndex]);

  const handleCameraResetReady = useCallback((resetFn: () => void) => {
    setResetCameraFn(() => resetFn);
  }, []);

  const handleResetCamera = useCallback(() => {
    if (resetCameraFn) resetCameraFn();
  }, [resetCameraFn]);

  const handleRestart = useCallback(() => {
    resetGame();
    handleResetCamera();
  }, [resetGame, handleResetCamera]);

  dirRef.current = changeDirection;
  pauseRef.current = togglePause;
  camResetRef.current = handleResetCamera;
  gameOverRef.current = gameState.gameOver;
  pausedRef.current = gameState.isPaused;

  // Wire navigation for overlay screens (horizontal row)
  if (gameState.gameOver || gameState.isPaused) {
    navigateRef.current = (dir) => {
      setHighlightIndex(prev => navigateOverlay(prev, dir));
    };
    confirmRef.current = () => {
      const idx = highlightIndexRef.current;
      if (idx === 0) {
        if (gameState.gameOver) handleRestart();
        else togglePause();
      } else if (idx === 1) {
        onExit();
      }
    };
    // No back button in overlays — Options/Start unpauses directly via useGamepad
    backRef.current = () => {};
  } else {
    navigateRef.current = () => {};
    confirmRef.current = () => {};
    backRef.current = () => {};
  }

  // Reset highlight when overlay appears
  useEffect(() => {
    if (gameState.gameOver || gameState.isPaused) {
      setHighlightIndex(0);
    }
  }, [gameState.gameOver, gameState.isPaused, setHighlightIndex]);

  useEffect(() => {
    if (gameState.gameOver && gp.gpState.connected) {
      gp.vibrate(400, 0.8, 0.5);
    }
  }, [gameState.gameOver, gp.gpState.connected, gp.vibrate]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'c' && !gameState.gameOver && !gameState.isPaused) {
        e.preventDefault();
        handleResetCamera();
      }
      if (gameState.gameOver && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        handleRestart();
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        if (gameState.gameOver) onExit();
        else if (gameState.isPaused) onExit();
        else togglePause();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleResetCamera, handleRestart, onExit, togglePause, gameState.gameOver, gameState.isPaused]);

  const isGp = gp.lastDevice === 'gamepad';
  const overlayHighlight = showHighlight && (gameState.gameOver || gameState.isPaused) ? highlightIndex : -1;

  return (
    <div className="h-screen bg-[#070714] flex flex-col overflow-hidden">
      <div className="flex-shrink-0 p-2 sm:p-3 z-10">
        <div className="flex items-center justify-center gap-3 flex-wrap">
          <HUD gameState={gameState} />
          {gp.gpState.connected && (
            <div className="bg-black/40 backdrop-blur border border-white/10 rounded-xl px-3 py-1.5 flex items-center gap-2">
              <span className="text-green-400 text-[13px]">🎮</span>
              <span className="text-green-400 text-sm">{gp.gpState.name}</span>
            </div>
          )}
        </div>
      </div>

      <div className="flex-1 relative min-h-0">
        <GameScene gameState={gameState} onCameraResetReady={handleCameraResetReady} cameraValuesRef={gp.cameraValuesRef} />
        <Overlay
          gameOver={gameState.gameOver}
          isPaused={gameState.isPaused}
          score={gameState.score}
          onRestart={handleRestart}
          onTogglePause={togglePause}
          onExit={onExit}
          lastDevice={gp.lastDevice}
          gamepadState={gp.gpState}
          gamepadInputMode={gp.inputMode}
          onGamepadConnect={gp.startWaiting}
          onGamepadDisconnect={gp.disconnect}
          onGamepadInputModeChange={gp.setInputMode}
          highlightIndex={overlayHighlight}
        />
        <button onClick={handleResetCamera} className="absolute top-2 right-2 sm:top-3 sm:right-3 px-3 py-2 rounded-lg bg-black/50 backdrop-blur border border-white/10 text-white/60 hover:text-white hover:bg-black/70 hover:border-white/20 transition-all text-xs sm:text-sm cursor-pointer active:scale-95 flex items-center gap-1.5" title="Resetear cámara">
          <span className="text-base">🎥</span>
          <span className="hidden sm:inline">Reset cámara</span>
          <span className="sm:hidden">{isGp ? '△' : 'C'}</span>
          <kbd className="hidden sm:inline bg-white/10 px-1.5 py-0.5 rounded text-[10px] ml-1">{isGp ? '△' : 'C'}</kbd>
        </button>
      </div>

      <div className="flex-shrink-0 px-2 py-1 sm:px-3 sm:py-2 z-10 bg-black/30 backdrop-blur-sm border-t border-white/5">
        <Controls onDirection={changeDirection} isPaused={gameState.isPaused} onTogglePause={togglePause} lastDevice={gp.lastDevice} gamepadInputMode={gp.inputMode} />
      </div>
    </div>
  );
}
