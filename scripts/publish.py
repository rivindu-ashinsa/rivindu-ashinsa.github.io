"""Add a daily note or a LinkedIn post to the site.

    python scripts/publish.py daily "Title" "What happened today" --tags "MCP, Python"
    python scripts/publish.py linkedin "Title" "Opening lines" --url https://www.linkedin.com/posts/...

The publish workflow calls `python scripts/publish.py issue`, which reads the same
fields from a GitHub issue form (ISSUE_TITLE, ISSUE_BODY, ISSUE_DATE, ISSUE_NUMBER).
"""
from __future__ import annotations

import argparse
import json
import os
import re
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRI_LANKA = timezone(timedelta(hours=5, minutes=30))
POST_URL = re.compile(r"https://([a-z]+\.)?linkedin\.com/(posts|feed/update|pulse)/[^\s\"'<>]+")
IMAGE = re.compile(r'!\[[^\]]*\]\((https://[^)\s"]+)\)|<img[^>]*\bsrc="(https://[^"]+)"[^>]*>')


def add(kind: str, title: str, text: str, tags: str = "", url: str = "", day: str = "", ident: str = "") -> bool:
    title, text, url = title.strip(), text.strip(), url.strip()
    if not title or not text:
        raise SystemExit("A title and some text are both required.")
    if kind == "linkedin":
        if not POST_URL.fullmatch(url):
            raise SystemExit("That is not a LinkedIn post link. On the post, use the ... menu, then 'Copy link to post'.")
        url = url.split("?")[0]

    day = date.fromisoformat(day).isoformat() if day else datetime.now(SRI_LANKA).date().isoformat()
    item = {"id": ident or f"{kind}-{datetime.now(SRI_LANKA):%Y%m%d%H%M%S}", "date": day, "title": title}

    image = IMAGE.search(text)
    if image:
        item["image"] = image[1] or image[2]
        item["imageAlt"] = title
        text = IMAGE.sub("", text).strip()
    item["excerpt" if kind == "linkedin" else "text"] = text
    item["tags"] = [tag.strip() for tag in tags.split(",") if tag.strip()]
    if kind == "linkedin":
        item["href"] = url

    path = ROOT / f"data/{kind}.json"
    data = json.loads(path.read_text(encoding="utf-8"))
    if any(old["id"] == item["id"] for old in data["items"]):
        print("Already published.")
        return False
    data["items"].insert(0, item)
    data["items"].sort(key=lambda entry: entry["date"], reverse=True)
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8", newline="\n")
    print(f"Added to data/{kind}.json: {title}")
    return True


def from_issue() -> None:
    heading, body = os.environ["ISSUE_TITLE"], os.environ["ISSUE_BODY"].replace("\r\n", "\n")
    kind, title = re.fullmatch(r"\[(daily|linkedin)\]\s*(.*)", heading.strip()).groups()
    parts = re.split(r"^### (Post link|Text|Tags)\n", body, flags=re.M)
    fields = {k: "" if v.strip() == "_No response_" else v for k, v in zip(parts[1::2], parts[2::2])}
    opened = datetime.fromisoformat(os.environ["ISSUE_DATE"].replace("Z", "+00:00")).astimezone(SRI_LANKA)
    add(
        kind, title, fields.get("Text", ""), fields.get("Tags", ""), fields.get("Post link", ""),
        opened.date().isoformat(), f"issue-{os.environ['ISSUE_NUMBER']}",
    )


def main() -> None:
    parser = argparse.ArgumentParser(description="Publish a note or a LinkedIn post")
    kinds = parser.add_subparsers(dest="kind", required=True)
    for kind in ("daily", "linkedin"):
        sub = kinds.add_parser(kind)
        sub.add_argument("title")
        sub.add_argument("text")
        sub.add_argument("--tags", default="", help="comma separated")
        sub.add_argument("--date", default="", help="YYYY-MM-DD, today if omitted")
        if kind == "linkedin":
            sub.add_argument("--url", required=True)
    kinds.add_parser("issue")
    args = parser.parse_args()
    if args.kind == "issue":
        from_issue()
    else:
        add(args.kind, args.title, args.text, args.tags, getattr(args, "url", ""), args.date)


if __name__ == "__main__":
    main()
