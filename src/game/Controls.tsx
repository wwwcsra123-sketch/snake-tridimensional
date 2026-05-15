/**
 * In-game directional controls and pause button.
 * Shows axis-grouped direction buttons with keyboard/gamepad labels.
 */
import { Direction } from './types';
import { InputDevice, GamepadInputMode } from './useGamepad';

interface ControlsProps {
  onDirection: (dir: Direction) => void;
  isPaused: boolean;
  onTogglePause: () => void;
  lastDevice?: InputDevice;
  gamepadInputMode?: GamepadInputMode;
}

function DirButton({
  onClick,
  children,
  className = '',
  title = '',
}: {
  onClick: () => void;
  children: React.ReactNode;
  className?: string;
  title?: string;
}) {
  return (
    <button
      onClick={onClick}
      title={title}
      className={`
        w-[50px] h-[50px] sm:w-[57px] sm:h-[57px]
        rounded-xl border font-bold text-lg sm:text-xl
        flex flex-col items-center justify-center gap-1
        transition-all duration-100 active:scale-90
        select-none cursor-pointer backdrop-blur-sm
        ${className}
      `}
    >
      {children}
    </button>
  );
}

// ── Axis definitions (data-driven instead of 3 copy-pasted blocks) ──
interface AxisDef {
  label: string;
  color: 'cyan' | 'green' | 'purple'; // dot + label color
  btnClass: string;      // button border/bg/text classes
  buttons: {
    dir: Direction;
    icon: string;
    title: string;
    kbLabel: string;
    gpLabel?: string;     // override for gamepad (e.g. 'L2')
  }[];
}

const COLOR_CLASSES: Record<AxisDef['color'], { text: string; dot: string }> = {
  cyan: { text: 'text-cyan-400/80', dot: 'bg-cyan-400' },
  green: { text: 'text-green-400/80', dot: 'bg-green-400' },
  purple: { text: 'text-purple-400/80', dot: 'bg-purple-400' },
};

const AXES: AxisDef[] = [
  {
    label: 'Eje X',
    color: 'cyan',
    btnClass: 'border-cyan-500/40 bg-cyan-950/40 text-cyan-300 hover:bg-cyan-900/50 hover:border-cyan-400/60',
    buttons: [
      { dir: 'LEFT',  icon: '←', title: 'Izquierda', kbLabel: 'A' },
      { dir: 'RIGHT', icon: '→', title: 'Derecha',   kbLabel: 'D' },
    ],
  },
  {
    label: 'Eje Y',
    color: 'green',
    btnClass: 'border-green-500/40 bg-green-950/40 text-green-300 hover:bg-green-900/50 hover:border-green-400/60',
    buttons: [
      { dir: 'DOWN', icon: '↓', title: 'Abajo',  kbLabel: 'S' },
      { dir: 'UP',   icon: '↑', title: 'Arriba', kbLabel: 'W' },
    ],
  },
  {
    label: 'Eje Z',
    color: 'purple',
    btnClass: 'border-purple-500/40 bg-purple-950/40 text-purple-300 hover:bg-purple-900/50 hover:border-purple-400/60',
    buttons: [
      { dir: 'FORWARD',  icon: '⊙', title: 'Adelante', kbLabel: 'Shift', gpLabel: 'L2' },
      { dir: 'BACKWARD', icon: '⊗', title: 'Atrás',    kbLabel: 'Space', gpLabel: 'R2' },
    ],
  },
];

export default function Controls({ onDirection, isPaused, onTogglePause, lastDevice = 'keyboard', gamepadInputMode = 'dpad' }: ControlsProps) {
  const gp = lastDevice === 'gamepad';
  const xyLabel = gp ? (gamepadInputMode === 'stick' ? 'Stick' : 'D-Pad') : '';

  return (
    <div className="flex flex-col items-center gap-1.5">
      <div className="flex items-center gap-3 sm:gap-4 flex-wrap justify-center">

        {AXES.map((axis, ai) => (
          <div key={axis.label} className="contents">
            {ai > 0 && <div className="w-px h-[60px] bg-white/10 hidden sm:block" />}
            <div className="flex flex-col items-center gap-1">
              <div className={`text-[11px] sm:text-[12px] font-bold tracking-widest uppercase ${COLOR_CLASSES[axis.color].text} flex items-center gap-1.5`}>
                <span className={`w-2 h-2 rounded-full ${COLOR_CLASSES[axis.color].dot} inline-block`} />
                {axis.label}
              </div>
              <div className="flex gap-1.5 sm:gap-2">
                {axis.buttons.map(btn => (
                  <DirButton key={btn.dir} onClick={() => onDirection(btn.dir)} title={btn.title} className={axis.btnClass}>
                    <span className="text-[20px] sm:text-[22px] leading-none">{btn.icon}</span>
                    <span className="text-[10px] sm:text-[11px] opacity-60 leading-none">
                      {gp ? (btn.gpLabel ?? xyLabel) : btn.kbLabel}
                    </span>
                  </DirButton>
                ))}
              </div>
            </div>
          </div>
        ))}

        <div className="w-px h-[60px] bg-white/10 hidden sm:block" />

        <div className="flex flex-col items-center gap-1">
          <div className="text-[11px] sm:text-[12px] font-bold tracking-widest uppercase text-white/35">&nbsp;</div>
          <button
            onClick={onTogglePause}
            className="h-[48px] sm:h-[55px] px-5 rounded-xl border border-white/15 bg-white/5 text-white/55 hover:text-white hover:bg-white/10 hover:border-white/30 transition-all text-[14px] sm:text-[15px] font-medium cursor-pointer active:scale-95 select-none"
          >
            {isPaused ? '▶ Play' : '⏸ Pausa'}
            <span className="block text-[10px] sm:text-[11px] opacity-45 mt-0.5 leading-none">{gp ? 'OPTIONS' : 'P / Esc'}</span>
          </button>
        </div>
      </div>


    </div>
  );
}
