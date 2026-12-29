#!/usr/bin/env python3
"""
sync_gcal.py — Sync a Google Calendar (.ics URL or local .ics file) into me/data/life-data.json
with automatic activity emoji icons (🎾 🧗 🏸 🏓 🍽️ ☕ 🎬 🏛️ ✈️ ...) and privacy-first filtering.

Zero external dependencies (Python 3 standard library only).

Recommended privacy-safe workflow:
  1. In Google Calendar, create a dedicated calendar (e.g. "Yaya Life Log") OR tag public events with "#life".
  2. Copy its "Secret address in iCal format" (.ics URL) from Google Calendar Settings.
  3. Preview safely first:
       python3 scripts/sync_gcal.py "https://calendar.google.com/calendar/ical/.../basic.ics" --dry-run
  4. Sync and save into me/data/life-data.json:
       python3 scripts/sync_gcal.py "https://calendar.google.com/calendar/ical/.../basic.ics"
     (Optional: add --tag "#life" if syncing from your main calendar so private work meetings are skipped!)
"""

import argparse
import datetime as dt
import json
import pathlib
import re
import sys
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
LIFE_DATA_PATH = ROOT / "me" / "data" / "life-data.json"

# Keyword -> (emoji icon, category, intensity)
RULES = [
    # Sports
    (r"网球|tennis", "🎾", "sports", 3),
    (r"攀岩|抱石|climb|boulder", "🧗", "sports", 4),
    (r"羽毛球|羽球|badminton", "🏸", "sports", 3),
    (r"乒乓|table\s*tennis|ping\s*pong", "🏓", "sports", 3),
    (r"滑冰|溜冰|花滑|skat", "⛸️", "sports", 2),
    (r"徒步|爬山|登山|hik|trail", "🥾", "sports", 3),
    (r"跑步|慢跑|夜跑|马拉松|run|jog", "🏃", "sports", 3),
    (r"游泳|swim", "🏊", "sports", 3),
    (r"瑜伽|普拉提|拉伸|yoga|pilates", "🧘", "sports", 2),
    (r"骑行|单车|自行车|cycl|bike", "🚴", "sports", 3),
    (r"滑雪|雪场|ski|snowboard", "🎿", "sports", 4),
    (r"健身|撸铁|力量|核心|gym|workout|fitness", "💪", "sports", 3),
    # Social & Dining
    (r"聚餐|火锅|烧烤|烤肉|约饭|晚饭|午饭|干饭|brunch|dinner|lunch|hotpot|bbq|ramen|sushi|meal", "🍽️", "social", 3),
    (r"咖啡|coffee|cafe|下午茶|奶茶", "☕", "social", 2),
    (r"喝酒|微醺|酒局|酒吧|聚会|派对|party|drinks|bar", "🍻", "social", 3),
    (r"生日|庆生|birthday|cake", "🎂", "social", 3),
    (r"演唱会|音乐会|livehouse|ktv|演出|concert", "🎤", "social", 3),
    (r"桌游|剧本杀|密室|狼人杀|board\s*game", "🎲", "social", 2),
    (r"电影|影院|首映|movie|cinema|film", "🎬", "social", 2),
    # Culture & Travel
    (r"看展|展览|美术馆|博物馆|画展|museum|gallery|exhibition", "🏛️", "travel", 2),
    (r"摄影|拍照|扫街|photo", "📷", "travel", 2),
    (r"飞机|航班|旅行|旅游|flight|trip|travel", "✈️", "travel", 3),
    # Reading & Writing
    (r"写作|文章|博客|blog|essay|write", "✍️", "writing", 3),
    (r"读书|阅读|book|read", "📚", "reading", 2),
]


def load_ics_text(source: str) -> str:
    if source.startswith("webcal://"):
        source = "https://" + source[len("webcal://"):]
    if source.startswith(("http://", "https://")):
        req = urllib.request.Request(source, headers={"User-Agent": "YayaLifeCalendarSync/1.0"})
        with urllib.request.urlopen(req, timeout=20) as resp:
            return resp.read().decode("utf-8", errors="replace")
    return pathlib.Path(source).read_text(encoding="utf-8")


def unfold_ics_lines(raw: str) -> list[str]:
    lines = raw.replace("\r\n", "\n").replace("\r", "\n").split("\n")
    unfolded: list[str] = []
    for line in lines:
        if line.startswith((" ", "\t")) and unfolded:
            unfolded[-1] += line[1:]
        else:
            unfolded.append(line)
    return unfolded


def unescape_ics(val: str) -> str:
    return (
        val.replace("\\n", " ")
        .replace("\\N", " ")
        .replace("\\,", ",")
        .replace("\\;", ";")
        .replace("\\\\", "\\")
        .strip()
    )


