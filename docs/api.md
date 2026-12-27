# 本机接口说明

[首页](../README.md) · [系统结构](architecture.md) · [模型设置](models.md)

以下地址属于 Xiu Studio 的本机 Python 服务。原生模式使用 `http://127.0.0.1:8759`，Docker 将端口换成 `8859`。从同一来源发出 POST 请求，`Origin` 必须与当前工作台协议、主机和端口一致。请勿把服务直接暴露到公网。

## 读取状态

```sh
curl --fail http://127.0.0.1:8759/desk/status
```

| 请求 | 返回内容 |
| --- | --- |
| `GET /desk/status` | `version`、完整服务是否在线 `active`、可用语音 `voices`、专业工作区地址 `url`、连接提示 `problem` |
| `GET /desk/catalogue` | 场景 `scenarios`、模板 `templates`、按用途分组的 `models`、工具编号 `tools` 和工作区地址 |
| `GET /desk/projects` | AI 项目列表，包含编号、名称、日期、场景、当前阶段与状态等可用字段 |
| `GET /capabilities` | 本地编辑器是否已配置 `outline` 和 `paint`。不返回模型凭据 |

`active` 只代表本机服务状态。模型配置能否实际使用取决于远端授权。离线时目录和 AI 项目接口返回 503，浏览器的本地剪辑作品库仍可用。

## 创建 AI 草稿

此操作创建项目记录，不触发生成。返回 `session_id` 和 `scenario`。

```sh
curl --fail http://127.0.0.1:8759/desk/drafts \
  -H 'Origin: http://127.0.0.1:8759' \
  -H 'Content-Type: application/json' \
  --data '{"title":"带杯出发","scenario":"ecommerce_ad","idea":"通勤杯，演示开盖动作。","ratio":"9:16","episodes":1}'
```

`idea` 需含 1 至 4000 个字符。`episodes` 为 1 至 20 的整数，默认读取场景设定。场景编号有 `short_film`、`ecommerce_ad`、`comic_drama`、`travel_promo`、`product_poster`。具体模型和视频规格由制片服务决定。

## 本机海报渲染

从 `/desk/catalogue` 的模板条目取得 `id`，按下列方式发送标题、正文、署名和副标题。成功时直接返回 PNG。

```sh
curl --fail http://127.0.0.1:8759/desk/poster \
  -H 'Origin: http://127.0.0.1:8759' \
  -H 'Content-Type: application/json' \
  --data '{"id":"1080x1920/image_blur_card.html","title":"海风来信","text":"午后去看海","author":"小貅","subtitle":"沿着海岸线"}' \
  --output poster.png
```

`title`、`text`、`author`、`subtitle` 的长度上限依次为 60、400、36、80 个字符。可选 `image` 是 JPEG 数据地址。省略时使用内置灯塔图。模板编号限定尺寸和文件名，不接受任意路径或远程图片地址。

## 配音视频

`POST /desk/narrate` 使用 `application/octet-stream`。前四字节为大端无符号整数，表示后面 UTF-8 JSON 头的字节数。接下来依次是 JSON 头、浏览器编码的 MP4 或 WebM 数据。

```json
{"voice":"cmn","cues":[{"text":"带上杯子，出发。","seconds":3}]}
```

`voice` 必须来自 `/desk/status`。一次最多 24 个镜头，单镜 1 至 15 秒，文本按每秒最多 10 个字符检查。整个请求不超过 280 MiB。输出为带 AAC 语音的 MP4。

## 可选模型接口

| 请求 | 参数 | 成功响应 |
| --- | --- | --- |
| `POST /outline` | `kind`、`script`、`count`、`seconds` | `shots` 数组，每项有 `caption`、`prompt`、`scene` |
| `POST /paint` | `prompt`、`ratio` | `image` 数据地址 |

这两个请求可能产生模型费用。它们和草稿接口均使用 JSON，请求体最大 64 KiB。`--offline` 启动时禁止模型请求。错误响应通常含 `error` 字段。400 表示请求不合要求，403 表示来源或运行模式不允许，502 表示处理失败，503 表示所需服务未启动。
