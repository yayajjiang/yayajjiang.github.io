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

点击标题后就会自动打开 `article-detail.html?id=my-new-post` 并渲染完整 Markdown。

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

## 4. 本地预览说明

因为浏览器禁止在 `file://` 协议下 `fetch('data/posts.json')`，本地预览请启动静态 HTTP 服务：

```bash
python3 -m http.server 8765
# 打开 http://localhost:8765/me/
```
