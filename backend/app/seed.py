"""Seed script: python -m app.seed [--force]

Creates the admin account (from config) plus a demo attendee and a catalogue of
future events so the Netflix-style browse page has something to show.
"""
import sys
from datetime import datetime, timedelta, timezone

from . import config, db
from .security import hash_password

IMG = "?auto=format&fit=crop&w={w}&q=80"


def _img(photo_id: str, width: int = 1600) -> str:
    return f"https://images.unsplash.com/{photo_id}{IMG.format(w=width)}"


def _at(days: int, hour: int = 19, minute: int = 30) -> str:
    """Build an evening event in the server's local timezone, stored as UTC."""
    local_now = datetime.now().astimezone()
    target = (local_now + timedelta(days=days)).replace(
        hour=hour, minute=minute, second=0, microsecond=0
    )
    return target.astimezone(timezone.utc).isoformat().replace("+00:00", "Z")


EVENTS = [
    {
        "code": "NX-2049",
        "name": "Neon Horizon: World Tour",
        "venue": "Madison Square Garden, New York",
        "category": "concert",
        "starts_at": _at(12, 20, 0),
        "price": 149.00,
        "seats_available": 240,
        "description": "A cinematic arena show of synthwave anthems, laser architecture and a live 12-piece band. One night only under the Neon Horizon.",
        "image_url": _img("photo-1470229722913-7c0e2dbbafd3"),
        "featured": True,
    },
    {
        "code": "NX-2050",
        "name": "Midnight Frequency Festival",
        "venue": "Pier 80, San Francisco",
        "category": "concert",
        "starts_at": _at(26, 18, 0),
        "price": 89.00,
        "seats_available": 520,
        "description": "Two stages, twelve artists and the bay at midnight. The west coast's loudest open-air festival returns.",
        "image_url": _img("photo-1501386761578-eac5c94b800a"),
    },
    {
        "code": "NX-2051",
        "name": "Acoustic Afterglow",
        "venue": "The Fillmore, Detroit",
        "category": "concert",
        "starts_at": _at(34, 20, 30),
        "price": 55.00,
        "seats_available": 180,
        "description": "An intimate stripped-back evening of acoustic sets, storytelling and candlelit strings.",
        "image_url": _img("photo-1493225457124-a3eb161ffa5f"),
    },
    {
        "code": "NX-2052",
        "name": "Pulse: Electro Night",
        "venue": "Printworks, London",
        "category": "concert",
        "starts_at": _at(41, 22, 0),
        "price": 72.00,
        "seats_available": 0,
        "description": "Warehouse techno with a 360-degree light rig. Sold out in 11 minutes last year - here is your second chance.",
        "image_url": _img("photo-1514320291840-2e0a9bf2a9ae"),
    },
    {
        "code": "SP-3301",
        "name": "City Rivals Derby",
        "venue": "MetLife Stadium, New Jersey",
        "category": "sports",
        "starts_at": _at(8, 17, 0),
        "price": 120.00,
        "seats_available": 860,
        "description": "The derby that splits the city. Ninety minutes, two rivals and a stadium that will not sit down.",
        "image_url": _img("photo-1461896836934-ffe607ba8211"),
        "featured": True,
    },
    {
        "code": "SP-3302",
        "name": "Grand Slam Finals Night",
        "venue": "Arthur Ashe Stadium, New York",
        "category": "sports",
        "starts_at": _at(19, 18, 0),
        "price": 210.00,
        "seats_available": 340,
        "description": "Under the lights, the final two battle for the title. Center court, final night, no second chances.",
        "image_url": _img("photo-1517466787929-bc90951d0974"),
    },
    {
        "code": "SP-3303",
        "name": "Ring of Fire Championship",
        "venue": "T-Mobile Arena, Las Vegas",
        "category": "sports",
        "starts_at": _at(30, 21, 0),
        "price": 175.00,
        "seats_available": 610,
        "description": "A stacked fight card headlined by the heavyweight title bout. The main event starts at midnight.",
        "image_url": _img("photo-1549719386-74dfcbf7dbed"),
    },
    {
        "code": "SP-3304",
        "name": "All-Star Weekend Showcase",
        "venue": "Chase Center, San Francisco",
        "category": "sports",
        "starts_at": _at(47, 19, 0),
        "price": 95.00,
        "seats_available": 1040,
        "description": "Skills, threes and the dunk contest. The league's brightest under one roof.",
        "image_url": _img("photo-1579952363873-27f3bade9f55"),
    },
    {
        "code": "CF-4101",
        "name": "FutureStack AI Summit",
        "venue": "Moscone Center, San Francisco",
        "category": "conference",
        "starts_at": _at(21, 9, 0),
        "price": 320.00,
        "seats_available": 430,
        "description": "Two days of frontier AI, developer tooling and product craft. 60 speakers, 4 stages, 1,500 builders.",
        "image_url": _img("photo-1540575467063-178a50c2df87"),
    },
    {
        "code": "CF-4102",
        "name": "Design Systems Live",
        "venue": "The Glasshouse, Austin",
        "category": "conference",
        "starts_at": _at(38, 10, 0),
        "price": 180.00,
        "seats_available": 260,
        "description": "A hands-on day for designers and engineers building products at scale. Workshops included.",
        "image_url": _img("photo-1505373877841-8d25f7d46678"),
    },
    {
        "code": "CF-4103",
        "name": "Founders on the Edge",
        "venue": "Conrad Tokyo, Tokyo",
        "category": "conference",
        "starts_at": _at(52, 9, 30),
        "price": 250.00,
        "seats_available": 190,
        "description": "Candid fireside chats with founders who survived the impossible. No pitch decks, just the real story.",
        "image_url": _img("photo-1515187029135-18ee286d815b"),
    },
    {
        "code": "TH-5201",
        "name": "The Last Train Home",
        "venue": "Gershwin Theatre, New York",
        "category": "theatre",
        "starts_at": _at(14, 19, 30),
        "price": 135.00,
        "seats_available": 95,
        "description": "A gripping new drama about the people we meet on the longest night of the year. Winner, Best New Play.",
        "image_url": _img("photo-1507924538820-ede94a04019d"),
        "featured": True,
    },
    {
        "code": "TH-5202",
        "name": "Echoes of the Stage",
        "venue": "National Theatre, London",
        "category": "theatre",
        "starts_at": _at(29, 19, 0),
        "price": 98.00,
        "seats_available": 150,
        "description": "A reimagined classic told through movement, live music and shadow. A limited three-week run.",
        "image_url": _img("photo-1485846234645-a62644f84728"),
    },
    {
        "code": "TH-5203",
        "name": "Late Night Laughs",
        "venue": "The Comedy Cellar, New York",
        "category": "theatre",
        "starts_at": _at(5, 21, 0),
        "price": 45.00,
        "seats_available": 70,
        "description": "A surprise line-up of the sharpest comics in the city. Phones away, drinks up, expectations high.",
        "image_url": _img("photo-1503095396549-807759245b35"),
    },
]


