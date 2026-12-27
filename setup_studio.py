"""Install Xiu Studio and optionally connect a separate, pinned production service."""
import argparse
import json
import os
from pathlib import Path
import shutil
import subprocess
import tempfile
from urllib.request import Request, urlopen

from xiu.runtime import (ROOT, LINK, UI, API, REPOSITORY_ID, REVISION, environment,
                         service_python)


def checkout(home):
    if home == ROOT or ROOT in home.parents or home in ROOT.parents:
        raise SystemExit("请把独立服务安装在 Xiu Studio 仓库之外")
    if not home.exists():
        # Stable GitHub repository ID, followed by an exact commit check.
        req = Request(f"https://api.github.com/repositories/{REPOSITORY_ID}",
                      headers={"Accept": "application/vnd.github+json", "User-Agent": "XiuStudio-installer"})
        with urlopen(req, timeout=30) as response:
            meta = json.load(response)
        url = meta["clone_url"]
        if (meta["id"] != REPOSITORY_ID or meta["name"] != "shortfilm-agent"
                or not url.startswith("https://github.com/")):
            raise SystemExit("仓库身份不匹配")
        print("单独安装 ShortFilm Agent，原始许可见", home / "LICENSE", flush=True)
        home.parent.mkdir(parents=True, exist_ok=True)
        with tempfile.TemporaryDirectory(dir=home.parent) as tmp:
            staging = Path(tmp) / "service"
            subprocess.run(["git", "init", "-q", str(staging)], check=True)
            subprocess.run(["git", "remote", "add", "origin", url], cwd=staging, check=True)
            subprocess.run(["git", "fetch", "--quiet", "--depth=1", "origin", REVISION], cwd=staging, check=True)
            subprocess.run(["git", "checkout", "--quiet", "--detach", REVISION], cwd=staging, check=True)
            staging.rename(home)
    if not (home / ".git").is_dir():
        raise SystemExit("目录已存在且不是服务仓库，用 --engine-dir 指定另一个空闲位置")
    revision = subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=home, text=True).strip()
    if revision != REVISION or not (home / "LICENSE").is_file():
        raise SystemExit("独立服务版本或许可不匹配。为保护已有内容，不会自动覆盖")
    subprocess.run(["git", "diff", "--quiet", "HEAD", "--"], cwd=home, check=True)


def prepare(home, browser=True):
    print("创作服务单独安装在", home, flush=True)
    checkout(home)
    env = environment()
    env.pop("VIRTUAL_ENV", None)
    env.pop("UV_PROJECT_ENVIRONMENT", None)
    backend, frontend = home / "backend", home / "frontend"
    subprocess.run(["uv", "sync", "--frozen", "--no-install-project", "--python", "3.12"],
                   cwd=backend, check=True, env=env)
    if browser:
        subprocess.run([str(service_python(home)), "-m", "playwright", "install", "chromium", "--only-shell"],
                       cwd=backend, env=env, check=True)
    npm = shutil.which("npm")
    subprocess.run([npm, "ci", "--ignore-scripts", "--no-fund", "--no-audit", "--prefer-offline"],
                   cwd=frontend, env=env, check=True)
    subprocess.run([npm, "run", "build"], cwd=frontend, env=env, check=True)
    LINK.parent.mkdir(parents=True, exist_ok=True)
    LINK.write_text(json.dumps({"directory": str(home), "revision": REVISION}), encoding="utf-8")
    print("已连接本机创作服务。", UI, API)


def main():
    parser = argparse.ArgumentParser(description="Xiu Studio · 本机安装")
    parser.add_argument("--full", action="store_true", help="另行安装兼容的 ShortFilm Agent 服务")
    parser.add_argument("--engine-dir", type=Path, default=ROOT.parent / "services" / "shortfilm-agent")
    parser.add_argument("--skip-browser", action="store_true", help="暂不安装模板渲染所需的 Chromium")
    parser.add_argument("--run", action="store_true", help="安装后打开创作台")
    args = parser.parse_args()
    missing = [v for v in (["uv", "git", "node", "npm"] if args.full else ["uv"]) if not shutil.which(v)]
    if missing:
        parser.error("请先安装 " + "、".join(missing))
    py = ROOT / ".venv" / ("Scripts/python.exe" if os.name == "nt" else "bin/python")
    if not py.exists():
        subprocess.run(["uv", "venv", "--python", "3.12", str(ROOT / ".venv")], check=True)
    subprocess.run(["uv", "pip", "install", "--python", str(py), "-r", str(ROOT / "requirements.txt")], check=True)
    if args.full:
        prepare(args.engine_dir.expanduser().resolve(), not args.skip_browser)
    if args.run:
        os.execv(str(py), [str(py), str(ROOT / "studio.py")])
    print("启动命令", str(py), "studio.py")


if __name__ == "__main__":
    main()
