# Yaya's Life Space (`/me/`) · 静态 Markdown / JSON 指南

这里已经切换成 **零数据库、零休眠、零后台维护** 的静态方案：

- **数据索引**：[`me/data/posts.json`](data/posts.json)
- **长文正文**：`me/posts/*.md`（标准 Markdown）

以后每次更新，只需要改文件 + `git push`，GitHub Pages 会自动部署上线。

---

## 1. 添加一条短动态（运动 / 探索 / 日常 / 读书 / 影视 / 链接）

打开 `me/data/posts.json`，在数组最前面加上一条对象即可。例如：

```json
{
  "id": "tennis-practice-2026-12",
  "category": "sports",
  "type": "tennis",
  "title": "阳光球场练正手 1.5h",
  "date": "2026-12-22",
  "excerpt": "终于找到转体带动挥拍的感觉了！",
  "tags": ["网球", "复盘"]
}
```

支持的 `category` 列表：
- `articles`（文章）
- `sports`（运动，`type`: `table-tennis` / `badminton` / `tennis` / `skating` / `hiking` / `fitness`）
- `exploring`（在探索，`type`: `learning` / `building` / `curious`）
- `life`（日常）
- `reading`（读书，支持 `author` / `rating` 1-5）
- `media`（影视，支持 `type`: `movie` / `tv` / `documentary` / `anime` 和 `rating`）
- `links`（链接收藏，支持 `url`）
- `projects`（个人项目，支持 `url` / `tech`）

---

## 2. 写一篇长文（Markdown 博客）

1. 在 `me/posts/` 下新建文件，比如 `me/posts/my-new-post.md`，用 Markdown 写作（支持标题、列表、引用、代码块、图片和链接）。
2. 在 `me/data/posts.json` 里登记它：

```json
{
  "id": "my-new-post",
  "category": "articles",
  "title": "我的新文章标题",
  "date": "2026-12-22",
  "excerpt": "列表页显示的一两句摘要...",
  "markdown": "posts/my-new-post.md",
  "tags": ["随笔", "AI"]
}
```

点击标题后就会自动打开 `article-detail.html?id=my-new-post` 并进入杂志级长文阅读器（自动同步到学术主页的 `✍️ Writing` Tab 和 `/me/articles.html`）：

- **自动大纲目录（Sticky TOC）** + 阅读进度百分比 + 上/下一篇切换。
- **书卷衬线 / 现代无衬线切换**、`A−/A+` 字号调节、沉浸阅读模式。
- **富文本支持**：
  - 提示卡片：`> [!NOTE]`、`> [!TIP]`、`> [!IMPORTANT]`、`> [!WARNING]`、`> [!QUOTE]`
  - 数学公式：支持 `$inline$` 与 `$$display$$`（KaTeX 自动排版）
  - 代码块自动带语言标签与一键复制按钮、独立图片行自动转为带图注的 `<figure>`。

---

## 3. （可选）开启免费评论区（Giscus）

如果想让朋友在文章下面留言，不需要数据库，直接用基于 GitHub Discussions 的 **Giscus**：

