export default function ArcGauge({ value, max = 100, color = "#00f5ff", size = 110 }) {
  const r = 44;
  const cx = size / 2;
  const cy = size / 2;
  const arc = 2 * Math.PI * r * 0.75;
  const pct = Math.min(value / max, 1);
  const dash = arc * pct;
  const gap = arc - dash;

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <circle
        cx={cx}
        cy={cy}
        r={r}
        fill="none"
        stroke="rgba(255,255,255,0.06)"
        strokeWidth="8"
      />
      <circle
        cx={cx}
        cy={cy}
        r={r}
        fill="none"
        stroke={color}
        strokeWidth="8"
        strokeLinecap="round"
        strokeDasharray={`${dash} ${gap + arc * 0.25}`}
        transform={`rotate(135 ${cx} ${cy})`}
        style={{
          transition: "stroke-dasharray 0.6s cubic-bezier(0.4,0,0.2,1)",
          filter: `drop-shadow(0 0 6px ${color}88)`,
        }}
      />
      <text
        x={cx}
        y={cy + 6}
        textAnchor="middle"
        fontSize="18"
        fontWeight="700"
        fill="#fff"
        fontFamily="'JetBrains Mono', monospace"
      >
        {Math.round(value)}%
      </text>
    </svg>
  );
}
