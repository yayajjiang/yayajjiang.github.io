# 2 分钟开启免登录全网留言墙（Cloudflare Workers + KV，永久免费）

这套后端完全运行在 Cloudflare 免费套餐（每天 10 万次请求、永不休眠），访客**无需登录任何账号**即可在 `/me/guestbook.html` 留下纸条与今日心情共鸣。

## 部署步骤

1. 登录 [dash.cloudflare.com](https://dash.cloudflare.com) → 左侧 **Storage & Databases → KV** → 点 **Create a namespace**，名字填 `yaya-guestbook`。
2. 左侧 **Workers & Pages → Create → Create Worker**，名字填 `yaya-guestbook`，点 Deploy 后点 **Edit code**，把 [`guestbook-worker.js`](guestbook-worker.js) 里的全部代码粘贴进去并点击 **Deploy**。
3. 在该 Worker 的 **Settings → Bindings → Add binding → KV Namespace**：
   - Variable name：`GUESTBOOK_KV`
   - KV namespace：选择刚创建的 `yaya-guestbook`
4. （可选）在 **Settings → Variables and Secrets** 添加一个 Secret `ADMIN_TOKEN`（自己设一个密码，以后可以 `curl -X DELETE -H "Authorization: Bearer 你的密码" https://你的worker/notes/条目ID` 删除任意留言）。
5. 复制你的 Worker 地址（如 `https://yaya-guestbook.你的子域.workers.dev`），填进 `me/guestbook.js` 顶部的 `GUESTBOOK_API_URL` 并 `git push` 即可全网生效！
