#!/usr/bin/env python3
"""
Sync Yaya's Daily Thinking & Editorial essays from yaya_website to:
  1. Obsidian Vault (/Users/yaya/Documents/Obsidian Vault):
     - 每日美学/ (00-MOC-每日美学总览.md + articles/)
     - 东方文脉/ (00-MOC-东方文脉总览.md + articles/)
     - AI与人的价值/ (00-MOC-AI与人的价值总览.md + articles/)
     - 每周思维合辑/ (00-MOC-每周思维合辑总览.md + articles/)
     - 00-MOC-Yaya知识库总图.md (Master Map of Content linking all pillars incl. ZPD & Prompts)
  2. RSS 2.0 Feed (/Users/yaya/Documents/GitHub/yaya_website/rss.xml)

Safe & idempotent: only touches managed folders/files inside Obsidian Vault and rss.xml.
"""

from __future__ import annotations

import datetime as dt
import email.utils
import json
import pathlib
import xml.sax.saxutils as saxutils

SITE_ROOT = pathlib.Path("/Users/yaya/Documents/GitHub/yaya_website")
POSTS_JSON = SITE_ROOT / "me/data/posts.json"
RSS_PATH = SITE_ROOT / "rss.xml"
SITE_URL = "https://yayajjiang.github.io"
OBSIDIAN_VAULT = pathlib.Path("/Users/yaya/Documents/Obsidian Vault")

CATEGORY_VAULT_MAP = {
    "aesthetics": {
        "dir": "每日美学",
        "moc": "00-MOC-每日美学总览.md",
        "title": "每日美学总览 · Daily Aesthetics MOC",
        "desc": "每天 06:00（北京时间）围绕界面与排印、东西方审美哲学、建筑艺术史、电影光影自动策展，并同步发布至 `/me/daily.html#aesthetics`。",
        "web_path": "/me/aesthetics.html",
    },
    "classics": {
        "dir": "温故知新",
        "moc": "00-MOC-温故知新总览.md",
        "title": "温故知新 · 国学与处世总览 · Timeless Classics MOC",
        "desc": "每天 06:10（北京时间）围绕易经八卦、论语诸子、管子与盐铁论经世、为人处事心法、二十四节气中国色自动精读，并同步发布至 `/me/daily.html#classics`。",
        "web_path": "/me/classics.html",
    },
    "meaning": {
        "dir": "AI与人的价值",
        "moc": "00-MOC-AI与人的价值总览.md",
        "title": "AI 与人的价值总览 · Human Value & Meaning MOC",
        "desc": "每天 06:20（北京时间）围绕存在意义、人的主体性、爱与关系、具身在场探讨 AI 时代的人类不可替代价值，并同步发布至 `/me/daily.html#meaning`。",
        "web_path": "/me/daily.html#meaning",
    },
    "wellness": {
        "dir": "身心与食养",
        "moc": "00-MOC-身心与食养总览.md",
        "title": "身心与食养 · 好好养自己总览 · Body & Mind MOC",
        "desc": "每天 06:30（北京时间）围绕营养食养、科学健身与球类体能、睡眠精力修复、情绪稳态自动沉淀，并同步发布至 `/me/daily.html#wellness`。",
        "web_path": "/me/daily.html#wellness",
    },
    "wealth": {
        "dir": "金融与自我管理",
        "moc": "00-MOC-金融与自我管理总览.md",
        "title": "金融与自我管理总览 · Finance & Self MOC",
        "desc": "每天 06:40（北京时间）围绕个人金融、复利与安全边际、经济周期、深度工作与习惯系统自动沉淀，并同步发布至 `/me/daily.html#wealth`。",
        "web_path": "/me/daily.html#wealth",
    },
    "lifehacks": {
        "dir": "生活小巧思",
        "moc": "00-MOC-生活小巧思总览.md",
        "title": "生活小巧思总览 · Everyday Life Craft MOC",
        "desc": "每天 06:50（北京时间）围绕空间收纳动线、拍照与穿搭色彩、效率工具与低成本幸福感自动沉淀，并同步发布至 `/me/daily.html#lifehacks`。",
        "web_path": "/me/daily.html#lifehacks",
    },
    "picks": {
        "dir": "每日艺文馆",
        "moc": "00-MOC-每日艺文馆总览.md",
        "title": "每日艺文馆 · 一影一书一乐一画一物 · Daily Picks MOC",
        "desc": "每天 07:00（北京时间）参考 Google Arts & Culture、世界影史、经典书单与音乐馆藏，每日精选推荐一部电影、一本书、一首音乐、一幅画与一件惊喜彩蛋，并同步发布至 `/me/daily.html#picks`。",
        "web_path": "/me/daily.html#picks",
    },
    "weekly": {
        "dir": "每周思维合辑",
        "moc": "00-MOC-每周思维合辑总览.md",
        "title": "每周思维连线合辑 · Weekly Synthesis MOC",
        "desc": "每周日 07:05（北京时间）将一周的认知边界、美学、温故知新、人的价值与好好养自己串联为跨学科思维地图，并同步发布至 `/me/daily.html#weekly`。",
        "web_path": "/me/daily.html#weekly",
    },
}