def parse_dtstart(val: str) -> tuple[str, str]:
    """Return (YYYY-MM-DD, HH:MM or '') from DTSTART value."""
    m = re.match(r"^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})\d{2}(Z)?)?$", val.strip())
    if not m:
        return "", ""
    y, mo, d, hh, mm, z = m.groups()
    if hh is None:
        return f"{y}-{mo}-{d}", ""
    if z == "Z":
        # Convert UTC timestamp to Beijing Time (UTC+8)
        utc_dt = dt.datetime(int(y), int(mo), int(d), int(hh), int(mm), tzinfo=dt.timezone.utc)
        bj_dt = utc_dt.astimezone(dt.timezone(dt.timedelta(hours=8)))
        return bj_dt.strftime("%Y-%m-%d"), bj_dt.strftime("%H:%M")
    return f"{y}-{mo}-{d}", f"{hh}:{mm}"


def classify_event(summary: str, desc: str) -> tuple[str, str, int]:
    hay = f"{summary} {desc}"
    # If the user already started the calendar event title with an emoji, preserve it!
    leading_emoji = re.match(r"^([\U0001F300-\U0001FAFF\u2600-\u27BF][\uFE0F\u200D\U0001F3FB-\U0001F3FF]*)", summary.strip())
    explicit_icon = leading_emoji.group(1) if leading_emoji else ""
    for pattern, icon, cat, intensity in RULES:
        if re.search(pattern, hay, re.IGNORECASE):
            return explicit_icon or icon, cat, intensity
    return explicit_icon or "✨", "exploring", 2


def parse_events(raw_ics: str, required_tag: str = "", months_back: int = 12) -> list[dict]:
    lines = unfold_ics_lines(raw_ics)
    events: list[dict] = []
    cur: dict | None = None

    for line in lines:
        if line == "BEGIN:VEVENT":
            cur = {}
        elif line == "END:VEVENT" and cur is not None:
            events.append(cur)
            cur = None
        elif cur is not None and ":" in line:
            key_part, val = line.split(":", 1)
            key = key_part.split(";", 1)[0].upper()
            cur[key] = unescape_ics(val)

    cutoff = (dt.date.today() - dt.timedelta(days=months_back * 31)).isoformat()
    out: list[dict] = []

    for ev in events:
        summary = ev.get("SUMMARY", "").strip()
        desc = ev.get("DESCRIPTION", "").strip()
        loc = ev.get("LOCATION", "").strip()
        date_str, time_str = parse_dtstart(ev.get("DTSTART", ""))
        if not summary or not date_str or date_str < cutoff:
            continue
        if required_tag and required_tag.lower() not in f"{summary} {desc}".lower():
            continue

        icon, cat, intensity = classify_event(summary, desc)
        clean_title = summary.replace(required_tag, "").strip() if required_tag else summary
        # Strip leading duplicate emoji from title since the icon is stored cleanly in `icon`
        if clean_title.startswith(icon):
            clean_title = clean_title[len(icon):].strip()

        note = desc.replace(required_tag, "").strip() if required_tag else desc
        if loc and loc not in note:
            note = f"{loc} · {note}".strip(" ·")

        entry = {
            "date": date_str,
            "category": cat,
            "icon": icon,
            "title": clean_title or summary,
            "title_en": clean_title or summary,
            "note": note[:120],
            "note_en": note[:120],
            "intensity": intensity,
            "source": "gcal",
        }
        if time_str:
            entry["time"] = time_str
        out.append(entry)

    out.sort(key=lambda x: (x["date"], x.get("time", "")))
    return out


def main() -> int:
    parser = argparse.ArgumentParser(description="Sync Google Calendar (.ics) into me/data/life-data.json")
    parser.add_argument("source", help="Google Calendar secret/public .ics URL or local .ics file path")
    parser.add_argument("--tag", default="", help="Optional tag filter (e.g. '#life') to import only tagged events")
    parser.add_argument("--months", type=int, default=12, help="How many months back to import (default: 12)")
    parser.add_argument("--dry-run", action="store_true", help="Print parsed events without modifying life-data.json")
    args = parser.parse_args()

    raw = load_ics_text(args.source)
    synced = parse_events(raw, required_tag=args.tag, months_back=args.months)
    print(f"Parsed {len(synced)} events from Google Calendar.")
    for item in synced[-15:]:
        print(f"  {item['date']} {item.get('time', '     ')} {item['icon']} [{item['category']}] {item['title']}")

    if args.dry_run:
        print("\nDry run complete — me/data/life-data.json was not modified.")
        return 0

    data = json.loads(LIFE_DATA_PATH.read_text(encoding="utf-8"))
    manual = [x for x in data.get("calendarLogs", []) if x.get("source") != "gcal"]
    merged = manual + synced
    merged.sort(key=lambda x: (x.get("date", ""), x.get("time", "")))
    data["calendarLogs"] = merged

    LIFE_DATA_PATH.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Updated {LIFE_DATA_PATH} (manual={len(manual)}, gcal={len(synced)}, total={len(merged)}).")
    return 0


if __name__ == "__main__":
    sys.exit(main())
