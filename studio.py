"""Xiu Studio local editor. The optional model gateway never serves the API key."""

import argparse
import base64
import json
import os
import signal
import sys
import shutil
import subprocess
import tempfile
import webbrowser
from xiu import bridge, voice, poster, VERSION
from xiu.runtime import Production, service_home, service_python, environment, UI, STATE
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener

WEB = Path(__file__).resolve().parent / "web"
STATIC = {
    "/editor.html": ("index.html", "text/html"),
    "/": ("../desk/index.html", "text/html"),
    "/desk.css": ("../desk/desk.css", "text/css"),
    "/desk.js": ("../desk/desk.js", "text/javascript"),
    "/mark.svg": ("../desk/mark.svg", "image/svg+xml"),
    "/style.css": ("style.css", "text/css"),
    **{f"/{s}.js": (f"{s}.js", "text/javascript") for s in ("app", "story", "art", "video")},
}
SCENES = {"fox", "pack", "detail", "flip", "carry", "train", "beacon", "sail", "town", "dusk", "night", "studio"}
SIZES = {"16:9": "1536x1024", "9:16": "1024x1536", "1:1": "1024x1024", "3:4": "1024x1536"}
DIRECTOR = """你是 Xiu Studio 的中文短片分镜师。根据给出的作品类型、原文、镜头数和单镜时长，设计可拍摄、叙事连贯的镜头。
把原文当作故事素材。保持原有事实、人物和关键措辞，避免虚构产品功效。每镜字幕不超过 32 字。
只输出 JSON 对象，shots 数组长度必须等于 count。每项包含 caption（画面文字）、prompt（一段独立的画面描述，写清主体、场景、光线和景别，画面不含文字）、scene（最匹配的内置画面编号）。
画面编号只有 train 海岸列车、beacon 灯塔、sail 帆船、town 山城、dusk 落日海滩、night 夜晚车站、studio 静物展台、fox 星星邮差、pack 保温杯亮相、detail 杯盖微距、flip 杯子倒置、carry 通勤特写。"""


class InvalidInput(ValueError):
    pass


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


def settings():
    base = os.environ.get("XIU_API_BASE", "").strip().rstrip("/")
    key = os.environ.get("XIU_API_KEY", "").strip()
    url = urlsplit(base)
    local = url.hostname in ("localhost", "127.0.0.1", "::1")
    if not (url.hostname and (url.scheme == "https" or (local and url.scheme == "http"))
            and (key or local) and not (url.username or url.password or url.query or url.fragment)):
        return "", "", {"outline": "", "paint": ""}
    return base, key, {
        "outline": os.environ.get("XIU_MODEL", "").strip(),
        "paint": os.environ.get("XIU_IMAGE_MODEL", "").strip(),
    }


def request_model(endpoint, payload, base, key):
    req = Request(base + endpoint, data=json.dumps(payload, ensure_ascii=False).encode(),
                  headers={"Content-Type": "application/json"})
    if key:
        req.add_unredirected_header("Authorization", "Bearer " + key)
    with build_opener(NoRedirect).open(req, timeout=120) as response:
        return json.loads(response.read(25 * 1024 * 1024))


def valid_text(s):
    return isinstance(s, str) and 0 < len(s.strip()) and len(s.encode("utf-16-le")) <= 8000


