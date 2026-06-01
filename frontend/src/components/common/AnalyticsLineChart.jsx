export default function AnalyticsLineChart({ cpuData, ramData, height = 150 }) {
  const width = 360;
  const max = Math.max(...cpuData, ...ramData, 1);
  const buildPoints = (data) => {
    if (!data.length) return "";
    return data
      .map((value, index) => {
        const x = (index / Math.max(data.length - 1, 1)) * (width - 24) + 12;
        const y = height - 12 - (value / max) * (height - 24);
        return `${x},${y}`;
      })
      .join(" ");
  };

  const cpuPoints = buildPoints(cpuData);
  const ramPoints = buildPoints(ramData);

  return (
    <svg viewBox={`0 0 ${width} ${height}`} style={{ width: "100%", height: "auto" }}>
      <defs>
        <linearGradient id="cpuGradient" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="#00f5ff" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#00f5ff" stopOpacity="0.05" />
        </linearGradient>
        <linearGradient id="ramGradient" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="#d946ef" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#d946ef" stopOpacity="0.05" />
        </linearGradient>
      </defs>
      <rect x="0" y="0" width="100%" height="100%" fill="none" />
      <g opacity="0.35" stroke="#ffffff" strokeWidth="0.5">
        <line x1="12" y1="12" x2="348" y2="12" />
        <line x1="12" y1="38" x2="348" y2="38" />
        <line x1="12" y1="64" x2="348" y2="64" />
        <line x1="12" y1="90" x2="348" y2="90" />
        <line x1="12" y1="116" x2="348" y2="116" />
      </g>
      <polygon points={`12,${height - 12} ${cpuPoints} ${width - 12},${height - 12}`} fill="url(#cpuGradient)" />
      <polygon points={`12,${height - 12} ${ramPoints} ${width - 12},${height - 12}`} fill="url(#ramGradient)" />
      <polyline points={cpuPoints} fill="none" stroke="#00f5ff" strokeWidth="2" strokeLinecap="round" />
      <polyline points={ramPoints} fill="none" stroke="#d946ef" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
