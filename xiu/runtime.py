"""Run the separately installed production service on loopback only."""
import json
import os
from pathlib import Path
import shutil
import signal
import socket
import subprocess
import sys
import time
from urllib.request import build_opener, ProxyHandler

ROOT = Path(__file__).resolve().parents[1]
STATE = Path(os.environ.get("XIU_HOME") or ROOT / ".xiu").resolve()
LINK = STATE / "service.json"
API_PORT = 8878
UI_PORT = int(os.environ.get("XIU_UI_PORT", "8879"))
API = f"http://127.0.0.1:{API_PORT}"
UI = f"http://127.0.0.1:{UI_PORT}"
BRAND = "Xiu Studio"
TAGLINE = "小貅 · 从一句灵感到短片与海报"
REPOSITORY_ID = 1447176355
REVISION = "3f0fe2ffdb855d5b7c6187eb1bfa452f2ad46ca4"
LOCAL = build_opener(ProxyHandler({}))


def service_home():
    if os.environ.get("XIU_ENGINE_HOME"):
        return Path(os.environ["XIU_ENGINE_HOME"]).resolve()
    if LINK.is_file():
        return Path(json.loads(LINK.read_text(encoding="utf-8"))["directory"]).resolve()
    return None


def service_python(home):
    return home / "backend" / ".venv" / ("Scripts/python.exe" if os.name == "nt" else "bin/python")


def ffmpeg():
    binary = shutil.which("ffmpeg")
    if binary:
        return binary
    try:
        import imageio_ffmpeg
        return imageio_ffmpeg.get_ffmpeg_exe()
    except (ImportError, RuntimeError):
        return None


def environment():
    env = os.environ.copy()
    env.update({
        "SFA_APP_NAME": BRAND, "SFA_APP_TAGLINE": TAGLINE, "SFA_HOST": "127.0.0.1",
        "SFA_PORT": str(API_PORT), "SFA_CORS_ORIGINS": UI,
        "NEXT_PUBLIC_APP_NAME": BRAND, "NEXT_PUBLIC_APP_TAGLINE": TAGLINE,
        "BACKEND_API_URL": API, "NEXT_TELEMETRY_DISABLED": "1", "PYTHONDONTWRITEBYTECODE": "1",
    })
    return env


def media_path(env):
    if shutil.which("ffmpeg"):
        return
    binary = ffmpeg()
    if not binary:
        return
    folder = STATE / "bin"
    folder.mkdir(exist_ok=True, parents=True)
    dest = folder / ("ffmpeg.exe" if os.name == "nt" else "ffmpeg")
    if not dest.exists() or (dest.is_symlink() and dest.resolve() != Path(binary).resolve()):
        if dest.is_symlink():
            dest.unlink()
        if os.name == "nt":
            shutil.copyfile(binary, dest)
        else:
            dest.symlink_to(Path(binary).resolve())
    env["PATH"] = str(folder) + os.pathsep + env.get("PATH", "")


class Production:
    def __init__(self):
        self.children = []
        self.problem = ""
        self.ready = False

    def start(self, home, container=False):
        if not home:
            self.problem = "未连接独立服务"
            return
        try:
            self.launch(home, container)
            self.ready = True
        except (OSError, RuntimeError) as exc:
            self.close()
            self.problem = str(exc)
            print("创作服务未启动。", self.problem, file=sys.stderr)

    def launch(self, home, container):
        node = shutil.which("node")
        app = home / "frontend"
        cli = app / "node_modules" / "next" / "dist" / "bin" / "next"
        if not node or not cli.is_file() or not (app / ".next/BUILD_ID").is_file() or not service_python(home).is_file():
            raise RuntimeError("先运行 python3 setup_studio.py --full 安装独立服务")
        if not (home / "LICENSE").is_file():
            raise RuntimeError("独立服务的安装不完整，请从原始发行包恢复")
        for port in (API_PORT, UI_PORT):
            with socket.socket() as sock:
                if sock.connect_ex(("127.0.0.1", port)) == 0:
                    raise RuntimeError(f"本机端口 {port} 正在使用，请关闭重复的创作台")
        STATE.mkdir(exist_ok=True, parents=True)
        env = environment()
        media_path(env)
        commands = [
            (home / "backend", [str(service_python(home)), "-B", str(ROOT / "xiu" / "engine_host.py")]),
            (app, [node, str(cli), "start", "--hostname", "0.0.0.0" if container else "127.0.0.1", "--port", str(UI_PORT)]),
        ]
        for cwd, args in commands:
            self.children.append(subprocess.Popen(
                args, cwd=cwd, env=env, stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL, start_new_session=os.name != "nt"))
        for address in [API + "/api/health", UI + "/"]:
            deadline = time.monotonic() + 45
            while True:
                if any(p.poll() is not None for p in self.children):
                    raise RuntimeError("服务进程已退出，请重新运行完整安装检查依赖")
                try:
                    with LOCAL.open(address, timeout=2) as response:
                        if response.status == 200:
                            break
                except OSError:
                    pass
                if time.monotonic() > deadline:
                    raise RuntimeError("服务尚未就绪，请检查本机端口与依赖")
                time.sleep(0.2)

    def close(self):
        self.ready = False
        for proc in reversed(self.children):
            if proc.poll() is None:
                try:
                    if os.name == "nt":
                        proc.terminate()
                    else:
                        os.killpg(proc.pid, signal.SIGTERM)
                    proc.wait(timeout=6)
                except subprocess.TimeoutExpired:
                    proc.kill()
                    proc.wait()
                except ProcessLookupError:
                    pass
        self.children.clear()
