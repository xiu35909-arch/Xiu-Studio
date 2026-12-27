<div align="center">

<img src="desk/mark.svg" width="58" alt="Xiu Studio 标志">

# Xiu Studio

**从一段文稿，做到一支能播放、能改稿的短片。**

小貅的短片与海报创作台　·　[English](README_EN.md)　·　[版本记录](CHANGELOG.md)

[下载 2.0 源码和安装脚本](https://github.com/xiu35909-arch/Xiu-Studio/releases/download/v2.0.0/Xiu-Studio-2.0.0.zip)　·　[免安装剪辑版](https://github.com/xiu35909-arch/Xiu-Studio/releases/download/v2.0.0/Xiu-Studio.html)　·　[操作实录](https://github.com/xiu35909-arch/Xiu-Studio/releases/download/v2.0.0/Xiu-Studio-Tour.mp4)　·　[使用指南](docs/guide.md)

[![创作台首页，包含五个场景、四个快捷工具和三个简报示例](docs/media/home.png)](docs/guide.md)

</div>

## 试试这条 30 秒广告

> 帮我做一条30秒的保温杯广告，主打单手开盖、倒置防漏、通勤方便。

打开「电商广告」，点「填入示例 → 本地试剪」。每个卖点都有自己的镜头。第三镜打开杯盖，第四镜倒转杯身，第五镜把杯子放进通勤包。点时间线上的任意一格，就能换图、改字或调整时长。

[![带杯出发的六格分镜，点击下载有声短片](docs/media/storyboard.png)](https://github.com/xiu35909-arch/Xiu-Studio/releases/download/v2.0.0/Xiu-Studio-Cup.mp4)

[有声 MP4 · 30 秒](https://github.com/xiu35909-arch/Xiu-Studio/releases/download/v2.0.0/Xiu-Studio-Cup.mp4)　/　[同步字幕 SRT](https://github.com/xiu35909-arch/Xiu-Studio/releases/download/v2.0.0/Xiu-Studio-Cup.srt)　/　[可编辑工程](recipes/cup.xiu.json)　/　[漫剧短片](https://github.com/xiu35909-arch/Xiu-Studio/releases/download/v2.0.0/Xiu-Studio-Comic.mp4)　/　[海报样张](https://github.com/xiu35909-arch/Xiu-Studio/releases/download/v2.0.0/Xiu-Studio-Poster.png)

这条样片使用内置动画和本机配音。商品与卖点均为示例。真实发布前请替换为自己的素材，并核对产品信息。

## 从哪个版本开始

| 你想做什么 | 用哪个版本 | 需要准备 |
| --- | --- | --- |
| 直接试剪、导入图片、导出短片和工程 | 下载单文件 HTML，用桌面 Chrome 打开 | 无需账号或密钥 |
| 从首页创建项目、试剪、使用本机配音 | 启动本地创作台 | Python。配音另需 FFmpeg 和系统语音 |
| 用 26 个模板排版、制作 AI 项目、管理模型 | 安装完整模式 | 单独安装创作服务。模型生成按服务商要求配置 |

### 完整模式

先安装 Python 3.9+、[uv](https://docs.astral.sh/uv/)、Git 和 Node.js 22（含 npm），然后在终端运行。已下载 ZIP 的用户解压后，在 `Xiu-Studio` 文件夹里运行最后一行即可。

```sh
git clone https://github.com/xiu35909-arch/Xiu-Studio.git
cd Xiu-Studio
python3 setup_studio.py --full --run
```

首次安装会联网下载独立服务、Python 运行环境、前端依赖和浏览器组件。安装完成后打开 [本机创作台](http://127.0.0.1:8759/)。以后用 `sh scripts/start.sh` 启动，Windows 使用 `scripts\start.bat`。

只体验本地功能可直接运行 `python3 studio.py --offline`。另有 [Docker 部署、数据位置与故障排查](docs/install.md)。

## 五个场景，五份可修改的工程

打开编辑器的「作品库 → 导入工程文件」，从下载包的 `recipes/` 选择任一 `.xiu.json`。换个片名、换一张图，保存为自己的版本。工程也能在单文件版打开。

| 场景 | 可导入工程 | 完整模式的制作重点 |
| --- | --- | --- |
| 剧情短片 | [寄往夏天的信](recipes/letter.xiu.json) · 18 秒 | 剧本、人物与场景、分镜、参考图、视频、剪辑 |
| 电商广告 | [带杯出发](recipes/cup.xiu.json) · 30 秒 | 卖点拆分、商品与模特、镜头演示、成片 |
| 连载漫剧 | [星邮局的第七封信](recipes/fox.xiu.json) · 18 秒 | 分集剧本、角色设定、漫画画面、动态视频 |
| 文旅宣传 | [海岸小镇一日](recipes/coast.xiu.json) · 18 秒 | 地点顺序、人物与景点、镜头规划、后期 |
| 商品海报 | [落日余香](recipes/fragrance.xiu.json) · 单张 | 文案、商品设定、版式、海报 |

[查看五种创作简报与改稿方法](docs/examples.md)

## 看一遍实际操作

[![从新建项目进入剪辑，再打开模板库制作海报的加速录屏](docs/media/tour.gif)](https://github.com/xiu35909-arch/Xiu-Studio/releases/download/v2.0.0/Xiu-Studio-Tour.mp4)

### 本地剪辑

- 按句子和关键词分镜，内置 12 个可选画面和 4 套配色。可用自己的 JPG、PNG 或 WebP 替换。
- 横屏、竖屏、方形和 3:4 四种画幅。逐镜调时长，拖动排序，撤销或恢复修改。
- 导出视频、画面 PNG、分镜 TXT、字幕 SRT 和可迁移的工程 JSON。可用语音取决于本机环境。

![编辑保温杯开盖镜头](docs/media/edit.png)

### AI 制片

从首页建草稿，也可以直接进入「AI 制片」逐步确认或一键执行。完整模式连接独立的制片服务，视频任务由六个分工不同的 Agent 接力完成。Agent 是负责某个制作环节的程序。海报到出图为止。

```mermaid
flowchart LR
    A[创作简报] --> B[脚本]
    B --> C[角色与场景]
    C --> D[分镜]
    D --> E[参考画面]
    E --> F[视频生成]
    F --> G[后期剪辑]
    A --> H[海报文案]
    H --> I[商品设定]
    I --> J[版式规划]
    J --> K[系列海报]
```

![广告简报和六个阶段](docs/media/project.png)

### 图文与视频工具

| 工作区 | 主要用途 |
| --- | --- |
| 模板库 | 20 套竖版、1 套方形、5 套横版。选模板、填标题、换图，在本机渲染 PNG |
| 图文成片 | 将文字、图片、版式和配音组织成视频 |
| 数字人口播 | 用获授权的形象与文案制作口播 |
| 动作迁移 | 用参考动作驱动已获授权的角色 |
| 模型实验室 | 在长流程开始前，单独试文案、出图和视频 |
| 模型设置 | 配置服务商、默认模型与生成参数 |

![模板库，展示同一张灯塔图的不同版式](docs/media/templates.png)

### 模型目录

当前连接版本登记了 14 个文本、8 个图像理解、8 个文生图、6 个图生图和 14 个视频选项。同一模型可能出现在多个类别。目录仅反映服务声明的能力，实际调用取决于账号权限、地区、额度与接口状态。

创建草稿和本地试剪无需请求生成模型。提交远程生成时，简报或素材会发送给所选服务商，可能产生费用。先阅读 [模型配置和数据说明](docs/models.md)。

## 代码怎样配合

```mermaid
flowchart TB
    A[浏览器里的 Xiu Studio] --> B[本地剪辑与工程库]
    A --> C[Python 创作台]
    B --> D[视频 / 海报 / 字幕 / 工程]
    C --> E[本机语音与 FFmpeg]
    E --> D
    C --> F[独立安装的制片服务]
    A --> G[专业工作区]
    G --> F
    F --> H[本机模板渲染]
    F --> I[按需调用模型服务商]
```

| 想了解 | 去这里 |
| --- | --- |
| 第一次安装或迁移 | [安装、Docker 与排错](docs/install.md) · [创作指南](docs/guide.md) |
| 换一条简报试试 | [五个实例](docs/examples.md) · [所有示例工程](recipes/) |
| 接入模型或开发新功能 | [模型设置](docs/models.md) · [系统结构](docs/architecture.md) · [接口说明](docs/api.md) |
| 核对版本与测试 | [验证记录](docs/testing.md) · [更新记录](CHANGELOG.md) · [反馈问题](https://github.com/xiu35909-arch/Xiu-Studio/issues) |

## 接下来的方向

计划让制片服务产出的画面直接进入本地时间线，并增加配音试听和逐镜替换。当前版本可以先下载生成的图片，再从「镜头编辑」导入。

## 项目与许可

**Xiu Studio · [小貅](https://github.com/xiu35909-arch)**　[版权说明](COPYRIGHT.txt)

本仓库包含 Xiu Studio 创作台、本地编辑器、连接程序和示例。[完整模式](docs/install.md#完整模式)会在仓库外单独安装 ShortFilm Agent。服务源码和原始许可随独立安装保留，不包含在本仓库和发行包内。
