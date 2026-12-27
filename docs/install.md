# 安装、启动和迁移

[首页](../README.md) · [创作指南](guide.md) · [模型设置](models.md) · [排查运行状态](testing.md)

## 选择安装方式

- 只看效果或用自己的图片剪一个短片，下载 [Xiu-Studio.html](https://github.com/xiu35909-arch/Xiu-Studio/releases/download/v2.0.0/Xiu-Studio.html)，在桌面 Chrome 中打开。它只有剪辑器，无法启动专业工作区或本机配音服务。
- 要在本机做配音或导入制作简报，下载 [源码和安装脚本](https://github.com/xiu35909-arch/Xiu-Studio/releases/download/v2.0.0/Xiu-Studio-2.0.0.zip)，解压并在 `Xiu-Studio` 文件夹里打开终端。
- 要完整的制片流程、图文成片、数字人、动作迁移或 26 套模板，选择下文的完整模式。首次安装需要网络。模型服务商、配额、价格和素材许可另行确认。

## 只开本地创作台

已有 Python 3.9 或更新版本时可以直接运行。

```sh
python3 studio.py --offline
```

`--offline` 同时关闭独立制片服务和编辑器模型接口。要让本机配音可用，需有 FFmpeg 和语音引擎。macOS 使用系统 `say`，请在系统中安装对应的中文声音。Linux 可安装 `espeak-ng`，Windows 用户也可通过下方 Docker 方式使用。没有语音引擎时仍能导出无声视频。

系统未安装 FFmpeg 时可通过 [uv](https://docs.astral.sh/uv/) 安装带有 FFmpeg 的运行环境。

```sh
python3 setup_studio.py
sh scripts/start.sh --offline
```

日常访问 [127.0.0.1:8759](http://127.0.0.1:8759/)。请保留终端窗口。按 Ctrl+C 后服务停止。

## 完整模式

先在终端确认 `python3 --version`、`uv --version`、`git --version`、`node --version` 和 `npm --version` 均有输出。推荐 Node.js 22。安装程序会让 uv 单独准备 Python 3.12。

```sh
python3 setup_studio.py --full --run
```

在 Windows 终端用 `python` 替代 `python3`。安装程序会依次执行下列操作。

1. 在项目内的 `.venv/` 安装 Xiu Studio 的媒体依赖。
2. 安装器通过 GitHub 仓库编号定位 ShortFilm Agent，校验仓库名称、固定提交和许可文件。默认安装在 Xiu Studio 仓库外的 `../services/shortfilm-agent/`。首次安装会显示该目录下的 `LICENSE` 路径。
3. 在该服务自己的目录安装 Python 和 Node.js 依赖，下载用于本机渲染的 Chromium，构建工作区。
4. 写入本机的 `.xiu/service.json`，再打开创作台。文件只记录服务目录和版本。

以后启动无需再次安装。macOS / Linux 用 `sh scripts/start.sh`，Windows 用 `scripts\start.bat`。也可以直接运行 `.venv/bin/python studio.py`。

| 端口 | 本机用途 |
| --- | --- |
| 8759 | 创作台和本地剪辑器。用 `--port 8760` 可另选创作台端口 |
| 8878 | 独立制片服务的内部接口 |
| 8879 | 从创作台进入的专业工作区 |

要自选独立服务目录，首次安装时加 `--engine-dir /你的路径/shortfilm-agent`。选尚未创建的目录，或者固定版本且没有改动的已有服务仓库。安装器不会覆盖不同版本或把服务放进 Xiu Studio 源码目录。使用 `--skip-browser` 会略过 Chromium 安装，未安装时不能渲染成品海报。

## Docker

在包含 `compose.yaml` 的目录运行。两种方式共用 8859 端口，选择一种即可。

**本地剪辑和配音**

```sh
docker compose up -d --build
docker compose ps
```

**完整模式**

```sh
docker compose -f compose.yaml -f compose.full.yaml up -d --build
docker compose -f compose.yaml -f compose.full.yaml logs -f studio
```

看到创作台地址后，按 Ctrl+C 可结束日志查看。容器继续运行。打开 [127.0.0.1:8859](http://127.0.0.1:8859/)。完整模式还占用本机 8979 端口。8878 仅供容器内部使用。首次启动会将独立服务装入命名卷，网络较慢时请等待 `docker compose ps` 中的健康状态变成 `healthy`。

**停止并保留已有数据**

```sh
docker compose -f compose.yaml -f compose.full.yaml down
```

基础版用 `docker compose down`。不要加 `-v`，它会同时移除命名卷。两个 Compose 文件都把发布端口限制在本机回环地址。此工作台按单机使用设计，请勿直接暴露到公网。

## 数据放在哪里

| 内容 | 本机版 | Docker |
| --- | --- | --- |
| 本地剪辑工程 | 当前浏览器、当前来源的 IndexedDB | 同样保存在访问页面的浏览器 |
| 连接记录与项目显示名 | `.xiu/` | `desk` 卷内的 `/data` |
| 远程服务商配置 | 独立服务的 `backend/config.yaml` 或进程变量 | 独立服务的配置文件位于 `production` 卷中 |
| AI 项目、任务和结果 | 独立服务的 `backend/code/data/` 与 `backend/code/result/` | `production` 卷内的相应路径 |

切换浏览器、端口、HTML 版或电脑前，先导出 `.xiu.json`。AI 项目和剪辑工程分别保存。需要迁移 AI 工作区时，停止服务后备份服务数据、结果和 `.xiu/labels/`。单独保管配置，切勿把含有凭据的文件附在工单或公开仓库中。

## 常见问题

| 现象 | 检查方法 |
| --- | --- |
| 下载包打开后只有时间线 | 打开的是单文件版。进入源码目录，用终端启动创作台 |
| 右上角为「本地模式」 | 确认安装完成，未带 `--offline`。完整模式需可用的 8878 和 8879 端口 |
| 端口已占用 | 检查已有终端或容器是否还在使用，先访问已启动的工作台。更换端口会切换本地作品库 |
| 安装中断 | 确认能访问 GitHub、Python 和 npm 软件源以及 Playwright 下载站。关闭正在运行的服务，再执行原安装命令 |
| 海报预览能看，下载失败 | 检查 Chromium 组件与操作系统依赖，重新执行完整安装或使用 Docker |
| 找不到工程 | 检查是否更换过浏览器、端口或文件地址。必要时在作品库导入备份 |
| 模型有名字却不能生成 | 目录可见只说明服务登记了该模型，按 [模型指南](models.md) 检查授权、模型标识和余额 |