def yaml_escape(val: str) -> str:
    s = str(val or "").replace("\\", "\\\\").replace('"', '\\"')
    return f'"{s}"'


def build_obsidian_note(post: dict, body: str) -> str:
    tags = post.get("tags") or []
    palette = post.get("palette") or []
    lines = [
        "---",
        f'id: {yaml_escape(post.get("id", ""))}',
        f'title: {yaml_escape(post.get("title", ""))}',
        f'date: {post.get("date", "")}',
        f'category: {post.get("category", "")}',
        f'pillar: {post.get("pillar", "")}',
        f'concept: {yaml_escape(post.get("concept", ""))}',
        f'domain: {yaml_escape(post.get("domain", ""))}',
        f'stage: {post.get("stage", "seedling")}',
        f'source_url: {yaml_escape(SITE_URL + "/me/article-detail.html?id=" + str(post.get("id", "")))}',
    ]
    if tags:
        lines.append("tags:")
        for t in tags:
            lines.append(f"  - {yaml_escape(t)}")
    if palette:
        lines.append("palette:")
        for c in palette:
            lines.append(f"  - {yaml_escape(c)}")
    lines.append("---")
    lines.append("")
    lines.append(f'# {post.get("title", "")}')
    lines.append("")
    if post.get("excerpt"):
        lines.append(f'> **摘要**：{post["excerpt"]}')
        lines.append("")
    if post.get("design_practice"):
        lines.append(f'> **核心思辨 / 迁移练习**：{post["design_practice"]}')
        lines.append("")
    lines.append(body.strip())
    lines.append("")
    lines.append("---")
    lines.append(f'- 线上阅读：[Yaya Daily Space]({SITE_URL}/me/article-detail.html?id={post.get("id", "")})')
    lines.append("")
    return "\n".join(lines)


