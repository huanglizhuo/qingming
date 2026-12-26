# 清明上河图 · 纸雕

把北宋张择端的《清明上河图》整卷做成一座会立起来的纸模型：原画平铺在地上，树木、房屋、船只、牲畜和人物都是一张张印好、剪开的纸片，沿着折痕从画里立起来，也能折回画里。

**[在线观看](https://huanglizhuo.github.io/qingming/)**（建议用电脑上的 Chrome 打开）

[![20 秒短片：树木和小桥从画里立起，虹桥过船，穿过城门，整条街折回原画](paper/media/qingming-20s-preview.webp)](https://huanglizhuo.github.io/qingming/media/qingming-20s.mp4)

上面是无声预览，点击画面观看 [20 秒完整短片](https://huanglizhuo.github.io/qingming/media/qingming-20s.mp4)（1080p，有配乐）。

## 可以看什么

- **全卷：** 从郊野、柳林村口、汴河码头、虹桥、脚店河湾、城外街市、城门，一路到城内。画里的位置就是纸片站立的位置。
- **漫步：** 镜头沿着画中的路自动前行，也可以自己控制，进城、出城两个方向都行。
- **折叠：** 一键把整卷收回成平铺的画，再重新立起。
- **对比：** 左边是原画，右边是纸雕，拖动中间的线比较同一处；平移、缩放时两边一起动。
- **影片：** [25 个镜头、近 3 分钟的运镜影片](https://huanglizhuo.github.io/qingming/?cinema)，由浏览器实时渲染，比较吃显卡。

动作默认关闭，动作、画质和景深都可以在右上角调整；想看人物、动物和船动起来，把动作调成“部分”或“全部”；不够流畅时，把画质调到“流畅”。

| 操作 | 效果 |
|---|---|
| 滚轮 / 左键拖动 | 沿画卷移动 |
| 上下拖动 | 看后排或前排，不用放大 |
| 单击 | 对焦到点击处 |
| Ctrl / Cmd + 滚轮，或双指捏合 | 缩放 |
| 右键拖动 | 转动视角 |
| 双击 | 视角复位 |
| 底部地名 | 直达该段 |

## 本地运行

网页在 `paper/` 目录，不需要安装依赖，也不需要构建。three.js 从 CDN 加载，所以要联网。

```bash
python3 -m http.server 8123 --bind 127.0.0.1 --directory paper
```

然后打开 <http://127.0.0.1:8123/>。直接双击 `index.html` 打不开，浏览器会拦截模块脚本。

## 目录

| 路径 | 内容 |
|---|---|
| `paper/` | 纸雕网页，也就是线上版本 |
| `paper/segments/` | 画卷各段的建筑、船只、树木和人物 |
| `paper/lib/` | 纸艺工具库：纸片、折叠、动作、声音和音乐 |
| `paper/tools/` | 生成底图、招牌字体和纸片轮廓的脚本 |
| `src/`、`tools/`、`public/` | 更早的 Blender + three.js 写实版本，不在线上 |

## 素材来源

- **原画：** 北宋张择端《清明上河图》，故宫博物院藏。[故宫博物院](https://www.dpm.org.cn/)公开了高清图像：`paper/assets/ground/` 的底图由它处理而成，`paper/assets/original/` 是它的分块图（未裁掉内容、未修图，仅重新编码）。图像权利归故宫博物院所有，使用请遵守其[网站条款](https://www.dpm.org.cn/bottom/privacy/254.html)。
- **招牌字体：** [寒蝉正楷体](https://github.com/Warren2060/Chillkai)，SIL OFL 1.1 许可，见 [`paper/assets/fonts/OFL.txt`](paper/assets/fonts/OFL.txt)。
- **纸艺工具库：** 来自 [papercraft](https://github.com/xikhar/papercraft)，MIT 许可，见 [`paper/lib/LICENSE`](paper/lib/LICENSE)，部分代码有改动。

## 用了什么技术和 skill

**技术**

- **[three.js](https://threejs.org/)（WebGL）：** 渲染整个三维纸世界，包括柔和阴影和移轴微距景深。
- **原生 ES Modules：** 纯 JavaScript，没有框架，也没有打包步骤。
- **Canvas 2D：** 纸片上的图案由代码绘制，再沿轮廓剪成有厚度的卡片。
- **Web Audio API：** 纸声、影片和短片的配乐全部由代码合成，没有使用录音采样。
- **Python（OpenCV、NumPy、fontTools）：** 处理原画底图，裁剪招牌字体。
- **Playwright + FFmpeg：** 逐帧渲染网页，合成视频。
- **GitHub Actions + GitHub Pages：** 自动部署。

**Skill**

- **[papercraft](https://github.com/xikhar/papercraft)：** 立体书纸艺风格的 agent skill。这个项目的纸张质感、折叠方式、灯光、镜头、动作和声音都以它的规范和工具库为基础。

**开发方式**

- 主要用 [Claude Code](https://claude.com/claude-code) 开发：Claude Opus 负责规划和验收，Claude Sonnet 子代理负责大部分具体实现。
