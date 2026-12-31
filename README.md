# 2027 丁未新春 · 山河新岁

唯美中国风新年祝福 H5，手机竖屏满屏显示，单文件可离线打开。

- 在线地址：<https://huanghenry093-cell.github.io/2027-xinchun/>
- 本地成品：`index.html`（约 237 KB，字体与纸纹全部内嵌，无外部依赖）
- 预览图：`og.jpg`（1080×1440，社交分享卡片）

## 手机转发

1. 微信里直接发链接 `https://huanghenry093-cell.github.io/2027-xinchun/`，对方点开即是满屏祝福。
2. 打开页面后点底部「赠友 · 分享祝福」：
   - 「复制链接」把链接粘贴给好友；
   - 手机支持系统分享时会出现「系统分享」，可发微信、短信等；
   - 也可直接复制地址栏链接转发。
3. 链接卡片预览图由 `og.jpg` 提供（Open Graph 标签已写入页面）。

## 画面与交互

- 启封页：卷轴题签「山河新岁」，点「展卷 · 启新岁」进入。
- 主画面：竖排书法「山河无恙 / 岁岁长安」，宋式青绿山水、朱砂日、梅枝飞鸟、薄雾金框，花瓣与金粉缓缓飘落。
- 新岁签：底部签条内 6 句祝福，轻触即可换一签。
- 琴音：右上角开关，纯 Web Audio 合成古琴五声音阶，不加载任何音频文件；默认静音，点开才出声。
- 分享面板：复制链接、系统分享（不支持的浏览器自动隐藏）、关闭按钮与 ESC / 点击遮罩关闭。
- 其他：支持 `prefers-reduced-motion`（减弱动效）、横屏旋转提示、刘海屏安全区、无横向滚动；触控目标不小于 44px。

## 本地打开与改字

直接双击 `index.html` 即可离线预览。

改动流程：

```bash
cd 项目/2027新年祝福H5
# 改 src/index.html：祝福语在脚本顶部 WISHES 数组；分享链接在 SHARE_URL 与 <meta property="og:url"> 两处
python3 build.py      # 重新内嵌字体与纸纹，生成 index.html
node verify.cjs       # Playwright 手机视口截图 + 交互检查，截图在 src/shots/
```

改分享链接时需同步修改 `src/index.html` 里的 `SHARE_URL`、`og:url`，如换域名还需改 `og:image`。

## 目录

```
index.html        成品单文件（部署根目录）
og.jpg            社交预览图 1080×1440
build.py          构建脚本：拉取 Google Fonts 子集并内嵌，生成纸纹 PNG
verify.cjs        手机视口验证（390×844 / 360×640 / 375×667 / 320×568 / 430×932 / 减弱动效 / 横屏）
src/index.html    源码模板（HTML + CSS + JS）
src/fonts/        字体子集缓存
src/shots/        各视口截图与 report.json
```

## 字体与许可

内嵌字体子集均来自 Google Fonts，采用 SIL Open Font License 1.1：

- Ma Shan Zheng（马善政毛笔楷书）— 标题书法
- Noto Serif SC（思源宋体）— 正文
- Cormorant Garamond — 数字年份

纸纹为脚本程序化生成，山水、梅枝、飞鸟、太阳等均为页面内 SVG / CSS 绘制，无第三方图片素材。
