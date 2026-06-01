export default function MiniBar({ value, max = 100, color = "#00ff88" }) {
  const pct = Math.min((value / max) * 100, 100);
  return (
    <div
      style={{
        background: "rgba(255,255,255,0.07)",
        borderRadius: 4,
        height: 6,
        overflow: "hidden",
        flex: 1,
      }}
    >
      <div
        style={{
          width: `${pct}%`,
          height: "100%",
          borderRadius: 4,
          background: color,
          boxShadow: `0 0 8px ${color}88`,
          transition: "width 0.6s cubic-bezier(0.4,0,0.2,1)",
        }}
      />
    </div>
  );
}
