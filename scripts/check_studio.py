"""Check a running local Xiu Studio without starting a model or touching projects."""
from argparse import ArgumentParser
import json
import struct
from urllib.request import Request, build_opener, ProxyHandler

parser = ArgumentParser()
parser.add_argument("--port", default=8759, type=int)
parser.add_argument("--full", action="store_true", help="require all local production routes")
parser.add_argument("--posters", action="store_true", help="render every template locally")
args = parser.parse_args()
base = f"http://127.0.0.1:{args.port}"
client = build_opener(ProxyHandler({}))


def fetch(url, body=None):
    data = json.dumps(body).encode() if body else None
    headers = {"Origin": base, "Content-Type": "application/json"} if data else {}
    with client.open(Request(url, data=data, headers=headers), timeout=65) as response:
        return response.read()


def require(ok, reason):
    if not ok:
        raise SystemExit(reason)


for path in ("/", "/editor.html?from=desk", "/editor.html?library=1"):
    require(b"Xiu Studio" in fetch(base + path), path)
status = json.loads(fetch(base + "/desk/status"))
print("Xiu Studio", status["version"], "· 本机语音", list(status["voices"]))
if args.full or args.posters:
    require(status["active"], status["problem"] or "请连接完整服务")
    ui = status["url"]
    require(ui.startswith("http://127.0.0.1:"), "独立服务地址应为本机")
    for path in ("/", "/sandbox", "/pipelines/standard", "/pipelines/digital-human",
                 "/pipelines/action-transfer", "/settings"):
        require(b"Xiu Studio" in fetch(ui + path), path)
    catalogue = json.loads(fetch(base + "/desk/catalogue"))
    types = {s["id"]: len(s["steps"]) for s in catalogue["scenarios"]}
    require(types == {"short_film": 6, "comic_drama": 6, "ecommerce_ad": 6,
                      "travel_promo": 6, "product_poster": 4}, str(types))
    require(set(catalogue["tools"]) == {"standard", "digital_human", "action_transfer"}, "工具未就绪")
    require(all(catalogue["models"].get(k) for k in ("llm", "vlm", "t2i", "i2i", "video")), "模型目录为空")
    templates = catalogue["templates"]
    require(len(templates) == 26, "请检查模板版本")
    print("制作阶段", types)
    print("模型目录", {k: len(v) for k, v in catalogue["models"].items()})
    for row in templates if args.posters else templates[:1]:
        data = fetch(base + "/desk/poster", {"id": row["id"], "title": "海风来信",
                                            "author": "小貅", "text": "海边的一天"})
        require(data.startswith(b"\x89PNG\r\n\x1a\n"), row["id"])
        require(struct.unpack(">II", data[16:24]) == (row["width"], row["height"]), row["id"])
    print("成功渲染", len(templates) if args.posters else 1, "张海报")
print("检查完成，未调用生成模型")
