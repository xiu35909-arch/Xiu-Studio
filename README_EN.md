<div align="center">

<img src="desk/mark.svg" width="58" alt="Xiu Studio">

# Xiu Studio

**Write a brief, edit each shot, and take the finished film with you.**

By [小貅](https://github.com/xiu35909-arch)　·　[简体中文](README.md)　·　[Release notes](CHANGELOG.md)

[Source and installer](https://github.com/xiu35909-arch/Xiu-Studio/releases/download/v2.0.0/Xiu-Studio-2.0.0.zip)　·　[Offline HTML](https://github.com/xiu35909-arch/Xiu-Studio/releases/download/v2.0.0/Xiu-Studio.html)　·　[Screen recording](https://github.com/xiu35909-arch/Xiu-Studio/releases/download/v2.0.0/Xiu-Studio-Tour.mp4)

![The Xiu Studio workspace](docs/media/home.png)

</div>

Xiu Studio is a Chinese-language film and poster workspace. You can edit on your own device using built-in illustrations and your own images, or connect a production service for multi-stage AI projects.

## A 30-second sample

The brief asks for a commuter cup ad with three points to show on camera. The lid opens with one hand. The cup turns upside down. It slips into a work bag. In the editor, these moments occupy separate shots, so you can replace the picture or rewrite a single caption.

[![Six shots from the sample ad](docs/media/storyboard.png)](https://github.com/xiu35909-arch/Xiu-Studio/releases/download/v2.0.0/Xiu-Studio-Cup.mp4)

[Film with local narration](https://github.com/xiu35909-arch/Xiu-Studio/releases/download/v2.0.0/Xiu-Studio-Cup.mp4) · [Subtitles](https://github.com/xiu35909-arch/Xiu-Studio/releases/download/v2.0.0/Xiu-Studio-Cup.srt) · [Editable project](recipes/cup.xiu.json) · [Sample poster](https://github.com/xiu35909-arch/Xiu-Studio/releases/download/v2.0.0/Xiu-Studio-Poster.png)

The cup and claims are fictional. This sample uses local animation and speech synthesis. No paid model was used to make it.

## Start locally

**Single file.** Open `Xiu-Studio.html` from the release in a recent desktop Chrome. Choose 作品库 (library) → 导入工程文件 (import project) and select a `.xiu.json` file from `recipes/`. This edition runs without a server or model credentials.

**Local workspace.** Use Python 3.9+ and run `python3 studio.py --offline`. To install FFmpeg support, run `python3 setup_studio.py` with [uv](https://docs.astral.sh/uv/) installed, then start with `sh scripts/start.sh --offline`. Speech also requires supported system voices or eSpeak NG.

**Full workspace.** Install Python 3.9+, uv, Git and Node.js 22 with npm. Run the following from a terminal.

```sh
git clone https://github.com/xiu35909-arch/Xiu-Studio.git
cd Xiu-Studio
python3 setup_studio.py --full --run
```

The installer downloads a pinned production service into a separate directory, installs its dependencies and Chromium, and builds its web interface. Open [Xiu Studio](http://127.0.0.1:8759/) on this computer. To start again use `sh scripts/start.sh` or `scripts\start.bat` on Windows. Use Ctrl+C in the terminal to stop.

**Docker.** From the source directory run `docker compose up -d --build` for the local editor. For the full workspace use `docker compose -f compose.yaml -f compose.full.yaml up -d --build`. Allow the initial installation to finish before opening [the Docker workspace](http://127.0.0.1:8859/). Keep the named volumes to preserve your data.

## Five editable examples

| Project | Local example | Production path |
| --- | --- | --- |
| Short film | [A Letter to Summer](recipes/letter.xiu.json) | Story, characters, scenes, shots and edits |
| Product ad | [Ready to Go](recipes/cup.xiu.json) | Product, talent, demonstration and cut |
| Comic series | [The Seventh Letter](recipes/fox.xiu.json) | Episode scripts, recurring characters and motion |
| Travel | [A Day on the Coast](recipes/coast.xiu.json) | Places, route, visual plan and edit |
| Poster | [The Scent of Sunset](recipes/fragrance.xiu.json) | Copy, product, layout and image |

![Screen recording of editing a shot and rendering a poster](docs/media/tour.gif)

## Editing and production

- The local editor offers 12 illustrated scenes, four palettes and four aspect ratios. Import JPG, PNG or WebP images, reorder shots and change timing or camera movement.
- Export video, a still PNG, shot notes, SRT captions and portable project JSON. Video format depends on the browser. Browser storage is specific to the current origin, so keep project backups.
- Full mode adds project drafts, a step-by-step workflow, one-click production, a model lab, image-to-video layouts, talking avatars and motion transfer. Use media you have permission to process.
- The template gallery contains 20 portrait, one square and five landscape layouts. Replace the image and text to render a PNG locally.
- The connected registry lists 14 text, 8 vision, 8 text-to-image, 6 image-to-image and 14 video entries. Categories overlap. Access depends on provider credentials and quotas.

```mermaid
flowchart LR
    Brief --> Script --> Design --> Storyboard --> References --> Video --> Edit
    Brief --> Copy --> Product --> Layout --> Poster
```

Creating a draft only stores the brief. In an empty project, use 重新生成 (regenerate) to start the first stage. Generation requests can transfer text or media to your model provider and incur charges. Store credentials in the local settings and keep them out of project files.

![Template gallery with the same lighthouse artwork in different layouts](docs/media/templates.png)

## Further reading

The detailed guides are in Chinese. See [setup and troubleshooting](docs/install.md), [editing](docs/guide.md), [examples](docs/examples.md), [model configuration](docs/models.md), [architecture](docs/architecture.md), [HTTP endpoints](docs/api.md) and [verification](docs/testing.md). You can also [report an issue](https://github.com/xiu35909-arch/Xiu-Studio/issues).

## Scope and rights

[Copyright](COPYRIGHT.txt) covers Xiu Studio's own code, artwork and examples. [Full mode](docs/install.md#完整模式) installs ShortFilm Agent separately and preserves its original source and license. The independent service is outside this repository and the distribution archive.