def sync_obsidian(posts: list[dict]) -> dict[str, int]:
    counts: dict[str, int] = {}
    if not OBSIDIAN_VAULT.exists():
        print(f"Obsidian vault not found at {OBSIDIAN_VAULT}, skipping Obsidian sync.")
        return counts

    now_str = dt.datetime.now().strftime("%Y-%m-%d %H:%M")

    for cat, cfg in CATEGORY_VAULT_MAP.items():
        cat_posts = [p for p in posts if p.get("category") == cat]
        counts[cat] = len(cat_posts)
        if not cat_posts and cat == "weekly":
            # Still create folder & MOC so the vault structure is ready
            pass

        folder = OBSIDIAN_VAULT / cfg["dir"]
        articles_dir = folder / "articles"
        articles_dir.mkdir(parents=True, exist_ok=True)

        rows = []
        for p in cat_posts:
            md_rel = p.get("markdown")
            if not md_rel:
                continue
            src_md = SITE_ROOT / "me" / md_rel
            if not src_md.exists():
                continue
            body = src_md.read_text(encoding="utf-8")
            note_name = f'{p["id"]}.md'
            note_path = articles_dir / note_name
            note_path.write_text(build_obsidian_note(p, body), encoding="utf-8")

            link_target = f'articles/{p["id"]}'
            safe_title = str(p.get("title", "")).replace("|", "｜")
            concept = str(p.get("concept", "—")).replace("|", "｜")
            domain = str(p.get("domain", "—")).replace("|", "｜")
            rows.append(
                f'| `{p.get("date", "")}` | [[{link_target}\\|{safe_title}]] | {concept} | {domain} |'
            )

        moc_lines = [
            "---",
            f'title: {yaml_escape(cfg["title"])}',
            f"updated: {now_str}",
            f"total_articles: {len(cat_posts)}",
            "---",
            "",
            f'# {cfg["title"]}',
            "",
            f'> {cfg["desc"]}',
            "",
            f'- 返回总图：[[../00-MOC-Yaya知识库总图|Yaya 个人知识库总图]]',
            f'- 线上专栏：[yaya_website]({SITE_URL}{cfg["web_path"]})',
            f'- 累计篇目：**{len(cat_posts)} 篇**',
            "",
            "## 篇目索引（按日期倒序）",
            "",
            "| 日期 | 篇目 | 核心概念 | 领域维度 |",
            "| --- | --- | --- | --- |",
        ]
        if rows:
            moc_lines.extend(rows)
        else:
            moc_lines.append("| — | 敬请期待下一期自动更新 | — | — |")
        moc_lines.append("")
        (folder / cfg["moc"]).write_text("\n".join(moc_lines), encoding="utf-8")

    # Master Vault MOC linking all daily pillars together
    zpd_count = len([p for p in posts if p.get("category") == "zpd"])
    master_lines = [
        "---",
        'title: "Yaya 个人知识库总图 · Master MOC"',
        f"updated: {now_str}",
        "---",
        "",
        "# Yaya 个人知识库总图（Work × Life × Daily）",
        "",
        "> 个人网站 `yaya_website`（[yayajjiang.github.io/me/daily.html](https://yayajjiang.github.io/me/daily.html)）与 Obsidian 本地知识库双向沉淀总入口。",
        "",
        "## 每日清晨自动沉淀专栏",
        "",
        "| 时间 | 知识库模块 | 本地 MOC 入口 | 当前累计 |",
        "| --- | --- | --- | --- |",
        f"| `05:00` | 🧠 认知边界 ZPD | [[ZPD-认知边界/00-MOC-认知边界总览\\|认知边界总览]] | {zpd_count} 篇 |",
        "| `05:15` | 💡 Prompt 百宝箱 | `Prompt-百宝箱/` | 持续更新 |",
        f"| `06:00` | ◈ 每日美学 | [[每日美学/00-MOC-每日美学总览\\|每日美学总览]] | {counts.get('aesthetics', 0)} 篇 |",
        f"| `06:10` | 🏮 温故知新 | [[温故知新/00-MOC-温故知新总览\\|温故知新总览]] | {counts.get('classics', 0)} 篇 |",
        f"| `06:20` | 🕊️ AI 与人的价值 | [[AI与人的价值/00-MOC-AI与人的价值总览\\|AI 与人的价值总览]] | {counts.get('meaning', 0)} 篇 |",
        f"| `06:30` | 🌿 身心与食养 | [[身心与食养/00-MOC-身心与食养总览\\|身心与食养总览]] | {counts.get('wellness', 0)} 篇 |",
        f"| `06:40` | 🪙 金融与自我管理 | [[金融与自我管理/00-MOC-金融与自我管理总览\\|金融与自我管理总览]] | {counts.get('wealth', 0)} 篇 |",
        f"| `06:50` | ✨ 生活小巧思 | [[生活小巧思/00-MOC-生活小巧思总览\\|生活小巧思总览]] | {counts.get('lifehacks', 0)} 篇 |",
        f"| `07:00` | 🎨 每日艺文馆 | [[每日艺文馆/00-MOC-每日艺文馆总览\\|每日艺文馆总览]] | {counts.get('picks', 0)} 篇 |",
        f"| `周日 07:05` | 🧭 每周思维合辑 | [[每周思维合辑/00-MOC-每周思维合辑总览\\|每周思维合辑总览]] | {counts.get('weekly', 0)} 篇 |",
        "",
        "## 使用方式",
        "- 每日文章由自动化脚本同步写入对应文件夹，并自动更新各模块的 `00-MOC` 索引。",
        "- 在网页阅读器中写下的「一句话感悟」，可一键复制为 Markdown 粘贴进任意对应笔记底部。",
        "",
    ]
    (OBSIDIAN_VAULT / "00-MOC-Yaya知识库总图.md").write_text(
        "\n".join(master_lines), encoding="utf-8"
    )
    return counts


