from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
import psutil
import time

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# store previous network counters to compute speeds
_prev_net_io = psutil.net_io_counters()
_prev_net_time = time.time()

@app.get("/")
def home():
    return {"message": "Backend Running Successfully"}

@app.get("/system")
def get_system_info():
    # uptime in seconds since boot
    boot = psutil.boot_time()
    uptime_seconds = int(time.time() - boot)

    # compute network speed since last call (MB/s)
    global _prev_net_io, _prev_net_time
    now = time.time()
    current_net = psutil.net_io_counters()
    dt = now - _prev_net_time if now - _prev_net_time > 0 else 1

    # bytes per second
    delta_sent = current_net.bytes_sent - _prev_net_io.bytes_sent
    delta_recv = current_net.bytes_recv - _prev_net_io.bytes_recv

    upload_bps = delta_sent / dt
    download_bps = delta_recv / dt

    # MB/s
    upload_mbps = round(upload_bps / (1024 * 1024), 2)
    download_mbps = round(download_bps / (1024 * 1024), 2)

    # update prev
    _prev_net_io = current_net
    _prev_net_time = now

    disk_list = []
    for part in psutil.disk_partitions(all=False):
        try:
            usage = psutil.disk_usage(part.mountpoint)
            total_gb = round(usage.total / (1024 * 1024 * 1024), 1)
            used_gb = round(usage.used / (1024 * 1024 * 1024), 1)
            free_gb = round(usage.free / (1024 * 1024 * 1024), 1)
            disk_list.append({
                "label": part.mountpoint,
                "total": total_gb,
                "used": used_gb,
                "free": free_gb,
                "percent": usage.percent,
            })
        except PermissionError:
            continue

    return {
        "cpu": psutil.cpu_percent(),
        "ram": psutil.virtual_memory().percent,
        "disk": disk_list,
        "uptime": uptime_seconds,
        "network": {
            "download": download_mbps,
            "upload": upload_mbps,
        },
    }

@app.get("/processes")
def get_processes():
    process_list = []

    for proc in psutil.process_iter(['pid', 'name', 'cpu_percent', 'memory_info']):
        try:
            process_list.append({
                "pid": proc.info['pid'],
                "name": proc.info['name'],
                "cpu": proc.info['cpu_percent'],
                "memory": round(proc.info['memory_info'].rss / (1024 * 1024), 2)
            })
        except:
            pass

    process_list = sorted(
        process_list,
        key=lambda x: x["cpu"],
        reverse=True
    )

    return process_list[:10]

def _terminate_process(pid: int):
    protected = {
        "system",
        "svchost.exe",
        "csrss.exe",
        "wininit.exe",
        "services.exe",
        "lsass.exe",
        "dwm.exe",
        "explorer.exe",
    }

    proc = psutil.Process(pid)
    name = (proc.name() or "").strip()
    if name.lower() in protected:
        return JSONResponse(
            status_code=403,
            content={
                "success": False,
                "message": f"{name} is a protected system process and cannot be terminated.",
            },
        )

    proc.terminate()
    try:
        proc.wait(timeout=3)
    except psutil.TimeoutExpired:
        proc.kill()
        proc.wait(timeout=3)

    return {
        "success": True,
        "message": "Process terminated successfully",
    }

@app.post("/kill-process/{pid}")
def kill_process(pid: int):
    try:
        return _terminate_process(pid)
    except psutil.NoSuchProcess:
        return JSONResponse(
            status_code=404,
            content={"success": False, "message": "Process not found."},
        )
    except psutil.AccessDenied:
        return JSONResponse(
            status_code=403,
            content={"success": False, "message": "Access denied. Unable to terminate process."},
        )
    except psutil.ZombieProcess:
        return JSONResponse(
            status_code=400,
            content={"success": False, "message": "Process is already terminated."},
        )
    except Exception as exc:
        return JSONResponse(
            status_code=500,
            content={"success": False, "message": f"Unexpected error: {str(exc)}"},
        )

@app.post("/processes/{pid}/terminate")
def terminate_process(pid: int):
    try:
        return _terminate_process(pid)
    except psutil.NoSuchProcess:
        return JSONResponse(
            status_code=404,
            content={"success": False, "message": "Process not found."},
        )
    except psutil.AccessDenied:
        return JSONResponse(
            status_code=403,
            content={"success": False, "message": "Access denied. Unable to terminate process."},
        )
    except psutil.ZombieProcess:
        return JSONResponse(
            status_code=400,
            content={"success": False, "message": "Process is already terminated."},
        )
    except Exception as exc:
        return JSONResponse(
            status_code=500,
            content={"success": False, "message": f"Unexpected error: {str(exc)}"},
        )

import uvicorn

if __name__ == "__main__":
    uvicorn.run(app, host="127.0.0.1", port=8000)