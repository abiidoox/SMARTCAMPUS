"""Local development runtime for the fixed Smart Campus simulator command."""

import os
import signal
import subprocess
import sys
from pathlib import Path


_process: subprocess.Popen | None = None


def status() -> dict[str, object]:
    running = _process is not None and _process.poll() is None
    return {
        "running": running,
        "pid": _process.pid if running else None,
        "interval_seconds": int(os.environ.get("SIMULATOR_INTERVAL", "5")),
        "sensor_count": 5,
    }


def start() -> dict[str, object]:
    global _process
    if _process is None or _process.poll() is not None:
        root = Path(os.environ.get("SIMULATOR_PATH", "/simulator"))
        environment = {
            **os.environ,
            "MQTT_HOST": os.environ.get("SIMULATOR_MQTT_HOST", "mqtt"),
            "MQTT_PORT": os.environ.get("SIMULATOR_MQTT_PORT", "1883"),
        }
        _process = subprocess.Popen(
            [sys.executable, str(root / "simulator.py")],
            cwd=root,
            env=environment,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
            start_new_session=True,
        )
    return status()


def stop() -> dict[str, object]:
    global _process
    if _process is not None and _process.poll() is None:
        os.killpg(_process.pid, signal.SIGTERM)
        _process.wait(timeout=5)
    _process = None
    return status()