1. 在 GitHub 仓库 Settings → General → Features 勾选开启 **Discussions**。
2. 打开 [giscus.app/zh-CN](https://giscus.app/zh-CN)，填入仓库名 `yayajjiang/yayajjiang.github.io`，复制生成结果里的 `data-repo-id` 和 `data-category-id`。
3. 填进 `me/article-detail.html` 里的 `GISCUS_CONFIG`：

```js
const GISCUS_CONFIG = {
  repo: 'yayajjiang/yayajjiang.github.io',
  repoId: '你的 repoId',
  category: 'Announcements',
  categoryId: '你的 categoryId'
};
```

> 评论会自动适配网站的深浅色主题，永久免费且无维护成本。

---

## 4. 更新 `/now` 状态、3D 轨迹地球与活动日历

编辑 [`me/data/life-data.json`](data/life-data.json)：

- **`currently`**：更新顶部 `/now` 状态条（`location` / `playing` / `exploring` / `reading` / `updated`）。
- **`places`**：添加去过的城市（`id` / `name` / `country` / `lat` / `lng` / `type`: `study` | `home` | `conference` | `travel` / `year` / `note`）。
- **`routes`**：连接任意两个城市 `id`，地球会自动画出大圆弧轨迹与飞行动效脉冲。
- **`calendarLogs`**：添加运动、聚餐社交、探索、写作、读书或旅行打卡（`date` / `time` / `category`: `sports` | `social` | `exploring` | `writing` | `reading` | `travel` / `icon`: 如 `🎾` `🧗` `🏸` `🍽️` `☕` `🎬` / `title` / `note` / `intensity`: 1–4）。若未填 `icon`，日历会根据标题关键词自动匹配对应图标；同时自动合并 `posts.json` 中的记录。

### 同步 Google Calendar（自动带 🎾 🧗 🏸 🍽️ ☕ 图标）

为了不泄露隐私工作会议，推荐在 Google Calendar 里新建一个专属子日历（例如 **Yaya Life**），或在主日历中给要公开展示的活动加上 `#life` 标签，然后复制它的 **iCal 格式私密地址（`.ics`）**，运行内置零依赖同步脚本：

```bash
# 先预览确认要同步的活动与自动识别的图标（不改文件）
python3 scripts/sync_gcal.py "你的 Google Calendar .ics 链接" --dry-run

# 确认无误后正式同步进 me/data/life-data.json（若用主日历可加 --tag "#life"）
python3 scripts/sync_gcal.py "你的 Google Calendar .ics 链接"
```

- 标题里自带 emoji（如 `🧗 抱石`）会优先保留原图标；未带 emoji 时会自动按中英文关键词匹配（网球 `🎾`、攀岩/抱石 `🧗`、羽毛球 `🏸`、乒乓球 `🏓`、聚餐/火锅 `🍽️`、咖啡 `☕`、电影 `🎬`、看展 `🏛️`、出行 `✈️` 等）。
- 同步仅覆盖 `"source": "gcal"` 的条目，不会覆盖你手动维护的记录。
- **全自动每日同步**：已内置 [`.github/workflows/sync-calendar.yml`](../.github/workflows/sync-calendar.yml)，只需在 GitHub 仓库 `Settings → Secrets and variables → Actions` 新增 `CALENDAR_ICS_URL`（粘贴 Apple `webcal://...` 或 Google `.ics` 完整链接），每天北京时间 06:00 自动拉取更新，也可在 Actions 页面随时点 **Run workflow** 手动触发。

> 在 `posts.json` 中还可以给文章/探索项加上 `"stage": "seedling" | "budding" | "evergreen"`，显示 Digital Garden 成长阶段徽章。

---

## 5. 分享照片与视频（`me/gallery.html`）

编辑 [`me/data/gallery.json`](data/gallery.json) 即可在影集页发布照片与视频：

- **发照片**：把压缩后的 `.jpg` / `.webp` 放到 `me/media/photos/`，然后新增一条 `"type": "photo"` 与 `"src": "media/photos/xxx.webp"`。
- **发短视频（建议 < 20MB）**：把 `.mp4` 放到 `me/media/videos/`，新增 `"type": "video"`、`"poster"`（封面图）和 `"videoSrc": "media/videos/xxx.mp4"`。
- **发长视频 / 4K Vlog**：传到 Bilibili 或 YouTube 后，直接把视频页面链接填进 `"embedUrl"`（自动解析 `BV` 号与 YouTube ID），点击即可全屏高清播放且不占 GitHub 仓库空间。

---

## 6. 中英双语支持（`*_en` 可选字段）

站点已全局支持 **EN / 中文** 无刷新切换（偏好持久化在 `localStorage('yaya-lang')`）：

- 在 `me/data/posts.json` 中，可按需添加可选英文对照字段：`title_en`、`excerpt_en`、`tags_en`、`markdown_en`（例如 `"markdown_en": "posts/my-post.en.md"`）。
- 在 `me/data/life-data.json` 中，可按需为 `currently`、`places`、`calendarLogs` 添加对应的 `*_en` 字段（如 `name_en`、`note_en`、`title_en`）。
- **只写单语也能正常工作**：若未填写 `*_en` 字段，英文模式会自动回退显示原文，不会留空。

---

## 6. 本地预览说明

因为浏览器禁止在 `file://` 协议下 `fetch('data/posts.json')`，本地预览请启动静态 HTTP 服务：

```bash
python3 -m http.server 8765
# 打开 http://localhost:8765/me/
```
