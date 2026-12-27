import json
import os
import threading
import unittest
from http.client import HTTPConnection
from unittest.mock import patch

import build
import studio


class LocalStudio(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server = studio.ThreadingHTTPServer(("127.0.0.1", 0), studio.Editor)
        cls.thread = threading.Thread(target=cls.server.serve_forever, daemon=True)
        cls.thread.start()
        cls.host = f"127.0.0.1:{cls.server.server_port}"

    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown()
        cls.server.server_close()
        cls.thread.join()

    def setUp(self):
        env = patch.dict(os.environ, {}, clear=True)
        env.start()
        self.addCleanup(env.stop)

    def fetch(self, path, data=None, **headers):
        conn = HTTPConnection(self.host, timeout=5)
        req = {"Origin": "http://" + self.host, "Content-Type": "application/json", **headers}
        conn.request("GET" if data is None else "POST", path, json.dumps(data) if data is not None else None, req)
        res = conn.getresponse()
        content = res.read()
        conn.close()
        return res.status, content

    def test_standalone(self):
        page = build.standalone()
        self.assertIn("小貅", page)
        self.assertNotIn("<script src", page)
        self.assertNotIn('href="style.css"', page)
        self.assertEqual(page.count("<script>"), 4)

    def test_only_editor_assets(self):
        for path in studio.STATIC:
            self.assertEqual(self.fetch(path)[0], 200)
        for path in ["/studio.py", "/.git/config", "/../build.py"]:
            self.assertEqual(self.fetch(path)[0], 404)
        self.assertEqual(self.fetch("/", Host="elsewhere.test")[0], 403)
        self.assertEqual(self.fetch("/outline", {}, Origin="null")[0], 403)

    def test_editor_links_from_desk(self):
        for path in ("/editor.html?from=desk", "/editor.html?library=1"):
            self.assertEqual(self.fetch(path), self.fetch("/editor.html"))
        self.assertEqual(self.fetch("/studio.py?from=desk")[0], 404)

    def test_offline_and_origin(self):
        status, data = self.fetch("/desk/status")
        self.assertEqual(status, 200)
        self.assertFalse(json.loads(data)["active"])
        for path in ("/desk/catalogue", "/desk/projects"):
            self.assertEqual(self.fetch(path)[0], 503)
        for path in ("/desk/drafts", "/desk/poster", "/desk/narrate"):
            self.assertEqual(self.fetch(path, {}, Origin="http://invalid.example")[0], 403)
        self.assertEqual(self.fetch("/desk/drafts", {})[0], 503)
        self.assertEqual(self.fetch("/desk/poster", {})[0], 503)
        self.assertEqual(self.fetch("/desk/narrate", {})[0], 400)

    def test_no_implicit_gateway(self):
        self.assertEqual(json.loads(self.fetch("/capabilities")[1]), {"outline": False, "paint": False})
        self.assertEqual(self.fetch("/outline", {})[0], 400)
        os.environ.update(XIU_API_BASE="http://example.invalid/v1", XIU_MODEL="test", XIU_API_KEY="unused")
        self.assertFalse(studio.settings()[2]["outline"])

    @patch("studio.request_model")
    def test_offline_disables_configured_models(self, call):
        os.environ.update(XIU_API_BASE="http://127.0.0.1:9912/v1", XIU_MODEL="test", XIU_IMAGE_MODEL="test")
        with patch.object(self.server, "offline", True, create=True):
            self.assertEqual(json.loads(self.fetch("/capabilities")[1]), {"outline": False, "paint": False})
            self.assertEqual(self.fetch("/outline", {})[0], 403)
            self.assertEqual(self.fetch("/paint", {})[0], 403)
        call.assert_not_called()

    @patch("studio.request_model")
    def test_storyboard(self, call):
        os.environ.update(XIU_API_BASE="http://127.0.0.1:9912/v1", XIU_MODEL="test", XIU_API_KEY="private-test")
        self.assertNotIn(b"private-test", self.fetch("/capabilities")[1])
        data = {"script": "一盏灯", "kind": "旅行日记", "seconds": 3, "count": 1}
        item = {"scene": "beacon", "caption": "灯亮了", "prompt": "远处的灯塔"}
        call.return_value = {"choices": [{"message": {"content": json.dumps({"shots": [item]})}}]}
        status, result = self.fetch("/outline", data)
        self.assertEqual(status, 200)
        self.assertEqual(json.loads(result)["shots"], [item])
        self.assertEqual(call.call_args.args[0], "/chat/completions")
        self.assertEqual(self.fetch("/outline", dict(data, count=0))[0], 400)
        self.assertEqual(self.fetch("/outline", dict(data, count=3))[0], 502)
        call.side_effect = OSError("private-test")
        self.assertNotIn(b"private-test", self.fetch("/outline", data)[1])

    @patch("studio.request_model")
    def test_picture_response(self, call):
        os.environ.update(XIU_API_BASE="http://localhost:9912/v1", XIU_IMAGE_MODEL="test")
        call.return_value = {"data": [{"b64_json": "iVBORw0KGgo="}]}
        data = {"ratio": "9:16", "prompt": "晨雾"}
        status, result = self.fetch("/paint", data)
        self.assertEqual(status, 200)
        self.assertTrue(json.loads(result)["image"].startswith("data:image/png;base64,"))
        self.assertEqual(call.call_args.args[1]["size"], "1024x1536")
        call.return_value = {"data": [{"url": "https://example.invalid"}]}
        self.assertEqual(self.fetch("/paint", data)[0], 502)
