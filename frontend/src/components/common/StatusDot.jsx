export default function StatusDot({ active }) {
  return (
    <span
      style={{
        display: "inline-block",
        width: 8,
        height: 8,
        borderRadius: "50%",
        background: active ? "#00ff88" : "#ff4444",
        boxShadow: active ? "0 0 6px #00ff88" : "0 0 6px #ff4444",
      }}
    />
  );
}
