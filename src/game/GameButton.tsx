/**
 * Animated game button with sparkle effects, scan lines, and corner accents.
 * Supports 3 variants (primary/secondary/ghost) and 3 sizes (lg/md/sm).
 * Accepts optional `highlighted` prop for gamepad navigation highlight.
 */
import { useState, useRef, useEffect } from 'react';

interface GameButtonProps {
  onClick: () => void;
  children: React.ReactNode;
  variant?: 'primary' | 'secondary' | 'ghost';
  size?: 'lg' | 'md' | 'sm';
  className?: string;
  highlighted?: boolean;
}

interface Sparkle {
  id: number;
  x: number;
  y: number;
  size: number;
  delay: number;
}

const COLORS = {
  primary: {
    accent: '251,191,36',
    text: 'text-amber-200/90',
    textHover: 'group-hover:text-amber-100',
    sparkle: 'bg-amber-200',
    scanColor: 'rgba(251,191,36,0.7)',
    scanColorDim: 'rgba(251,191,36,0.15)',
  },
  secondary: {
    accent: '167,139,250',
    text: 'text-violet-200/90',
    textHover: 'group-hover:text-violet-100',
    sparkle: 'bg-violet-200',
    scanColor: 'rgba(167,139,250,0.7)',
    scanColorDim: 'rgba(167,139,250,0.15)',
  },
  ghost: {
    accent: '251,113,133',
    text: 'text-rose-200/75',
    textHover: 'group-hover:text-rose-100',
    sparkle: 'bg-rose-200',
    scanColor: 'rgba(251,113,133,0.45)',
    scanColorDim: 'rgba(251,113,133,0.10)',
  },
} as const;

const SIZE_CLASSES = {
  lg: 'px-14 py-4 text-base sm:text-lg',
  md: 'px-8 py-3 text-xs sm:text-sm',
  sm: 'px-5 py-2 text-[11px]',
} as const;

// Corner accent positions (avoid recreating array each render)
const CORNER_POSITIONS = [
  { top: 3, left: 3 },
  { top: 3, right: 3 },
  { bottom: 3, right: 3 },
  { bottom: 3, left: 3 },
];

// ── Inject CSS animations once globally instead of per-button instance ──
let stylesInjected = false;
function injectStyles() {
  if (stylesInjected) return;
  stylesInjected = true;
  const style = document.createElement('style');
  style.textContent = `
    @keyframes sparkle-pop {
      0% { opacity: 0; transform: scale(0); }
      30% { opacity: 0.85; transform: scale(1.3); }
      100% { opacity: 0; transform: scale(0.4); }
    }
    @keyframes scan-x {
      0% { left: -30%; }
      100% { left: 100%; }
    }
    @keyframes scan-x-reverse {
      0% { right: -20%; left: auto; }
      100% { right: 100%; left: auto; }
    }
    @keyframes highlight-pulse {
      0%, 100% { box-shadow: inset 0 0 0 2px rgba(0,220,255,0.8), 0 0 16px rgba(0,220,255,0.3), 0 0 4px rgba(0,220,255,0.15); }
      50% { box-shadow: inset 0 0 0 2px rgba(0,220,255,1), 0 0 24px rgba(0,220,255,0.45), 0 0 8px rgba(0,220,255,0.25); }
    }
  `;
  document.head.appendChild(style);
}