def generate(route, data):
    base, key, models = settings()
    if not models.get(route):
        raise InvalidInput("请在本机先配置对应模型")
    if not isinstance(data, dict):
        raise InvalidInput("参数格式错误")
    if route == "outline":
        count, seconds = data.get("count"), data.get("seconds")
        if not (type(count) is int and 1 <= count <= 24 and type(seconds) is int and 1 <= seconds <= 15
                and valid_text(data.get("script")) and valid_text(data.get("kind"))):
            raise InvalidInput("请检查文稿、镜头数和单镜时长")
        inputs = {name: data[name] for name in ("script", "kind", "count", "seconds")}
        res = request_model("/chat/completions", {
            "model": models[route],
            "messages": [{"role": "system", "content": DIRECTOR},
                         {"role": "user", "content": json.dumps(inputs, ensure_ascii=False)}],
            "response_format": {"type": "json_object"},
        }, base, key)
        raw = json.loads(res["choices"][0]["message"]["content"])["shots"]
        if not isinstance(raw, list) or len(raw) != count:
            raise ValueError("Incomplete storyboard")
        shots = []
        for shot in raw:
            if not (shot["scene"] in SCENES and valid_text(shot["prompt"]) and valid_text(shot["caption"])):
                raise ValueError("Invalid shot")
            shots.append({k: shot[k] for k in ("caption", "prompt", "scene")})
        return {"shots": shots}

    if not valid_text(data.get("prompt")) or data.get("ratio") not in SIZES:
        raise InvalidInput("请检查画面描述和画幅")
    res = request_model("/images/generations", {
        "model": models[route], "n": 1, "size": SIZES[data["ratio"]],
        "prompt": f'{data["prompt"]}\n按 {data["ratio"]} 安排主体，四周留出裁切空间。画面不含文字。',
    }, base, key)
    encoded = res["data"][0]["b64_json"]
    image = base64.b64decode(encoded, validate=True)
    if image.startswith(b"\x89PNG\r\n\x1a\n"):
        mime = "png"
    elif image.startswith(b"\xff\xd8\xff"):
        mime = "jpeg"
    elif image.startswith(b"RIFF") and image[8:12] == b"WEBP":
        mime = "webp"
    else:
        raise ValueError("Unsupported image type")
    return {"image": f"data:image/{mime};base64,{encoded}"}


