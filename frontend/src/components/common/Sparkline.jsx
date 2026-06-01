export default function Sparkline({ data, color = "#00f5ff", height = 36 }) {
  const w = 120;
  const h = height;
  const max = Math.max(...data, 1);
  const pts = data
    .map(
      (v, i) => `${(i / (data.length - 1)) * w},${h - (v / max) * h * 0.9 - 2}`
    )
    .join(" ");

  return (
    <svg width={w} height={h} style={{ display: "block" }}>
      <defs>
        <linearGradient id={`sg-${color.replace("#", "")}`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.35" />
          <stop offset="100%" stopColor={color} stopOpacity="0.02" />
        </linearGradient>
      </defs>
      <polygon points={`0,${h} ${pts} ${w},${h}`} fill={`url(#sg-${color.replace("#", "")})`} />
      <polyline
        points={pts}
        fill="none"
        stroke={color}
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}
