import { useState, useEffect, useMemo, useCallback } from "react";
import axios from "axios";
import { initialState } from "../constants/initialState";

export default function useSystemData(pollInterval = 2000) {
  const [data, setData] = useState(initialState);
  const [processes, setProcesses] = useState([]);

  const fetchSystem = useCallback(async () => {
    try {
      const res = await axios.get("http://127.0.0.1:8000/system");
      setData((prev) => ({
        ...prev,
        cpu: {
          ...prev.cpu,
          usage: res.data.cpu,
          history: [...prev.cpu.history.slice(-59), res.data.cpu],
        },
        ram: {
          ...prev.ram,
          used: (res.data.ram / 100) * prev.ram.total,
          history: [...prev.ram.history.slice(-59), res.data.ram],
        },
        disk: Array.isArray(res.data.disk) ? res.data.disk : prev.disk,
        uptime: res.data.uptime ?? prev.uptime,
        net: {
          ...prev.net,
          download: typeof res.data.network?.download === 'number' ? res.data.network.download : prev.net.download,
          upload: typeof res.data.network?.upload === 'number' ? res.data.network.upload : prev.net.upload,
          history: [...prev.net.history.slice(1), typeof res.data.network?.download === 'number' ? res.data.network.download : prev.net.download],
        },
      }));
    } catch (error) {
      console.log(error);
    }
  }, []);

  const fetchProcesses = useCallback(async () => {
    try {
      const res = await axios.get("http://127.0.0.1:8000/processes");
      setProcesses(res.data);
    } catch (error) {
      console.log(error);
    }
  }, []);

  const refreshData = useCallback(async () => {
    await fetchSystem();
    await fetchProcesses();
  }, [fetchSystem, fetchProcesses]);

  useEffect(() => {
    const load = async () => {
      await fetchSystem();
      await fetchProcesses();
    };

    void load();
    const interval = setInterval(() => {
      void fetchSystem();
      void fetchProcesses();
    }, pollInterval);
    return () => clearInterval(interval);
  }, [fetchSystem, fetchProcesses, pollInterval]);

  const cpuHistory = useMemo(
    () => data.cpu.history.slice(-60),
    [data.cpu.history]
  );

  const ramHistory = useMemo(
    () => data.ram.history.slice(-60),
    [data.ram.history]
  );

  const ramPct = useMemo(
    () => (data.ram.used / data.ram.total) * 100,
    [data.ram.used, data.ram.total]
  );

  const diskPctAvg = useMemo(
    () =>
      data.disk.length
        ? data.disk.reduce((acc, disk) => acc + (disk.used / disk.total) * 100, 0) /
          data.disk.length
        : 0,
    [data.disk]
  );

  const healthScore = useMemo(
    () =>
      Math.max(
        0,
        Math.round(100 - data.cpu.usage * 0.4 - ramPct * 0.4 - diskPctAvg * 0.2)
      ),
    [data.cpu.usage, ramPct, diskPctAvg]
  );

  const suggestion = useMemo(() => {
    const filteredProcesses = processes.filter(p => p.name !== "System Idle Process");
    const topCpuProcess = [...filteredProcesses].sort((a, b) => b.cpu - a.cpu)[0];

    let message = "System performance is healthy. No optimization actions are currently recommended.";
    let severity = "INFO";
    let type = "healthy";

    // AI Smart Optimization Advisor Logic
    // Priority 1: High CPU usage
    if (data.cpu.usage > 80) {
      message = "High CPU usage detected. Consider closing unnecessary applications and checking background processes.";
      severity = "CRITICAL";
      type = "high_cpu";
    }
    // Priority 2: High RAM usage
    else if (ramPct > 80) {
      message = "High memory consumption detected. Closing unused browser tabs and applications may improve performance.";
      severity = "CRITICAL";
      type = "high_ram";
    }
    // Priority 3: Process-specific recommendations
    else if (topCpuProcess && topCpuProcess.cpu > 20) {
      const processName = topCpuProcess.name.toLowerCase();

      if (processName === "chrome.exe") {
        message = "Chrome is consuming significant resources. Consider reducing the number of open tabs.";
        severity = "WARNING";
        type = "chrome_optimization";
      } else if (processName === "code.exe") {
        message = "VS Code is using considerable CPU resources. Check for running extensions or active tasks.";
        severity = "WARNING";
        type = "vscode_optimization";
      } else if (processName === "python.exe") {
        message = "Python workload detected. Verify that scripts or model training tasks are running as expected.";
        severity = "WARNING";
        type = "python_optimization";
      }
    }

    return {
      message,
      severity,
      type,
    };
  }, [data.cpu.usage, ramPct, processes]);

  return {
    data,
    processes,
    cpuHistory,
    ramHistory,
    suggestion,
    healthScore,
    refreshData,
    refreshSystem: fetchSystem,
    refreshProcesses: fetchProcesses,
  };
}