def parse_rfc822(date_str: str) -> str:
    try:
        parsed = dt.datetime.strptime(date_str[:10], "%Y-%m-%d").replace(
            hour=6, minute=30, tzinfo=dt.timezone(dt.timedelta(hours=8))
        )
    except Exception:
        parsed = dt.datetime.now(dt.timezone(dt.timedelta(hours=8)))
    return email.utils.format_datetime(parsed)


def generate_rss(posts: list[dict]) -> int:
    feed_posts = [
        p
        for p in posts
        if p.get("markdown")
        or p.get("category") in {"daily", "meaning", "aesthetics", "classics", "wellness", "wealth", "lifehacks", "picks", "zpd", "weekly", "articles"}
    ]
    feed_posts.sort(key=lambda p: str(p.get("date", "")), reverse=True)
    now_rfc = email.utils.format_datetime(
        dt.datetime.now(dt.timezone(dt.timedelta(hours=8)))
    )

    items_xml = []
    for p in feed_posts[:40]:
        pid = str(p.get("id", ""))
        link = f"{SITE_URL}/me/article-detail.html?id={pid}"
        title = saxutils.escape(str(p.get("title", "Untitled")))
        desc = saxutils.escape(str(p.get("excerpt", "")))
        cat = saxutils.escape(str(p.get("category", "daily")))
        pub_date = parse_rfc822(str(p.get("date", "")))
        items_xml.append(
            "    <item>\n"
            f"      <title>{title}</title>\n"
            f"      <link>{saxutils.escape(link)}</link>\n"
            f"      <guid isPermaLink=\"true\">{saxutils.escape(link)}</guid>\n"
            f"      <pubDate>{pub_date}</pubDate>\n"
            f"      <category>{cat}</category>\n"
            f"      <description>{desc}</description>\n"
            "    </item>"
        )

    rss_xml = (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">\n'
        "  <channel>\n"
        "    <title>Yaya's Daily Space · 认知、美学、东方文脉与人的价值</title>\n"
        f"    <link>{SITE_URL}/me/daily.html</link>\n"
        "    <description>Yaya Jiang's daily curated essays on interdisciplinary ZPD, aesthetics, Chinese classics &amp; conduct, and human meaning in the age of AI.</description>\n"
        "    <language>zh-CN</language>\n"
        f"    <lastBuildDate>{now_rfc}</lastBuildDate>\n"
        f'    <atom:link href="{SITE_URL}/rss.xml" rel="self" type="application/rss+xml" />\n'
        + "\n".join(items_xml)
        + "\n  </channel>\n"
        "</rss>\n"
    )
    RSS_PATH.write_text(rss_xml, encoding="utf-8")
    return len(feed_posts[:40])


def main() -> None:
    posts = json.loads(POSTS_JSON.read_text(encoding="utf-8"))
    counts = sync_obsidian(posts)
    rss_n = generate_rss(posts)
    print(f"Obsidian synced: {counts}")
    print(f"RSS generated: {RSS_PATH} ({rss_n} items)")


if __name__ == "__main__":
    main()