export default function GameButton({
  onClick,
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  highlighted = false,
}: GameButtonProps) {
  const [isHovered, setIsHovered] = useState(false);
  const [sparkles, setSparkles] = useState<Sparkle[]>([]);
  const sparkleTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const idCounter = useRef(0);
  const c = COLORS[variant];

  // Inject global styles once on first mount
  useEffect(() => { injectStyles(); }, []);

  useEffect(() => {
    if (isHovered) {
      const generate = () => {
        idCounter.current++;
        setSparkles(prev => [
          ...prev.slice(-14),
          {
            id: idCounter.current,
            x: Math.random() * 100,
            y: Math.random() * 100,
            size: 1.5 + Math.random() * 2,
            delay: Math.random() * 0.25,
          },
        ]);
      };
      generate(); generate(); generate();
      sparkleTimer.current = setInterval(generate, 160);
    } else {
      if (sparkleTimer.current) clearInterval(sparkleTimer.current);
      setSparkles([]);
    }
    return () => { if (sparkleTimer.current) clearInterval(sparkleTimer.current); };
  }, [isHovered]);

  const active = isHovered || highlighted;

  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className={`
        relative group overflow-hidden
        rounded-xl border
        font-bold tracking-[0.2em] uppercase
        transition-all duration-200 ease-out
        active:scale-[0.97]
        cursor-pointer select-none
        ${c.text} ${c.textHover}
        ${SIZE_CLASSES[size]}
        ${className}
      `}
    >
      {/* Background fill */}
      <span
        className="absolute inset-0 transition-all duration-300 rounded-xl"
        style={{
          background: active
            ? `radial-gradient(ellipse at 50% 50%, rgba(${c.accent},0.12) 0%, rgba(${c.accent},0.03) 70%, transparent 100%)`
            : `rgba(${c.accent},0.04)`,
        }}
      />

      {/* Border glow — highlight takes priority over hover */}
      <span
        className="absolute inset-0 pointer-events-none transition-all duration-300 rounded-xl"
        style={{
          boxShadow: highlighted
            ? `inset 0 0 0 2px rgba(0,220,255,0.8), 0 0 16px rgba(0,220,255,0.3), 0 0 4px rgba(0,220,255,0.15)`
            : isHovered
              ? `inset 0 0 0 1px rgba(${c.accent},0.5), 0 0 20px rgba(${c.accent},0.12)`
              : `inset 0 0 0 1px rgba(${c.accent},0.15)`,
          animation: highlighted ? 'highlight-pulse 1.5s ease-in-out infinite' : 'none',
        }}
      />

      {/* Scan line top */}
      <span
        className="absolute top-0 h-px pointer-events-none"
        style={{
          width: '30%',
          background: `linear-gradient(90deg, transparent, ${active ? c.scanColor : c.scanColorDim}, transparent)`,
          animation: active ? 'scan-x 2s linear infinite' : 'scan-x 4s linear infinite',
          opacity: active ? 1 : 0.4,
        }}
      />

      {/* Scan line bottom */}
      <span
        className="absolute bottom-0 h-px pointer-events-none"
        style={{
          width: '20%',
          background: `linear-gradient(90deg, transparent, ${active ? c.scanColor : 'transparent'}, transparent)`,
          animation: active ? 'scan-x-reverse 2.5s linear infinite' : 'none',
          opacity: active ? 0.6 : 0,
        }}
      />

      {/* Corner accents */}
      {CORNER_POSITIONS.map((pos, i) => (
        <span
          key={i}
          className="absolute pointer-events-none transition-all duration-300"
          style={{
            ...pos,
            width: 3,
            height: 3,
            borderRadius: '50%',
            background: highlighted
              ? `rgba(0,220,255,0.9)`
              : `rgba(${c.accent},${isHovered ? 0.8 : 0.25})`,
            boxShadow: highlighted
              ? `0 0 8px rgba(0,220,255,0.6)`
              : isHovered ? `0 0 6px rgba(${c.accent},0.5)` : 'none',
          }}
        />
      ))}

      {/* Sparkles */}
      {sparkles.map(s => (
        <span
          key={s.id}
          className={`absolute rounded-full ${c.sparkle} pointer-events-none`}
          style={{
            left: `${s.x}%`,
            top: `${s.y}%`,
            width: s.size,
            height: s.size,
            opacity: 0,
            animation: `sparkle-pop 0.65s ${s.delay}s ease-out forwards`,
          }}
        />
      ))}

      {/* Content */}
      <span className="relative z-10 flex items-center justify-center gap-2">
        {children}
      </span>
    </button>
  );
}
