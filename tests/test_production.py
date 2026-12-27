import io
import json
from pathlib import Path
import struct
import subprocess
import tempfile
import unittest
from unittest.mock import patch

import setup_studio
from xiu import bridge, poster, runtime, voice


class ProductionTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.home = Path(tmp.name)
        state = patch.object(bridge, "STATE", self.home)
        state.start()
        self.addCleanup(state.stop)

    @patch("xiu.bridge.call")
    def test_catalogue_exposes_public_fields_only(self, api):
        data = {
            "scenarios": {"scenarios": [{"id": "short_film", "stages": [{"name": "分镜"}]}]},
            "pipelines/standard/templates": {"templates": [{"id": "one", "file": "hidden"}]},
            "pipelines": {"pipelines": [{"id": "standard"}]},
        }
        api.side_effect = lambda path: data.get(path, {"models": [{"id": "m", "key": "hidden"}]})
        catalog = bridge.catalogue()
        self.assertEqual(catalog["scenarios"][0]["steps"], ["分镜"])
        self.assertEqual(catalog["tools"], ["standard"])
        self.assertEqual(set(catalog["models"]), {"llm", "vlm", "t2i", "i2i", "video"})
        self.assertNotIn("hidden", json.dumps(catalog))

    @patch("xiu.bridge.call")
    def test_draft_saves_title_and_never_requests_generation(self, api):
        scenario = {"id": "comic_drama", "defaults": {"video_ratio": "9:16", "episodes": 6}}
        api.side_effect = [
            {"scenarios": [scenario]},
            {"config": {"models": {"video": "test"}, "internal": "hidden"}},
            {"session_id": "trial_1", "scenario": "comic_drama", "private": "hidden"},
            {"sessions": [{"id": "trial_1"}, {"id": "../file"}]},
        ]
        result = bridge.draft({"scenario": "comic_drama", "idea": " 夜班邮差 ", "title": "星邮局"})
        self.assertEqual(result, {"session_id": "trial_1", "scenario": "comic_drama"})
        self.assertEqual(bridge.sessions(), [{"id": "trial_1", "title": "星邮局"}])
        self.assertEqual([c.args[0] for c in api.call_args_list],
                         ["scenarios", "config", "project/start", "sessions"])
        self.assertEqual(api.call_args_list[2].args[1], {
            "video_model": "test", "idea": "夜班邮差", "scenario": "comic_drama",
            "enable_concurrency": False, "video_ratio": "9:16", "episodes": 6,
        })

    @patch("xiu.bridge.call")
    def test_invalid_draft_is_not_persisted(self, api):
        api.side_effect = lambda path: {"scenarios": [{"id": "ad", "defaults": {}}],
                                        "config": {"models": {}}}
        for update in ({"idea": ""}, {"idea": "a" * 4001}, {"scenario": "../"},
                       {"ratio": "custom"}, {"episodes": True}, {"episodes": 21}):
            with self.subTest(update=list(update)), self.assertRaises(ValueError):
                bridge.draft({"idea": "杯子", "scenario": "ad", **update})
        self.assertFalse(any(c.args[0] == "project/start" for c in api.call_args_list))

    def test_template_and_text_limits(self):
        valid = {"id": "1080x1920/sample.html", "author": " 小貅 "}
        self.assertEqual(poster.validate(valid)["author"], "小貅")
        for update in ({"id": "1080x1080/../other.html"}, {"id": "file:///sample.html"},
                       {"title": "测" * 61}, {"image": "https://example.invalid/file.jpg"}):
            with self.assertRaises(ValueError):
                poster.validate({**valid, **update})

    @patch("xiu.voice.voices", return_value={"cmn": "中文"})
    def test_media_header_and_timing_limits(self, _):
        def send(text="你好", seconds=2, ident="cmn", data=b"1234ftypisom"):
            info = {"voice": ident, "cues": [{"text": text, "seconds": seconds}]}
            header = json.dumps(info).encode()
            payload = struct.pack(">I", len(header)) + header + data
            return voice.read_request(io.BytesIO(payload), len(payload), self.home)
        self.assertEqual(send()[1], "mov")
        self.assertEqual(send(data=b"\x1aE\xdf\xa3" + bytes(8))[1], "matroska")
        for kwargs in ({"ident": "other"}, {"ident": []}, {"data": bytes(12)}, {"seconds": 0},
                       {"text": "x" * 21}, {"seconds": True}):
            with self.assertRaises(ValueError):
                send(**kwargs)
        self.assertEqual(voice.narrate(self.home, "cmn", "", 3), bytes(3 * 24000 * 2))

    def test_missing_service_keeps_editor_available(self):
        production = runtime.Production()
        production.start(None)
        self.assertFalse(production.ready)
        self.assertTrue(production.problem)
        self.assertEqual(production.children, [])

    def test_checkout_keeps_services_separate(self):
        for folder in (runtime.ROOT, runtime.ROOT / "inner", runtime.ROOT.parent, self.home):
            with self.assertRaises(SystemExit):
                setup_studio.checkout(folder)

    @patch("setup_studio.urlopen")
    @patch("setup_studio.subprocess.run")
    def test_interrupted_fetch_can_be_retried(self, command, open_url):
        meta = {"id": runtime.REPOSITORY_ID, "name": "shortfilm-agent",
                "clone_url": "https://github.com/example/shortfilm-agent.git",
                "html_url": "https://github.com/example/shortfilm-agent"}
        open_url.return_value.__enter__.return_value = io.BytesIO(json.dumps(meta).encode())
        command.side_effect = subprocess.CalledProcessError(1, "git")
        target = self.home / "engine"
        with self.assertRaises(subprocess.CalledProcessError), patch("builtins.print"):
            setup_studio.checkout(target)
        self.assertFalse(target.exists())
        self.assertEqual(list(self.home.iterdir()), [])


if __name__ == "__main__":
    unittest.main()
