"""Small read-only dashboard and draft creation API for the local production service."""
import json
import re
from urllib.request import Request

from .runtime import API, UI, LOCAL, STATE


def call(path, body=None):
    payload = json.dumps(body, ensure_ascii=False).encode() if body is not None else None
    req = Request(API + "/api/" + path, data=payload, headers={"Content-Type": "application/json"})
    with LOCAL.open(req, timeout=12) as response:
        return json.load(response)


def fields(values, allowed):
    return {k: values[k] for k in allowed.split() if k in values}


def catalogue():
    scenarios = call("scenarios")["scenarios"]
    templates = call("pipelines/standard/templates")["templates"]
    models = {}
    for kind in ("llm", "vlm", "t2i", "i2i", "video"):
        rows = call("models?model_type=" + kind)["models"]
        models[kind] = [fields(row, "id label provider") for row in rows]
    return {
        "url": UI,
        "scenarios": [{
            **fields(s, "id name category defaults styles"),
            "steps": [a["name"] for a in s["stages"]],
        } for s in scenarios],
        "models": models,
        "templates": [fields(t, "id name label ratio width height preview_url supports_video") for t in templates],
        "tools": [t["id"] for t in call("pipelines")["pipelines"]],
    }


def sessions():
    projects = []
    for session in call("sessions")["sessions"]:
        if not re.fullmatch(r"[0-9a-zA-Z_-]+", session.get("id", "")):
            continue
        item = fields(session, "id title date scenario current_stage status")
        label = STATE / "labels" / item["id"]
        if label.is_file():
            item["title"] = label.read_text(encoding="utf-8")
        projects.append(item)
    return projects


def draft(body):
    idea = body.get("idea")
    if not isinstance(idea, str) or not 1 <= len(idea.strip()) <= 4000:
        raise ValueError("请输入 1 到 4000 字的创作简报")
    scenarios = {s["id"]: s for s in call("scenarios")["scenarios"]}
    if body.get("scenario") not in scenarios:
        raise ValueError("未找到选定场景")
    scenario = scenarios[body["scenario"]]
    models = call("config")["config"]["models"]
    params = {k + "_model": models[k] for k in (
        "llm", "vlm", "image_t2i", "image_it2i", "video",
        "video_first_frame", "video_start_end", "video_reference",
    ) if models.get(k)}
    params.update(idea=idea.strip(), scenario=scenario["id"], enable_concurrency=False)
    ratio = body.get("ratio", scenario["defaults"].get("video_ratio", "16:9"))
    if ratio not in ("16:9", "9:16", "3:4", "4:3", "1:1"):
        raise ValueError("画幅不支持")
    params["video_ratio"] = ratio
    episodes = body.get("episodes", scenario["defaults"].get("episodes", 1))
    if type(episodes) is not int or not 1 <= episodes <= 20:
        raise ValueError("集数需在 1 到 20 之间")
    params["episodes"] = episodes
    # Creating a session stores metadata only. Model execution stays in the production UI.
    result = call("project/start", params)
    title = body.get("title")
    if isinstance(title, str) and title.strip() and re.fullmatch("[a-zA-Z0-9_-]+", result["session_id"]):
        labels = STATE / "labels"
        labels.mkdir(parents=True, exist_ok=True)
        (labels / result["session_id"]).write_text(title.strip()[:80], encoding="utf-8")
    return fields(result, "session_id scenario")
