"""Refresh data/github.json from public GitHub data. Standard library only.

Contributions come from the public profile calendar, repositories from the REST
API. If either looks wrong the script exits without touching the saved file.
"""
from __future__ import annotations

import json
import os
import re
import urllib.request
from datetime import date, timedelta
from pathlib import Path

USER = "rivindu-ashinsa"
# The profile README and this site would otherwise always sit at the top.
SKIP = {USER, f"{USER}.github.io"}
OUT = Path(__file__).resolve().parents[1] / "data/github.json"


def get(url: str) -> str:
    headers = {"User-Agent": "portfolio-activity"}
    token = os.environ.get("GITHUB_TOKEN")
    if token and url.startswith("https://api.github.com/"):
        headers["Authorization"] = f"Bearer {token}"
    with urllib.request.urlopen(urllib.request.Request(url, headers=headers), timeout=30) as res:
        return res.read().decode("utf-8")


def contributions() -> dict:
    html = get(f"https://github.com/users/{USER}/contributions")
    counts = {
        cell: int(n.replace(",", "")) if n != "No" else 0
        for cell, n in re.findall(r'<tool-tip[^>]*\bfor="([^"]+)"[^>]*>\s*(No|[\d,]+) contribution', html)
    }
    days = {}
    for tag in re.findall(r"<td[^>]*data-date[^>]*>", html):
        day = re.search(r'data-date="([^"]+)"', tag)[1]
        cell = re.search(r'\bid="([^"]+)"', tag)[1]
        level = int(re.search(r'data-level="(\d)"', tag)[1])
        days[day] = (counts[cell], level)

    ordered = sorted(days)
    if len(ordered) < 360:
        raise SystemExit(f"Expected a year of days, got {len(ordered)}")
    start = date.fromisoformat(ordered[0])
    if ordered != [(start + timedelta(i)).isoformat() for i in range(len(ordered))]:
        raise SystemExit("Contribution calendar has gaps")
    return {
        "start": ordered[0],
        "total": sum(days[d][0] for d in ordered),
        "counts": [days[d][0] for d in ordered],
        "levels": "".join(str(days[d][1]) for d in ordered),
    }


def repos() -> list[dict]:
    found = json.loads(get(f"https://api.github.com/users/{USER}/repos?sort=pushed&per_page=100"))
    return [
        {
            "name": repo["name"],
            "href": repo["html_url"],
            "description": repo["description"] or "",
            "language": repo["language"] or "",
            "pushed": repo["pushed_at"][:10],
        }
        for repo in found
        if not repo["fork"] and not repo["archived"] and repo["name"] not in SKIP
    ][:9]


def main() -> None:
    data = {
        "user": USER,
        "href": f"https://github.com/{USER}",
        "contributions": contributions(),
        "repos": repos(),
    }
    OUT.write_text(json.dumps(data, ensure_ascii=False) + "\n", encoding="utf-8", newline="\n")
    print(f"{data['contributions']['total']} contributions, {len(data['repos'])} repos")


if __name__ == "__main__":
    main()
