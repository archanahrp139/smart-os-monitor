import { useState } from "react";
import axios from "axios";
import Sparkline from "./components/common/Sparkline";
import ArcGauge from "./components/common/ArcGauge";
import MiniBar from "./components/common/MiniBar";
import StatusDot from "./components/common/StatusDot";
import AnalyticsLineChart from "./components/common/AnalyticsLineChart";
import useSystemData from "./hooks/useSystemData";
import { formatUptime, formatBytes } from "./utils/formatters";

export default function SmartOSResourceMonitor() {
  const {
    data,
    processes,
    cpuHistory,
    ramHistory,
    suggestion,
    healthScore,
    refreshData,
    refreshSystem,
    refreshProcesses,
  } = useSystemData();
  const [search, setSearch] = useState("");

  const average = (values) =>
    values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0;

  const peak = (values) => (values.length ? Math.max(...values) : 0);

  const averageCpu = average(cpuHistory);
  const peakCpu = peak(cpuHistory);
  const averageRam = average(ramHistory);
  const peakRam = peak(ramHistory);

  const getSeverityColor = (severity) => {
    switch (severity) {
      case "CRITICAL":
        return { bg: "rgba(255, 77, 77, 0.08)", border: "#ff4d4d", text: "#ff4d4d", accent: "rgba(255, 77, 77, 0.2)" };
      case "WARNING":
        return { bg: "rgba(217, 70, 239, 0.08)", border: "#d946ef", text: "#d946ef", accent: "rgba(217, 70, 239, 0.2)" };
      case "INFO":
      default:
        return { bg: "rgba(0, 245, 255, 0.08)", border: "#00f5ff", text: "#00f5ff", accent: "rgba(0, 245, 255, 0.2)" };
    }
  };

  const getHealthStatus = () => {
    if (healthScore >= 75) return { status: "Low Risk", color: "#00f5ff", icon: "✓" };
    if (healthScore >= 50) return { status: "Medium Risk", color: "#d946ef", icon: "!" };
    return { status: "High Risk", color: "#ff4d4d", icon: "⚠" };
  };

  const severityColors = getSeverityColor(suggestion.severity);
  const healthStatus = getHealthStatus();

  const [selectedProcess, setSelectedProcess] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isTerminating, setIsTerminating] = useState(false);
  const [toast, setToast] = useState({ open: false, message: "", type: "success" });
  const [toastTimeoutId, setToastTimeoutId] = useState(null);

  const protectedProcesses = [
    "system",
    "svchost.exe",
    "csrss.exe",
    "wininit.exe",
    "services.exe",
    "lsass.exe",
    "dwm.exe",
    "explorer.exe",
  ];

  const safeProcesses = [
    "notepad.exe",
    "calculator.exe",
    "chrome.exe",
    "msedge.exe",
    "firefox.exe",
    "code.exe",
    "teams.exe",
    "spotify.exe",
  ];

  const isProtectedProcess = (name) => {
    if (!name) return false;
    return protectedProcesses.includes(name.toLowerCase());
  };

  const getRiskBadge = (name) => {
    const lower = (name || "").toLowerCase();
    if (isProtectedProcess(name)) {
      return { label: "HIGH RISK", color: "#ff4d4d", background: "rgba(255, 77, 77, 0.16)" };
    }

    if (safeProcesses.some((safeName) => lower.includes(safeName.replace('.exe', '')) || lower === safeName)) {
      return { label: "SAFE", color: "#16c79a", background: "rgba(22, 199, 154, 0.16)" };
    }

    return { label: "HIGH RISK", color: "#ff4d4d", background: "rgba(255, 77, 77, 0.12)" };
  };

  const showToast = (message, type = "success") => {
    if (toastTimeoutId) {
      window.clearTimeout(toastTimeoutId);
    }

    setToast({ open: true, message, type });
    const timeoutId = window.setTimeout(() => {
      setToast((current) => ({ ...current, open: false }));
      setToastTimeoutId(null);
    }, 3000);
    setToastTimeoutId(timeoutId);
  };

  const openTerminateModal = (proc) => {
    console.log("openTerminateModal", proc);
    setSelectedProcess(proc);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setSelectedProcess(null);
  };

  const confirmTermination = async () => {
    console.log("confirmTermination clicked", selectedProcess);
    if (!selectedProcess) {
      console.warn("confirmTermination aborted: no selectedProcess");
      return;
    }

    const url = `http://127.0.0.1:8000/processes/${selectedProcess.pid}/terminate`;
    console.log("Sending POST to", url);
    setIsTerminating(true);

    try {
      const response = await axios.post(url);
      console.log("termination response", response);

      if (response.data?.success) {
        showToast(response.data.message || "Process terminated successfully", "success");
        await refreshSystem();
        await refreshProcesses();
        closeModal();
      } else {
        showToast(response.data?.message || "Failed to terminate process", "error");
      }
    } catch (error) {
      const message = error.response?.data?.message || error.message || "Unexpected error while terminating process.";
      console.error("termination error", error);
      showToast(message, "error");
    } finally {
      setIsTerminating(false);
    }
  };

  const ramPct = (data.ram.used / data.ram.total) * 100;

  const cpuColor = data.cpu.usage > 80 ? "#ff4d4d" : data.cpu.usage > 60 ? "#d946ef" : "#00f5ff";
  const ramColor = ramPct > 80 ? "#ff4d4d" : ramPct > 60 ? "#d946ef" : "#00f5ff";

  const filteredProcesses = processes.filter(
    p => p.name !== "System Idle Process"
  );

  const topProcess = [...filteredProcesses]
    .sort((a, b) => b.cpu - a.cpu)[0];

  const topMemoryProcess = [...filteredProcesses]
    .sort((a, b) => b.memory - a.memory)[0];

  const cpuStatus = data.cpu.usage > 80 ? "High" : data.cpu.usage > 60 ? "Moderate" : "Normal";
  const ramStatus = ramPct > 85 ? "High" : ramPct > 70 ? "Moderate" : "Normal";

  const glassCard = (extra = {}) => ({
    background: "rgba(255, 255, 255, 0.06)",
    border: "1px solid rgba(255, 255, 255, 0.12)",
    borderRadius: 20,
    backdropFilter: "blur(18px)",
    padding: "24px",
    position: "relative",
    overflow: "hidden",
    transition: "all 0.25s ease",
    boxShadow: "0 12px 40px rgba(0, 0, 0, 0.35)",
    ...extra,
  });

 return (
    <div
      style={{
        width: "100%",
        maxWidth: 1500,
        margin: "0 auto",
        minHeight: "100vh",
        background: "radial-gradient(circle at top, #111827 0%, #050505 60%, #000000 100%)",
        padding: "20px 24px 32px",
        fontFamily: "'Inter', 'Poppins', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
        color: "#e0e7ff",
      }}
    >
      <style>{`
        * { box-sizing: border-box; }
        body { margin: 0; }
        
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');
        
        .glass-card {
          background: rgba(255, 255, 255, 0.06);
          border: 1px solid rgba(255, 255, 255, 0.12);
          border-radius: 20px;
          backdrop-filter: blur(18px);
          box-shadow: 0 12px 40px rgba(0, 0, 0, 0.35);
          transition: all 0.25s ease;
        }
        
        .glass-card:hover {
          border-color: rgba(0, 245, 255, 0.22) !important;
          background: rgba(255, 255, 255, 0.1) !important;
          box-shadow: 0 18px 60px rgba(0, 245, 255, 0.16) !important;
          transform: translateY(-3px);
        }

        .action-button {
          border: none;
          border-radius: 999px;
          padding: 8px 14px;
          color: #ffffff;
          background: linear-gradient(135deg, #ff3b5c, #ff1d2d);
          cursor: pointer;
          font-size: 12px;
          font-weight: 700;
          letter-spacing: 0.4px;
          transition: transform 0.2s ease, box-shadow 0.2s ease, opacity 0.2s ease;
          box-shadow: 0 8px 24px rgba(255, 29, 45, 0.24);
        }

        .action-button:hover:not(:disabled) {
          transform: translateY(-1px);
          box-shadow: 0 12px 30px rgba(255, 29, 45, 0.28);
        }

        .action-button:disabled {
          opacity: 0.55;
          cursor: not-allowed;
          box-shadow: none;
        }

        .modal-overlay {
          position: fixed;
          inset: 0;
          display: flex;
          justify-content: center;
          align-items: center;
          background: rgba(0, 0, 0, 0.72);
          z-index: 1000;
          padding: 20px;
        }

        .modal-card {
          width: min(540px, 100%);
          background: rgba(15, 23, 42, 0.95);
          border: 1px solid rgba(255, 255, 255, 0.12);
          border-radius: 24px;
          backdrop-filter: blur(22px);
          box-shadow: 0 24px 80px rgba(0, 0, 0, 0.55);
          padding: 28px;
        }

        .modal-button {
          border: none;
          border-radius: 14px;
          padding: 12px 18px;
          font-weight: 700;
          letter-spacing: 0.4px;
          cursor: pointer;
          transition: transform 0.2s ease, opacity 0.2s ease;
        }

        .modal-button:hover:not(:disabled) {
          transform: translateY(-1px);
        }

        .toast {
          position: fixed;
          bottom: 24px;
          right: 24px;
          min-width: 280px;
          border-radius: 18px;
          padding: 16px 20px;
          box-shadow: 0 20px 60px rgba(0, 0, 0, 0.35);
          color: #ffffff;
          font-weight: 600;
          z-index: 1100;
          opacity: 0;
          transform: translateY(20px);
          animation: toast-in 0.25s ease forwards;
        }

        .toast.success {
          background: linear-gradient(135deg, #16c79a, #0abf6b);
        }

        .toast.error {
          background: linear-gradient(135deg, #ff5a5f, #ff2332);
        }

        @keyframes toast-in {
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .spinner {
          width: 16px;
          height: 16px;
          border: 2px solid rgba(255, 255, 255, 0.2);
          border-top-color: #ffffff;
          border-radius: 50%;
          animation: spin 0.8s linear infinite;
          display: inline-block;
          vertical-align: middle;
          margin-right: 8px;
        }

        @keyframes spin {
          to { transform: rotate(360deg); }
        }

        input:focus {
          outline: none;
          border-color: #00f5ff !important;
          box-shadow: 0 0 20px rgba(0, 245, 255, 0.2);
        }
        
        table tbody tr:hover {
          background: rgba(0, 245, 255, 0.05);
        }
        
        @media (max-width: 768px) {
          .metrics-grid { grid-template-columns: 1fr !important; }
          .insights-grid { grid-template-columns: 1fr !important; }
          .main-container { padding: 16px 12px !important; }
        }
        
        @media (max-width: 1024px) {
          .metrics-grid { grid-template-columns: 1fr 1fr !important; }
        }
      `}</style>

      {/* HEADER SECTION */}
      <div style={{ marginBottom: 24 }}>
        <div style={{ marginBottom: 32 }}>
          <h1
            style={{
              margin: "0 0 8px 0",
              color: "#00f5ff",
              fontSize: "44px",
              fontWeight: 800,
              letterSpacing: "-1px",
              lineHeight: 1.05,
            }}
          >
            Smart OS Monitor
          </h1>
          <p
            style={{
              margin: 0,
              color: "#9ca3af",
              fontSize: "14px",
              fontWeight: 500,
              letterSpacing: "0.5px",
              textTransform: "uppercase",
            }}
          >
            Real-time System Analytics
          </p>
        </div>

        {/* TOP INFO ROW */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr auto auto",
            gap: 24,
            alignItems: "center",
          }}
        >
          {/* LEFT: Uptime & Status */}
          <div style={{ display: "flex", gap: 32, alignItems: "center" }}>
            <div>
              <div style={{ fontSize: 12, color: "#6b7280", fontWeight: 600, marginBottom: 4 }}>
                UPTIME
              </div>
              <div style={{ color: "#00f5ff", fontWeight: 600, fontSize: 16 }}>
                {formatUptime(data.uptime)}
              </div>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <StatusDot active={true} />
              <span style={{ color: "#00f5ff", fontWeight: 500 }}>Online</span>
            </div>
          </div>

          {/* RIGHT: Health Score + Time */}
          <div style={{ textAlign: "right" }}>
            <div style={{ fontSize: 12, color: "#6b7280", fontWeight: 600, marginBottom: 4 }}>
              SYSTEM TIME
            </div>
            <div style={{ fontSize: 16, fontWeight: 600, color: "#e0e7ff" }}>
              {new Date().toLocaleTimeString()}
            </div>
          </div>

          {/* HEALTH SCORE CARD */}
          <div
            className="glass-card"
            style={glassCard({
              gridColumn: "auto",
              padding: "20px 24px",
              minWidth: "260px",
              textAlign: "center",
            })}
          >
            <div style={{ fontSize: 11, color: "#9ca3af", fontWeight: 600, marginBottom: 16, textTransform: "uppercase" }}>
              Health Score
            </div>
            <div style={{ display: "flex", justifyContent: "center", marginBottom: 16 }}>
              <ArcGauge value={healthScore} color={healthStatus.color} size={96} />
            </div>
            <div style={{ fontSize: 22, fontWeight: 800, color: healthStatus.color, marginBottom: 8 }}>
              {healthScore}%
            </div>
            <div style={{ fontSize: 13, fontWeight: 600, color: "#c7d2e0", marginBottom: 6 }}>
              {healthStatus.status}
            </div>
            <div style={{ fontSize: 12, color: "#9ca3af" }}>
              System stability rating
            </div>
          </div>
        </div>
      </div>

      {/* ROW 1: MAIN METRICS */}
      <div
        className="metrics-grid"
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr 1fr 1fr",
          gap: 20,
          marginBottom: 24,
        }}
      >
        {/* CPU CARD */}
        <div className="glass-card" style={glassCard()}>
          <div style={{ marginBottom: 20 }}>
            <div style={{ fontSize: 11, color: "#9ca3af", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.5px" }}>
              CPU Usage
            </div>
            <div style={{ fontSize: 14, color: "#7dd3fc", fontWeight: 500, marginTop: 4 }}>
              Real-time utilization
            </div>
          </div>
          <div style={{ display: "flex", justifyContent: "center", marginBottom: 18 }}>
            <ArcGauge value={data.cpu.usage} color={cpuColor} size={110} />
          </div>
          <div style={{ display: "flex", justifyContent: "center", gap: 8, alignItems: "baseline", marginBottom: 12 }}>
            <span style={{ fontSize: 42, fontWeight: 800, color: "#00f5ff" }}>{data.cpu.usage.toFixed(1)}</span>
            <span style={{ fontSize: 18, color: "#9ca3af" }}>%</span>
          </div>
          <Sparkline data={data.cpu.history} color={cpuColor} height={40} />
          <div style={{ marginTop: 14, fontSize: 14, color: cpuColor, fontWeight: 700, textAlign: "center" }}>
            {cpuStatus} load
          </div>
        </div>

        {/* CPU TREND CARD */}
        <div className="glass-card" style={glassCard()}>
          <div style={{ marginBottom: 20 }}>
            <div style={{ fontSize: 12, color: "#9ca3af", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.5px" }}>
              CPU Trend
            </div>
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "flex-end",
              justifyContent: "center",
              height: "120px",
              gap: "4px",
              marginBottom: 12,
            }}
          >
            {cpuHistory.slice(-20).map((value, index) => (
              <div
                key={index}
                style={{
                  width: "8px",
                  height: `${value * 1.2}px`,
                  background: `rgba(0, 245, 255, ${0.4 + (value / 100) * 0.6})`,
                  borderRadius: "2px",
                  transition: "all 0.3s ease",
                }}
              />
            ))}
          </div>
          <div style={{ fontSize: 11, color: "#6b7280", textAlign: "center" }}>
            Last 20 samples
          </div>
        </div>

        {/* RAM CARD */}
        <div className="glass-card" style={glassCard()}>
          <div style={{ marginBottom: 20 }}>
            <div style={{ fontSize: 11, color: "#9ca3af", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.5px" }}>
              Memory Usage
            </div>
            <div style={{ fontSize: 14, color: "#f9a8d4", fontWeight: 500, marginTop: 4 }}>
              Live consumption
            </div>
          </div>
          <div style={{ display: "flex", justifyContent: "center", marginBottom: 18 }}>
            <ArcGauge value={ramPct} color={ramColor} size={110} />
          </div>
          <div style={{ display: "flex", justifyContent: "center", gap: 8, alignItems: "baseline", marginBottom: 12 }}>
            <span style={{ fontSize: 42, fontWeight: 800, color: "#d946ef" }}>{ramPct.toFixed(1)}</span>
            <span style={{ fontSize: 18, color: "#9ca3af" }}>%</span>
          </div>
          <div style={{ marginBottom: 12 }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6, fontSize: 12, color: "#9ca3af" }}>
              <span>Used</span>
              <span style={{ color: "#e0e7ff", fontWeight: 600 }}>{data.ram.used.toFixed(1)} GB</span>
            </div>
            <MiniBar value={data.ram.used} max={data.ram.total} color={ramColor} />
          </div>
          <Sparkline data={data.ram.history} color={ramColor} height={40} />
        </div>

        {/* NETWORK CARD */}
        <div className="glass-card" style={glassCard()}>
          <div style={{ marginBottom: 20 }}>
            <div style={{ fontSize: 12, color: "#9ca3af", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.5px" }}>
              Network
            </div>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 16 }}>
            <div>
              <div style={{ color: "#00f5ff", fontSize: 20, fontWeight: 700, marginBottom: 2 }}>
                ↓ {(data.net.download ?? 0).toFixed(2)} MB/s
              </div>
              <div style={{ fontSize: 11, color: "#6b7280" }}>Download</div>
            </div>
            <div>
              <div style={{ color: "#d946ef", fontSize: 20, fontWeight: 700, marginBottom: 2 }}>
                ↑ {(data.net.upload ?? 0).toFixed(2)} MB/s
              </div>
              <div style={{ fontSize: 11, color: "#6b7280" }}>Upload</div>
            </div>
          </div>
          <Sparkline data={data.net.history} color="#00f5ff" height={40} />
        </div>
      </div>

      {/* ROW 2: INSIGHTS + STORAGE */}
      <div
        className="insights-grid"
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: 20,
          marginBottom: 24,
        }}
      >
        {/* SYSTEM INSIGHTS CARD */}
        <div className="glass-card" style={glassCard()}>
          <div style={{ marginBottom: 20 }}>
            <div style={{ fontSize: 12, color: "#9ca3af", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.5px" }}>
              System Insights
            </div>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
            {/* Top CPU */}
            <div
              style={{
                padding: 12,
                background: "rgba(0, 245, 255, 0.05)",
                border: "1px solid rgba(0, 245, 255, 0.1)",
                borderRadius: 12,
              }}
            >
              <div style={{ fontSize: 11, color: "#6b7280", fontWeight: 600, marginBottom: 6 }}>
                Top CPU Process
              </div>
              <div style={{ fontSize: 13, color: "#00f5ff", fontWeight: 700, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", marginBottom: 4 }}>
                {topProcess ? topProcess.name : "—"}
              </div>
              <div style={{ fontSize: 12, color: "#9ca3af", fontWeight: 500 }}>
                {topProcess ? `${topProcess.cpu.toFixed(1)}%` : "—"}
              </div>
            </div>

            {/* Top Memory */}
            <div
              style={{
                padding: 12,
                background: "rgba(217, 70, 239, 0.05)",
                border: "1px solid rgba(217, 70, 239, 0.1)",
                borderRadius: 12,
              }}
            >
              <div style={{ fontSize: 11, color: "#6b7280", fontWeight: 600, marginBottom: 6 }}>
                Top Memory Process
              </div>
              <div style={{ fontSize: 13, color: "#d946ef", fontWeight: 700, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", marginBottom: 4 }}>
                {topMemoryProcess ? topMemoryProcess.name : "—"}
              </div>
              <div style={{ fontSize: 12, color: "#9ca3af", fontWeight: 500 }}>
                {topMemoryProcess ? `${topMemoryProcess.memory.toFixed(0)} MB` : "—"}
              </div>
            </div>

            {/* CPU Status */}
            <div
              style={{
                padding: 12,
                background: "rgba(255, 77, 77, 0.05)",
                border: "1px solid rgba(255, 77, 77, 0.1)",
                borderRadius: 12,
              }}
            >
              <div style={{ fontSize: 11, color: "#6b7280", fontWeight: 600, marginBottom: 6 }}>
                CPU Status
              </div>
              <div style={{ fontSize: 13, fontWeight: 700, color: cpuColor, marginBottom: 2 }}>
                {cpuStatus}
              </div>
              <div style={{ fontSize: 12, color: "#9ca3af", fontWeight: 500 }}>
                {data.cpu.usage.toFixed(1)}%
              </div>
            </div>

            {/* RAM Status */}
            <div
              style={{
                padding: 12,
                background: "rgba(217, 70, 239, 0.05)",
                border: "1px solid rgba(217, 70, 239, 0.1)",
                borderRadius: 12,
              }}
            >
              <div style={{ fontSize: 11, color: "#6b7280", fontWeight: 600, marginBottom: 6 }}>
                Memory Status
              </div>
              <div style={{ fontSize: 13, fontWeight: 700, color: ramColor, marginBottom: 2 }}>
                {ramStatus}
              </div>
              <div style={{ fontSize: 12, color: "#9ca3af", fontWeight: 500 }}>
                {ramPct.toFixed(1)}%
              </div>
            </div>
          </div>
        </div>

        {/* STORAGE MONITOR CARD */}
        <div className="glass-card" style={glassCard()}>
          <div style={{ marginBottom: 20 }}>
            <div style={{ fontSize: 12, color: "#9ca3af", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.5px" }}>
              Storage Monitor
            </div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
            {data.disk.map((disk, idx) => {
              const pct = (disk.used / disk.total) * 100;
              const diskColor = pct > 90 ? "#ff4d4d" : pct > 70 ? "#d946ef" : "#00f5ff";
              return (
                <div key={idx} style={{ padding: 16, background: "rgba(255, 255, 255, 0.05)", borderRadius: 18 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, marginBottom: 12 }}>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: 13, color: "#e0e7ff", fontWeight: 700, marginBottom: 6 }}>{disk.label}</div>
                      <div style={{ fontSize: 12, color: "#9ca3af" }}>
                        {formatBytes(disk.used)} used of {formatBytes(disk.total)}
                      </div>
                    </div>
                    <div style={{ fontSize: 18, fontWeight: 800, color: diskColor }}>
                      {disk.percent.toFixed(0)}%
                    </div>
                  </div>
                  <MiniBar value={disk.used} max={disk.total} color={diskColor} />
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 12, marginTop: 14, fontSize: 12, color: "#9ca3af" }}>
                    <div>
                      <div style={{ color: "#6b7280", marginBottom: 4 }}>Used</div>
                      <div style={{ color: "#e0e7ff", fontWeight: 600 }}>{formatBytes(disk.used)}</div>
                    </div>
                    <div>
                      <div style={{ color: "#6b7280", marginBottom: 4 }}>Free</div>
                      <div style={{ color: "#e0e7ff", fontWeight: 600 }}>{formatBytes(disk.free)}</div>
                    </div>
                    <div>
                      <div style={{ color: "#6b7280", marginBottom: 4 }}>Total</div>
                      <div style={{ color: "#e0e7ff", fontWeight: 600 }}>{formatBytes(disk.total)}</div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* HISTORICAL ANALYTICS DASHBOARD */}
      <div
        className="glass-card"
        style={glassCard({ marginBottom: 24, padding: "28px" })}
      >
        <div style={{ marginBottom: 18, display: "flex", justifyContent: "space-between", gap: 18, flexWrap: "wrap", alignItems: "center" }}>
          <div>
            <div style={{ fontSize: 12, color: "#9ca3af", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.5px" }}>
              Historical Analytics
            </div>
            <h2 style={{ margin: "8px 0 0", fontSize: 20, fontWeight: 800, color: "#e0e7ff" }}>
              CPU & Memory History
            </h2>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 12, width: "100%", maxWidth: 760 }}>
            <div style={{ padding: 16, background: "rgba(255, 255, 255, 0.05)", borderRadius: 16 }}>
              <div style={{ fontSize: 11, color: "#6b7280", fontWeight: 600, marginBottom: 8 }}>Average CPU</div>
              <div style={{ color: "#00f5ff", fontSize: 22, fontWeight: 800 }}>{averageCpu.toFixed(1)}%</div>
            </div>
            <div style={{ padding: 16, background: "rgba(255, 255, 255, 0.05)", borderRadius: 16 }}>
              <div style={{ fontSize: 11, color: "#6b7280", fontWeight: 600, marginBottom: 8 }}>Peak CPU</div>
              <div style={{ color: "#d946ef", fontSize: 22, fontWeight: 800 }}>{peakCpu.toFixed(1)}%</div>
            </div>
            <div style={{ padding: 16, background: "rgba(255, 255, 255, 0.05)", borderRadius: 16 }}>
              <div style={{ fontSize: 11, color: "#6b7280", fontWeight: 600, marginBottom: 8 }}>Average RAM</div>
              <div style={{ color: "#00f5ff", fontSize: 22, fontWeight: 800 }}>{averageRam.toFixed(1)}%</div>
            </div>
            <div style={{ padding: 16, background: "rgba(255, 255, 255, 0.05)", borderRadius: 16 }}>
              <div style={{ fontSize: 11, color: "#6b7280", fontWeight: 600, marginBottom: 8 }}>Peak RAM</div>
              <div style={{ color: "#d946ef", fontSize: 22, fontWeight: 800 }}>{peakRam.toFixed(1)}%</div>
            </div>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap", marginBottom: 18 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, color: "#00f5ff", fontSize: 12 }}>
            <span style={{ width: 10, height: 10, borderRadius: "50%", background: "#00f5ff" }} />
            CPU Usage
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8, color: "#d946ef", fontSize: 12 }}>
            <span style={{ width: 10, height: 10, borderRadius: "50%", background: "#d946ef" }} />
            RAM Usage
          </div>
        </div>
        <AnalyticsLineChart cpuData={cpuHistory} ramData={ramHistory} />
      </div>

      {/* AI OPTIMIZATION ADVISOR - PREMIUM CARD */}
      <div
        className="glass-card"
        style={glassCard({
          marginBottom: 24,
          border: `2px solid ${severityColors.border}`,
          background: severityColors.accent,
        })}
      >
        <div
          style={{
            display: "flex",
            alignItems: "flex-start",
            gap: 16,
          }}
        >
          <div
            style={{
              fontSize: 28,
              minWidth: 40,
            }}
          >
            💡
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ marginBottom: 8 }}>
              <div
                style={{
                  display: "inline-block",
                  fontSize: 11,
                  fontWeight: 700,
                  color: severityColors.text,
                  textTransform: "uppercase",
                  letterSpacing: "0.5px",
                  padding: "4px 8px",
                  background: `rgba(${severityColors.text === "#ff4d4d" ? "255, 77, 77" : severityColors.text === "#d946ef" ? "217, 70, 239" : "0, 245, 255"}, 0.15)`,
                  borderRadius: 4,
                }}
              >
                AI Optimization Advisor
              </div>
            </div>
            <h3
              style={{
                margin: "8px 0",
                fontSize: 16,
                fontWeight: 700,
                color: "#e0e7ff",
              }}
            >
              {suggestion.severity === "CRITICAL"
                ? "System Optimization Required"
                : suggestion.severity === "WARNING"
                ? "Optimization Recommended"
                : "System Running Optimally"}
            </h3>
            <p
              style={{
                margin: "8px 0 0 0",
                fontSize: 14,
                lineHeight: 1.6,
                color: "#c7d2e0",
              }}
            >
              {suggestion.message}
            </p>
          </div>
        </div>
      </div>

      {/* PROCESS TABLE */}
      <div className="glass-card" style={glassCard()}>
        <div style={{ marginBottom: 20 }}>
          <h2
            style={{
              margin: 0,
              fontSize: 16,
              fontWeight: 700,
              color: "#00f5ff",
              textTransform: "uppercase",
              letterSpacing: "0.5px",
            }}
          >
            Top Running Processes
          </h2>
        </div>

        <input
          type="text"
          placeholder="Search processes..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{
            width: "100%",
            padding: "12px 16px",
            marginBottom: "20px",
            background: "rgba(15, 21, 53, 0.8)",
            color: "#e0e7ff",
            border: "1px solid rgba(255, 255, 255, 0.1)",
            borderRadius: "10px",
            outline: "none",
            fontSize: "14px",
            fontFamily: "'Inter', sans-serif",
            transition: "all 0.2s ease",
          }}
        />

        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead>
              <tr style={{ borderBottom: "1px solid rgba(255, 255, 255, 0.1)" }}>
                <th style={{ textAlign: "left", padding: "12px 0", color: "#00f5ff", fontWeight: 700, fontSize: 12, textTransform: "uppercase" }}>
                  PID
                </th>
                <th style={{ textAlign: "left", padding: "12px 16px", color: "#00f5ff", fontWeight: 700, fontSize: 12, textTransform: "uppercase" }}>
                  Process Name
                </th>
                <th style={{ textAlign: "left", padding: "12px 16px", color: "#00f5ff", fontWeight: 700, fontSize: 12, textTransform: "uppercase" }}>
                  CPU %
                </th>
                <th style={{ textAlign: "left", padding: "12px 16px", color: "#00f5ff", fontWeight: 700, fontSize: 12, textTransform: "uppercase" }}>
                  Memory (MB)
                </th>
                <th style={{ textAlign: "left", padding: "12px 16px", color: "#00f5ff", fontWeight: 700, fontSize: 12, textTransform: "uppercase" }}>
                  Action
                </th>
              </tr>
            </thead>
            <tbody>
              {processes
                .filter(
                  (proc) =>
                    proc.name !== "System Idle Process" &&
                    proc.name.toLowerCase().includes(search.toLowerCase())
                )
                .slice(0, 15)
                .map((proc, index) => (
                  <tr
                    key={index}
                    style={{
                      borderBottom: "1px solid rgba(255, 255, 255, 0.05)",
                      transition: "background 0.2s ease",
                    }}
                  >
                    <td style={{ padding: "12px 0", color: "#00f5ff", fontWeight: 600 }}>
                      {proc.pid}
                    </td>
                    <td style={{ padding: "12px 16px", color: "#e0e7ff", fontWeight: 500 }}>
                      {proc.name}
                      {topProcess && proc.pid === topProcess.pid && (
                        <span
                          style={{
                            marginLeft: "8px",
                            color: "#fbbf24",
                            fontWeight: 700,
                          }}
                        >
                          ⭐
                        </span>
                      )}
                    </td>
                    <td
                      style={{
                        padding: "12px 16px",
                        color: proc.cpu > 80 ? "#ff4d4d" : "#00f5ff",
                        fontWeight: 600,
                      }}
                    >
                      {proc.cpu}%
                    </td>
                    <td style={{ padding: "12px 16px", color: "#d946ef", fontWeight: 600 }}>
                      {proc.memory} MB
                    </td>
                    <td style={{ padding: "12px 16px" }}>
                      <button
                        className="action-button"
                        type="button"
                        disabled={isProtectedProcess(proc.name)}
                        title={isProtectedProcess(proc.name) ? "Protected System Process" : "Terminate selected process"}
                        onClick={() => openTerminateModal(proc)}
                      >
                        {isProtectedProcess(proc.name) ? "Protected" : "End Process"}
                      </button>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>

        <div style={{ marginTop: 16, fontSize: 12, color: "#6b7280", textAlign: "center" }}>
          Showing top 15 processes
        </div>
      </div>

      {isModalOpen && selectedProcess && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap" }}>
              <div>
                <div style={{ fontSize: 12, color: "#9ca3af", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.5px" }}>
                  Confirm Termination
                </div>
                <h3 style={{ margin: "10px 0 0", fontSize: 22, fontWeight: 800, color: "#ffffff" }}>
                  End process safely
                </h3>
              </div>
              <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 8 }}>
                <div style={{ color: "#ff4d4d", fontWeight: 700, fontSize: 14 }}>
                  PID {selectedProcess.pid}
                </div>
                <div
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    padding: "6px 12px",
                    borderRadius: 999,
                    fontSize: 11,
                    fontWeight: 700,
                    color: getRiskBadge(selectedProcess.name).color,
                    background: getRiskBadge(selectedProcess.name).background,
                    textTransform: "uppercase",
                    letterSpacing: "0.5px",
                  }}
                >
                  {getRiskBadge(selectedProcess.name).label}
                </div>
              </div>
            </div>
            <div style={{ marginTop: 20, color: "#c7d2e0", fontSize: 14, lineHeight: 1.7 }}>
              You are about to terminate the following process. This action will stop the process and may affect open applications.
            </div>
            <div style={{ marginTop: 22, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
              <div style={{ padding: 16, background: "rgba(255, 255, 255, 0.05)", borderRadius: 16 }}>
                <div style={{ fontSize: 11, color: "#9ca3af", fontWeight: 600, marginBottom: 6 }}>Process Name</div>
                <div style={{ fontSize: 15, fontWeight: 700, color: "#e0e7ff" }}>{selectedProcess.name}</div>
              </div>
              <div style={{ padding: 16, background: "rgba(255, 255, 255, 0.05)", borderRadius: 16 }}>
                <div style={{ fontSize: 11, color: "#9ca3af", fontWeight: 600, marginBottom: 6 }}>CPU Usage</div>
                <div style={{ fontSize: 15, fontWeight: 700, color: selectedProcess.cpu > 80 ? "#ff4d4d" : "#00f5ff" }}>
                  {selectedProcess.cpu}%
                </div>
              </div>
            </div>
            <div style={{ marginTop: 28, display: "flex", justifyContent: "flex-end", gap: 12, flexWrap: "wrap" }}>
              <button
                type="button"
                className="modal-button"
                style={{ background: "rgba(255, 255, 255, 0.08)", color: "#c7d2e0" }}
                onClick={closeModal}
              >
                Cancel
              </button>
              <button
                type="button"
                className="modal-button"
                style={{ background: "linear-gradient(135deg, #ff3b5c, #ff1d2d)", color: "#ffffff" }}
                onClick={confirmTermination}
                disabled={isTerminating || isProtectedProcess(selectedProcess.name)}
                title={isProtectedProcess(selectedProcess.name) ? "This process is protected and cannot be terminated." : "Terminate process now"}
              >
                {isTerminating ? (
                  <><span className="spinner" /> Terminating...</>
                ) : (
                  "Confirm Termination"
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {toast.open && (
        <div className={`toast ${toast.type}`}>
          {toast.message}
        </div>
      )}

      {/* FOOTER */}
      <div
        style={{
          marginTop: 32,
          paddingTop: 20,
          borderTop: "1px solid rgba(255, 255, 255, 0.05)",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          fontSize: 12,
          color: "#6b7280",
        }}
      >
        <div>Live Process Monitor • Real-time Analytics</div>
        <div>Last updated: {new Date().toLocaleTimeString()}</div>
      </div>
    </div>
  );
}