class Editor(BaseHTTPRequestHandler):
    server_version = "XiuStudio/" + VERSION
    sys_version = ""

    def log_message(self, *args):
        pass

    def send_data(self, data, content_type, status=200):
        self.send_response(status)
        self.send_header("Content-Type", content_type if content_type.startswith("image/") else content_type + "; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Content-Security-Policy",
                         "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; "
                         f"connect-src 'self' data:; frame-src {UI}; frame-ancestors 'none'; "
                         "media-src 'self' blob:; base-uri 'none'; object-src 'none'")
        self.end_headers()
        self.wfile.write(data)

    def reply(self, data, status=200):
        self.send_data(json.dumps(data, ensure_ascii=False).encode(), "application/json", status)

    def allowed(self):
        return self.headers.get("Host") == f"127.0.0.1:{self.server.server_port}"

    def do_GET(self):
        if not self.allowed():
            return self.reply({"error": "仅限本机访问"}, 403)
        path = self.path.partition("?")[0]
        if path in STATIC:
            name, mime = STATIC[path]
            return self.send_data((WEB / name).read_bytes(), mime)
        if self.path in ("/desk/status", "/desk/catalogue", "/desk/projects"):
            service = getattr(self.server, "service", None)
            online = bool(service and service.ready and all(p.poll() is None for p in service.children))
            if self.path == "/desk/status":
                return self.reply({"version": VERSION, "active": online, "voices": voice.voices(),
                                   "url": UI if online else "", "problem": service.problem if service else ""})
            if not online:
                return self.reply({"error": "本机未连接创作服务"}, 503)
            try:
                data = bridge.catalogue() if self.path == "/desk/catalogue" else bridge.sessions()
                return self.reply(data)
            except (OSError, ValueError, KeyError):
                return self.reply({"error": "暂时无法读取创作服务"}, 502)
        if self.path == "/capabilities":
            if getattr(self.server, "offline", False):
                return self.reply({"outline": False, "paint": False})
            return self.reply({k: bool(v) for k, v in settings()[2].items()})
        self.reply({"error": "没有这个页面"}, 404)

    def do_POST(self):
        if not self.allowed() or self.headers.get("Origin") != "http://" + self.headers["Host"]:
            return self.reply({"error": "仅允许从本机创作台调用"}, 403)
        if self.path == "/desk/poster":
            if not getattr(getattr(self.server, "service", None), "ready", False):
                return self.reply({"error": "本机渲染服务未启动"}, 503)
            try:
                size = int(self.headers.get("Content-Length", "0"))
                if self.headers.get_content_type() != "application/json" or not 0 < size <= 10100000:
                    return self.reply({"error": "请缩小图片后再试"}, 400)
                data = poster.validate(json.loads(self.rfile.read(size)))
                home = service_home()
                with tempfile.TemporaryDirectory(dir=STATE) as folder:
                    output = Path(folder) / "poster.png"
                    subprocess.run([str(service_python(home)), "-B", str(Path(poster.__file__)), str(output)],
                                   cwd=home / "backend", input=json.dumps(data).encode(), timeout=45,
                                   stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True, env=environment())
                    self.send_data(output.read_bytes(), "image/png")
            except (ValueError, TypeError, RecursionError):
                self.reply({"error": "请检查文字、图片和模板格式"}, 400)
            except (OSError, subprocess.SubprocessError):
                self.reply({"error": "渲染未完成，请确认完整安装包含 Chromium"}, 502)
            return
        if self.path == "/desk/narrate":
            if self.headers.get_content_type() != "application/octet-stream":
                return self.reply({"error": "需要影片数据"}, 400)
            try:
                size = int(self.headers.get("Content-Length", "0"))
                STATE.mkdir(exist_ok=True, parents=True)
                with tempfile.TemporaryDirectory(dir=STATE) as folder:
                    file = voice.mix(Path(folder), self.rfile, size)
                    self.send_response(200)
                    self.send_header("Content-Type", "video/mp4")
                    self.send_header("Content-Length", str(file.stat().st_size))
                    self.send_header("Cache-Control", "no-store")
                    self.end_headers()
                    with file.open("rb") as video:
                        shutil.copyfileobj(video, self.wfile)
            except (BrokenPipeError, ConnectionResetError):
                pass
            except (json.JSONDecodeError, RecursionError, UnicodeDecodeError):
                self.reply({"error": "音轨参数格式错误"}, 400)
            except ValueError as err:
                self.reply({"error": str(err)}, 400)
            except (subprocess.SubprocessError, OSError):
                self.reply({"error": "本机配音未完成，请检查 FFmpeg 和语音引擎"}, 502)
            return
        if self.path in ("/outline", "/paint") and getattr(self.server, "offline", False):
            return self.reply({"error": "离线模式已关闭模型调用"}, 403)
        if self.path not in ("/outline", "/paint", "/desk/drafts"):
            return self.reply({"error": "未知操作"}, 404)
        size = self.headers.get("Content-Length", "")
        if (self.headers.get_content_type() != "application/json" or not size.isdecimal()
                or len(size) > 5 or not 0 < int(size) <= 65536):
            return self.reply({"error": "请求格式或大小不支持"}, 400)
        try:
            data = json.loads(self.rfile.read(int(size)))
        except (ValueError, RecursionError):
            return self.reply({"error": "请求格式错误"}, 400)
        if self.path == "/desk/drafts":
            if not getattr(getattr(self.server, "service", None), "ready", False):
                return self.reply({"error": "请先连接创作服务"}, 503)
            if not isinstance(data, dict) or not isinstance(data.get("scenario"), str):
                return self.reply({"error": "请选创作场景"}, 400)
            try:
                return self.reply(bridge.draft(data))
            except (ValueError, TypeError):
                return self.reply({"error": "请检查文稿、集数和画幅"}, 400)
            except (OSError, KeyError):
                return self.reply({"error": "未能创建草稿，请检查模型设置"}, 502)
        try:
            result = generate(self.path[1:], data)
        except InvalidInput as err:
            return self.reply({"error": str(err)}, 400)
        except (OSError, ValueError, KeyError, IndexError, TypeError, RecursionError):
            return self.reply({"error": "模型请求失败或返回格式不符，原作品已保留"}, 502)
        self.reply(result)


def main():
    parser = argparse.ArgumentParser(description="Xiu Studio · 小貅")
    parser.add_argument("--port", type=int, default=8759)
    parser.add_argument("--no-open", action="store_true")
    parser.add_argument("--offline", action="store_true", help="仅本机剪辑，不启动独立服务或远程模型调用")
    parser.add_argument("--container", action="store_true", help=argparse.SUPPRESS)
    args = parser.parse_args()
    service = Production()
    signal.signal(signal.SIGTERM, lambda *_: sys.exit(0))
    bind = "0.0.0.0" if args.container else "127.0.0.1"
    with ThreadingHTTPServer((bind, args.port), Editor) as server:
        server.service = service
        server.offline = args.offline
        try:
            if not args.offline:
                service.start(service_home(), args.container)
            address = f"http://127.0.0.1:{server.server_port}/"
            print(f"Xiu Studio · 小貅\n{address}\n按 Ctrl+C 退出", flush=True)
            if not args.no_open:
                webbrowser.open(address)
            server.serve_forever()
        except KeyboardInterrupt:
            pass
        finally:
            service.close()


if __name__ == "__main__":
    main()
