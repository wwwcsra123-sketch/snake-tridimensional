/**
 * Overlay component for Game Over and Pause screens.
 * Uses a shared panel layout to avoid duplicating structure.
 * Supports gamepad highlight navigation. Options/Start unpauses directly.
 */
import GamepadPanel from './GamepadPanel';
import GameButton from './GameButton';
import { GamepadState, GamepadInputMode, InputDevice } from './useGamepad';

interface OverlayProps {
  gameOver: boolean;
  isPaused: boolean;
  score: number;
  onRestart: () => void;
  onTogglePause: () => void;
  onExit: () => void;
  lastDevice?: InputDevice;
  gamepadState?: GamepadState;
  gamepadInputMode?: GamepadInputMode;
  onGamepadConnect?: () => void;
  onGamepadDisconnect?: () => void;
  onGamepadInputModeChange?: (mode: GamepadInputMode) => void;
  highlightIndex?: number;
}

export default function Overlay({
  gameOver,
  isPaused,
  score,
  onRestart,
  onTogglePause,
  onExit,
  lastDevice = 'keyboard',
  gamepadState,
  gamepadInputMode,
  onGamepadConnect,
  onGamepadDisconnect,
  onGamepadInputModeChange,
  highlightIndex = -1,
}: OverlayProps) {
  if (!gameOver && !isPaused) return null;

  const showGamepad = gamepadState && onGamepadConnect && onGamepadDisconnect && onGamepadInputModeChange && gamepadInputMode !== undefined;
  const isGp = lastDevice === 'gamepad' && gamepadState?.connected;

  const panel = gameOver
    ? {
        icon: '💀',
        title: 'Game Over',
        titleColor: 'text-red-400',
        borderColor: 'border-red-500/30',
        shadowColor: 'shadow-red-500/20',
        primaryAction: { label: '🔄 Reiniciar', onClick: onRestart, variant: 'primary' as const },
        secondaryAction: { label: '🚪 Salir', onClick: onExit, variant: 'ghost' as const },
        hint: isGp ? '←→ Navegar · ✕ Confirmar' : 'Enter = Reiniciar · Esc = Salir',
      }
    : {
        icon: '⏸',
        title: 'Pausa',
        titleColor: 'text-blue-400',
        borderColor: 'border-blue-500/30',
        shadowColor: 'shadow-blue-500/20',
        primaryAction: { label: '▶ Continuar', onClick: onTogglePause, variant: 'secondary' as const },
        secondaryAction: { label: '🚪 Salir', onClick: onExit, variant: 'ghost' as const },
        hint: isGp ? '←→ Navegar · ✕ Confirmar' : 'P = Continuar · Esc = Salir',
      };

  return (
    <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className={`flex flex-col items-center gap-5 sm:gap-6 bg-gray-900/90 ${panel.borderColor} border rounded-3xl p-7 sm:p-12 shadow-2xl ${panel.shadowColor} max-w-md mx-5`}>
        <div className="text-6xl sm:text-7xl">{panel.icon}</div>
        <h2 className={`text-4xl sm:text-5xl font-bold ${panel.titleColor} tracking-tight`}>{panel.title}</h2>

        {gameOver && (
          <div className="flex flex-col items-center gap-1.5">
            <span className="text-white/55 text-base uppercase tracking-wider">Puntuación Final</span>
            <span className="text-5xl sm:text-6xl font-bold text-green-400">{score}</span>
          </div>
        )}

        {showGamepad && (
          <GamepadPanel
            state={gamepadState}
            inputMode={gamepadInputMode}
            onConnect={onGamepadConnect}
            onDisconnect={onGamepadDisconnect}
            onInputModeChange={onGamepadInputModeChange}
            compact
          />
        )}

        <div className="flex gap-3 mt-1">
          <GameButton onClick={panel.primaryAction.onClick} variant={panel.primaryAction.variant} size="md" highlighted={highlightIndex === 0}>
            {panel.primaryAction.label}
          </GameButton>
          <GameButton onClick={panel.secondaryAction.onClick} variant={panel.secondaryAction.variant} size="md" highlighted={highlightIndex === 1}>
            {panel.secondaryAction.label}
          </GameButton>
        </div>

        <span className="text-white/35 text-[11px] sm:text-xs tracking-wide">{panel.hint}</span>
      </div>
    </div>
  );
}
