# Xiu Studio 怎样运行

[首页](../README.md) · [接口说明](api.md) · [测试](testing.md)

## 两条制作路径

浏览器里的本地编辑器可以单独工作。完整模式由创作台调度同一台机器上的独立服务。两个项目各有自己的源码、依赖目录和数据。

```mermaid
flowchart TB
    subgraph X[Xiu Studio]
      A[创作台 desk] --> B[剪辑器 web]
      B --> C[(浏览器作品库)]
      B --> D[视频编码与字幕]
      A --> E[studio.py]
      B --> E
      E --> F[本机配音与 FFmpeg]
      E --> G[目录和草稿接口]
      E --> H[海报请求校验]
    end
    subgraph S[独立服务]
      I[专业工作区] --> J[后端 API]
      J --> K[制作流程和任务记录]
      K --> L[模型提供商]
      M[模板引擎与 Chromium]
    end
    A --> I
    G --> J
    H --> M
```

## 目录与职责

| 文件 | 职责 |
| --- | --- |
| `desk/index.html`、`desk/desk.js`、`desk/desk.css` | 场景选择、创作简报、模型与模板目录、项目列表、工作区导航 |
| `web/story.js` | 场景词表、广告卖点和时长拆分、工程导入验证 |
| `web/art.js` | 用 Canvas 绘制插画、运动、可变文字与署名 |
| `web/app.js`、`web/video.js` | 编辑、自动保存、导出、浏览器编码和视频封装 |
| `studio.py` | 本机网页、请求校验、可选的编剧与绘图接口 |
| `xiu/runtime.py`、`xiu/engine_host.py` | 启停两个独立进程，向服务提供品牌配置、示例字段和本机访问限制 |
| `xiu/bridge.py` | 读取场景、模型和模板目录，提交本机草稿，保存项目显示名 |
| `xiu/poster.py` | 核对模板编号、文字和图片，在独立服务环境里输出 PNG |
| `xiu/voice.py` | 把逐镜朗读对齐到时间线，交给 FFmpeg 混入影片 |
| `setup_studio.py`、`scripts/` | 安装、启动与运行检查 |
| `build.py` | 把本地编辑器打包成一个 HTML 文件 |
| `recipes/`、`tests/` | 可编辑样例和自动测试 |

## 从创建草稿到打开专业工作区

```mermaid
sequenceDiagram
    participant U as 创作者
    participant D as 创作台
    participant P as 本机 Python 服务
    participant S as 独立制片服务
    U->>D: 填写项目名、场景、简报
    alt 本地试剪
        D->>D: 生成工程并交给剪辑器
        D-->>U: 打开可编辑时间线
    else AI 草稿
        D->>P: POST /desk/drafts
        P->>S: 读取模型和场景设置
        P->>S: 新建项目记录
        S-->>P: 返回项目编号
        P-->>D: 返回编号和场景
        D-->>U: 在我的项目中显示草稿
        U->>S: 打开项目并决定何时启动生成
    end
```

## 六个制作环节

完整模式由独立服务执行工作流。不同场景使用不同提示和制片顺序。视频类场景有六个阶段，商品海报有四个阶段。

| 分工 | 产物 | 创作者应检查什么 |
| --- | --- | --- |
| 编剧 | 故事、台词或广告文案 | 剧情、用词、商品事实 |
| 角色和场景设计 | 人物、商品或场景设定 | 外观、颜色和场景连续性 |
| 分镜 | 逐镜说明 | 景别、动作、时长 |
| 参考画面 | 静态画面 | 人物一致性、构图、标志 |
| 视频 | 动态镜头 | 运动是否连贯，是否有变形 |
| 后期 | 剪辑结果 | 画幅、镜头顺序、音画同步 |

## 源码与运行边界

安装器读取 GitHub 编号 `1447176355` 的仓库元数据，校验名称后检出 `3f0fe2ffdb855d5b7c6187eb1bfa452f2ad46ca4`。安装使用独立目录，保留服务自身的源码和许可。Xiu Studio 通过本机 HTTP、工作区页面和独立进程使用该服务。模板字段的默认署名在运行时设置，不修改服务仓库。

本地剪辑使用浏览器的 IndexedDB。跳转到剪辑器时，简报通过同一标签页的 `sessionStorage` 传递，读取后移除。AI 项目的制片数据留在独立服务中。本机显示名位于 `.xiu/labels/`。两边的工程格式不同，当前可以先下载生成的图片，再导入本地镜头。
