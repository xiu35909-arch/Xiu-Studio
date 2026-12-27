"""Process an in-memory poster request in the separately installed renderer."""
import base64
import io
import json
from pathlib import Path
import re
import sys


def validate(data):
    if not isinstance(data, dict):
        raise ValueError("缺少海报参数")
    item = data.get("id")
    if not isinstance(item, str) or not re.fullmatch(r"(?:1080x1920|1080x1080|1920x1080)/[\w-]+\.html", item):
        raise ValueError("请选择有效模板")
    result = {"id": item}
    for name, length in (("title", 60), ("text", 400), ("author", 36), ("subtitle", 80)):
        v = data.get(name, "")
        if not isinstance(v, str) or len(v) > length:
            raise ValueError("模板文字过长")
        result[name] = v.strip()
    picture = data.get("image") or ""
    if picture and (not isinstance(picture, str) or not picture.startswith("data:image/jpeg;base64,")
                    or len(picture) > 10000000):
        raise ValueError("请使用 7 MB 以内的图片")
    result["image"] = picture
    return result


def render(data, output):
    sys.path.insert(0, str(Path.cwd()))
    from PIL import Image
    from pipelines import utils
    from playwright.sync_api import sync_playwright

    file, width, height = utils._resolve_template_path(data["id"], "9:16")
    src = Path(__file__).resolve().parents[1] / "docs/media/coast.png"
    if data["image"]:
        raw = base64.b64decode(data["image"].split(",", 1)[1], validate=True)
        with Image.open(io.BytesIO(raw)) as photo:
            if photo.format != "JPEG" or photo.width * photo.height > 15000000:
                raise ValueError("请上传有效的 JPEG 图片")
            src = output.with_suffix(".jpg")
            photo.convert("RGB").save(src, quality=94)
    fields = {"author": data["author"], "signature": data["author"], "brand": "Xiu Studio",
              "describe": data["subtitle"], "subtitle": data["subtitle"]}
    values = utils._template_values(image_path=str(src), title=data["title"] or "Xiu Studio",
                                    subtitle=data["text"], template_values=fields, index=1)
    markup = utils._prepare_template_media_html(Path(file).read_text(encoding="utf-8"), media_kind="image")
    html = utils._render_template_html(markup, values, raw_keys={"media"})
    with sync_playwright() as pw:
        browser = pw.chromium.launch(headless=True)
        page = browser.new_page(viewport={"width": width, "height": height})
        page.route("**/*", lambda route: route.abort())
        page.set_content(html, wait_until="load", timeout=20000)
        page.evaluate("document.fonts.ready")
        page.screenshot(path=str(output), animations="disabled")
        browser.close()


if __name__ == "__main__":
    render(validate(json.loads(sys.stdin.buffer.read())), Path(sys.argv[1]))
