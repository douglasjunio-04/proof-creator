// Ícones de sistema do iOS em SVG (nítidos em qualquer escala).

export function CellularIcon({ bars, color }: { bars: number; color: string }) {
  const heights = [4.5, 6.8, 9.1, 11.4];
  return (
    <svg width="19" height="12" viewBox="0 0 19 12" aria-hidden>
      {heights.map((h, i) => (
        <rect key={i} x={i * 5} y={12 - h} width="3.2" height={h} rx="0.9" fill={color} opacity={i < bars ? 1 : 0.3} />
      ))}
    </svg>
  );
}

export function WifiIcon({ bars, color }: { bars: number; color: string }) {
  // 3 arcos, do centro para fora
  const op = (i: number) => (i < bars ? 1 : 0.3);
  return (
    <svg width="17" height="12" viewBox="0 0 17 12" aria-hidden>
      <path d="M8.5 11.6 6.1 9.2a3.4 3.4 0 0 1 4.8 0z" fill={color} opacity={op(0)} />
      <path d="M3.9 7a6.5 6.5 0 0 1 9.2 0l-1.4 1.4a4.5 4.5 0 0 0-6.4 0z" fill={color} opacity={op(1)} />
      <path d="M1.6 4.7a9.7 9.7 0 0 1 13.8 0L14 6.1a7.7 7.7 0 0 0-11 0z" fill={color} opacity={op(2)} />
    </svg>
  );
}

export function AirplaneIcon({ color }: { color: string }) {
  return (
    <svg width="16" height="13" viewBox="0 0 24 24" aria-hidden>
      <path fill={color} d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z" />
    </svg>
  );
}

export function LocationIcon({ color }: { color: string }) {
  return (
    <svg width="11" height="11" viewBox="0 0 24 24" aria-hidden>
      <path fill={color} d="M21 3 3 10.5l7.5 3 3 7.5z" />
    </svg>
  );
}

export function FocusMoonIcon({ color }: { color: string }) {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" aria-hidden>
      <path fill={color} d="M20.5 14.6A8.6 8.6 0 0 1 9.4 3.5 9 9 0 1 0 20.5 14.6z" />
    </svg>
  );
}

export function BatteryIcon({
  level,
  showPercent,
  charging,
  lowPower,
  color,
  bg,
}: {
  level: number;
  showPercent: boolean;
  charging: boolean;
  lowPower: boolean;
  color: string;
  bg: string;
}) {
  const lvl = Math.max(0, Math.min(100, Math.round(level)));
  const fillColor = lowPower ? "#ffd60a" : charging ? "#34c759" : lvl <= 20 ? "#ff3b30" : color;
  const w = 25;
  const innerW = 21;
  if (showPercent) {
    // iOS 16+: percentual dentro da bateria
    const textColor = lowPower || charging || lvl <= 20 ? "#000" : bg;
    return (
      <svg width={w + 3} height="13" viewBox={`0 0 ${w + 3} 13`} aria-hidden>
        <rect x="0.5" y="0.5" width={w} height="12" rx="3.6" fill={color} opacity="0.35" />
        <rect x="0.5" y="0.5" width={(w * lvl) / 100} height="12" rx="3.6" fill={fillColor} />
        <path d={`M${w + 1.5} 4.5v4a2 2 0 0 0 0-4z`} fill={color} opacity="0.4" />
        <text x={w / 2 + 0.5} y="10" textAnchor="middle" fontSize="9.5" fontWeight="700" fill={lvl > 0 ? textColor : color} fontFamily="-apple-system, 'SF Pro Text', system-ui, sans-serif">
          {lvl}
        </text>
        {charging && <path d="M22 1.5 19 7h2.2l-1 4.5 3.3-5.8h-2.3z" fill={color} stroke={bg} strokeWidth="0.6" />}
      </svg>
    );
  }
  return (
    <svg width={w + 3} height="13" viewBox={`0 0 ${w + 3} 13`} aria-hidden>
      <rect x="0.5" y="0.5" width={w} height="12" rx="3.6" fill="none" stroke={color} strokeOpacity="0.35" />
      <rect x="2.5" y="2.5" width={Math.max(lvl > 0 ? 1.5 : 0, (innerW * lvl) / 100)} height="8" rx="2" fill={fillColor} />
      <path d={`M${w + 1.5} 4.5v4a2 2 0 0 0 0-4z`} fill={color} opacity="0.4" />
      {charging && <path d="M14.5 1.2 9.5 7.2h3.4l-1.4 4.6 5.1-6.2h-3.4z" fill={color} stroke={bg} strokeWidth="0.8" />}
    </svg>
  );
}
