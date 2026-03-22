#!/usr/bin/env python3

import sqlite3
import urllib.request
from pathlib import Path

EASYPRIVACY_URL = "https://easylist.to/easylist/easyprivacy.txt"

HARDCODED_DOMAINS = [
    ("graph.facebook.com", "analytics", "Meta", "Facebook app analytics & events"),
    ("googleads.g.doubleclick.net", "ads", "Google", "Google display advertising network"),
    ("sb.scorecardresearch.com", "analytics", "Comscore", "Audience measurement & analytics"),
    ("api.appsflyer.com", "analytics", "AppsFlyer", "Mobile attribution & analytics"),
    ("sdk.moengage.com", "marketing", "MoEngage", "Customer engagement platform"),
    ("clevertap-prod.com", "marketing", "CleverTap", "User analytics & engagement India"),
    ("app-measurement.com", "analytics", "Google", "Firebase Analytics measurement"),
    ("firebase-settings.crashlytics.com", "analytics", "Google", "Firebase crash reporting"),
    ("amplitude.com", "analytics", "Amplitude", "Product analytics platform"),
    ("mixpanel.com", "analytics", "Mixpanel", "User behaviour analytics"),
    ("adjust.com", "analytics", "Adjust", "Mobile measurement platform"),
    ("branch.io", "analytics", "Branch", "Mobile linking & attribution"),
    ("hotjar.com", "analytics", "Hotjar", "Session recording & heatmaps"),
    ("mqtt-mini.facebook.com", "telemetry", "Meta", "Facebook background telemetry"),
    ("pixel.facebook.com", "ads", "Meta", "Facebook conversion tracking"),
    ("in.appcenter.ms", "analytics", "Microsoft", "App crash & analytics reporting"),
    ("datadog-hq.com", "monitoring", "Datadog", "Application performance monitoring"),
    ("sentry.io", "monitoring", "Sentry", "Error & performance monitoring"),
    ("segment.io", "analytics", "Segment", "Customer data platform"),
    ("segment.com", "analytics", "Segment", "Customer data pipeline"),
]


def parse_easyprivacy_domains() -> set[str]:
    with urllib.request.urlopen(EASYPRIVACY_URL, timeout=30) as response:
        content = response.read().decode("utf-8", errors="ignore")

    domains: set[str] = set()
    for raw_line in content.splitlines():
        line = raw_line.strip()
        if not (line.startswith("||") and line.endswith("^")):
            continue

        domain = line[2:-1].strip().lower()
        if not domain:
            continue
        if "/" in domain or "*" in domain:
            continue
        if "." not in domain:
            continue

        domains.add(domain)

    return domains


def build_database(db_path: Path) -> int:
    if db_path.exists():
        db_path.unlink()

    conn = sqlite3.connect(db_path)
    try:
        cursor = conn.cursor()
        cursor.execute(
            """
            CREATE TABLE trackers (
                domain TEXT PRIMARY KEY,
                category TEXT,
                owner TEXT,
                description TEXT
            )
            """
        )

        easyprivacy_domains = parse_easyprivacy_domains()
        cursor.executemany(
            "INSERT OR IGNORE INTO trackers(domain, category, owner, description) VALUES (?, ?, ?, ?)",
            [
                (domain, "tracker", "EasyList", "Known tracking domain")
                for domain in sorted(easyprivacy_domains)
            ],
        )

        cursor.executemany(
            "INSERT OR IGNORE INTO trackers(domain, category, owner, description) VALUES (?, ?, ?, ?)",
            HARDCODED_DOMAINS,
        )

        conn.commit()

        cursor.execute("SELECT COUNT(*) FROM trackers")
        count = int(cursor.fetchone()[0])
        return count
    finally:
        conn.close()


def main() -> None:
    project_root = Path(__file__).resolve().parent.parent
    assets_dir = project_root / "android" / "app" / "src" / "main" / "assets"
    assets_dir.mkdir(parents=True, exist_ok=True)

    db_path = assets_dir / "trackers.db"
    count = build_database(db_path)

    print(f"Built trackers database at {db_path}")
    print(f"Total domains inserted: {count}")


if __name__ == "__main__":
    main()
