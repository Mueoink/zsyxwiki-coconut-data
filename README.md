# 椰子壳玩家数据站

这是一个可以直接双击打开，也可以直接部署到 GitHub Pages 的静态数据站。发布文件不依赖服务器、前端框架或第三方运行时。

在线访问时，页面优先读取公开索引：

`https://cdn.zsyxwiki.top/data/manifest.json`

玩家、汇总统计、玩法统计和排行榜文件均从索引的当前版本动态发现，不在前端写死版本化 JSON 地址。如果跨域请求失败，页面会自动使用随网站发布的数据快照。

## 目录结构

```text
cocodata/
├── .nojekyll                          # GitHub Pages 禁用 Jekyll 处理
├── index.html                         # 页面语义骨架、导航、容器和静态元数据
├── README.md                          # 维护、部署与数据约定
├── tools/
│   └── build-static.mjs               # 更新数据快照并生成浏览器发布脚本
└── assets/
    ├── css/
    │   ├── tokens.css                 # 色彩、字体、阴影、圆角和全局基础样式
    │   ├── layout.css                 # 页面网格、页头、首屏、分区和页脚布局
    │   ├── components.css             # 卡片、榜单、筛选器、弹窗和状态组件
    │   └── responsive.css             # 平板、手机和窄屏适配
    ├── images/
    │   └── og.png                     # 数据站分享预览图
    ├── data/
    │   └── snapshot.js                # 可直接打开的内置公开数据快照（自动生成）
    └── js/
        ├── app.bundle.js              # 浏览器直接执行的发布脚本（自动生成）
        ├── app.js                     # 模块化源码入口、事件绑定和协调
        ├── config.js                  # 索引、超时、头像地址等站点配置
        ├── core/
        │   ├── api.js                 # Manifest 解析、并发请求和版本一致性校验
        │   ├── dom.js                 # 安全 DOM 创建工具，不拼接玩家 HTML
        │   ├── format.js              # 数字、时间、百分比和头像地址格式化
        │   └── state.js               # 数据载入状态与筛选状态
        └── components/
            ├── overview.js            # 汇总数据和三项核心玩法统计
            ├── rankings.js            # 金币、登神分、觐见之梯榜单
            ├── players.js             # 玩家搜索、筛选、排序和档案卡片
            └── player-detail.js       # 完整玩家档案弹窗
```

## 直接本地打开

直接双击以下文件即可：

```text
html/cocodata/index.html
```

页面检测到 `file://` 后会直接使用 `assets/data/snapshot.js`，不发起跨域数据请求，因此不需要启动本地服务器，也不需要修改浏览器安全设置。

## 发布到 GitHub Pages

1. 新建一个 GitHub 仓库。
2. 将 `cocodata` 目录中的全部内容上传到仓库根目录。
3. 打开仓库的 **Settings → Pages**。
4. 在 **Build and deployment** 中选择 **Deploy from a branch**。
5. 选择 `main` 分支和 `/ (root)`，然后保存。
6. 等待 GitHub 给出 `https://<用户名>.github.io/<仓库名>/` 地址。

上传时必须包含以下生成文件：

- `assets/js/app.bundle.js`
- `assets/data/snapshot.js`
- `.nojekyll`

GitHub Pages 上的页面会优先请求实时索引。如果 CDN 没有允许 GitHub Pages 域名跨域，页面仍可正常打开，但会展示发布时附带的数据快照。

## 更新网站和数据快照

修改模块化源码或需要获取最新数据后，在插件根目录执行：

```bash
node html/cocodata/tools/build-static.mjs
```

该命令会完成两件事：

1. 将模块化 JavaScript 打包为可直接打开的 `app.bundle.js`。
2. 通过 Manifest 获取最新公开数据，更新 `snapshot.js`。

如果只修改了前端代码并希望保留现有快照，可以执行：

```bash
node html/cocodata/tools/build-static.mjs --offline
```

生成后重新上传整个 `cocodata` 目录即可。

## 可选的实时数据跨域设置

- 即使不配置 CORS，直接打开和 GitHub Pages 仍可使用内置快照。
- 若希望 GitHub Pages 实时读取最新数据，需要让 `cdn.zsyxwiki.top` 允许对应 GitHub Pages Origin 执行跨域 `GET`。
- 建议 JSON 响应包含 `Content-Type: application/json; charset=utf-8`。
- `manifest.json` 应短缓存或要求重新验证；版本化 JSON 可以长期缓存。
- 若部署路径变化，无需修改数据地址；站点配置集中在 `assets/js/config.js`。
- 若部署正式域名，建议将 `index.html` 中的 `og:image` 改为完整 HTTPS URL，确保社交平台抓取。

例如 GitHub Pages 地址为 `https://mueoo.github.io/cocodata/` 时，可在 R2 Bucket 的 CORS 设置中使用：

```json
[
  {
    "AllowedOrigins": ["https://mueoo.github.io"],
    "AllowedMethods": ["GET", "HEAD"],
    "AllowedHeaders": ["*"],
    "ExposeHeaders": ["ETag"],
    "MaxAgeSeconds": 3600
  }
]
```

## 数据兼容约定

前端会确认所有在线读取文档的 `dataVersion` 与当前 Manifest 一致。若发布切换期间读取到不一致版本，页面会自动使用完整的内置快照，避免混用两个版本的数据。

当前依赖以下 Manifest 文件描述：

- `files.players`
- `files.statistics.summary`
- `files.statistics.games`
- `files.rankings.coins`
- `files.rankings.ascension`
- `files.rankings.ladder`

新增页面数据时，应优先在 Manifest 中增加文件描述，再在 `core/api.js` 中声明读取关系。