def seed(force: bool = False) -> None:
    connection = db.connect()
    try:
        db.init_db(connection)
        count = connection.execute("SELECT COUNT(*) AS count FROM events").fetchone()["count"]
        if count and not force:
            print(f"Seed skipped: {count} events already exist (use --force to add again).")
            return

        if force:
            connection.execute("DELETE FROM bookings")
            connection.execute("DELETE FROM events")

        existing_user = connection.execute(
            "SELECT id FROM users WHERE lower(email) = lower(?)", ("demo@eventix.dev",)
        ).fetchone()
        if existing_user is None:
            connection.execute(
                "INSERT INTO users (name, email, password_hash, role, created_at) "
                "VALUES (?, ?, ?, 'user', ?) ON CONFLICT DO NOTHING",
                ("Demo Attendee", "demo@eventix.dev", hash_password("Demo@123"), db.utc_now_iso()),
            )

        timestamp = db.utc_now_iso()
        for event in EVENTS:
            connection.execute(
                """INSERT INTO events
                   (code, name, venue, category, starts_at, price, seats_available, description, image_url, created_at)
                   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT DO NOTHING""",
                (
                    event["code"],
                    event["name"],
                    event["venue"],
                    event["category"],
                    event["starts_at"],
                    event["price"],
                    event["seats_available"],
                    event["description"],
                    event["image_url"],
                    timestamp,
                ),
            )
        connection.commit()
        print(f"Seeded {len(EVENTS)} events.")
        print(f"Admin login: {config.admin_email()} / {config.admin_password()}")
        print("Demo login:  demo@eventix.dev / Demo@123")
    finally:
        connection.close()


if __name__ == "__main__":
    seed(force="--force" in sys.argv)
