import logging
from typing import Any

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.security import hash_password
from app.db.session import SessionLocal, init_db
from app.models.listing import Listing
from app.models.review import Review
from app.models.user import User, UserRole

logger = logging.getLogger(__name__)

DEMO_USERS: list[dict[str, Any]] = [
    {
        "name": "Maya Patel",
        "email": "guest@example.com",
        "password": "Guest@123",
        "role": UserRole.GUEST.value,
        "avatar_url": "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=200&q=80",
        "bio": "Design enthusiast exploring cozy cabins and coastal retreats.",
        "is_superhost": False,
    },
    {
        "name": "Clara Bennett",
        "email": "clara.host@example.com",
        "password": "Host@123",
        "role": UserRole.HOST.value,
        "avatar_url": "https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=200&q=80",
        "bio": "Architect and Superhost sharing warm, thoughtfully restored homes.",
        "is_superhost": True,
    },
    {
        "name": "Daniel Morales",
        "email": "daniel.host@example.com",
        "password": "Host@123",
        "role": UserRole.HOST.value,
        "avatar_url": "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80",
        "bio": "Outdoor lover hosting mountain cabins and desert escapes.",
        "is_superhost": True,
    },
    {
        "name": "Arjun Mehta",
        "email": "arjun.guest@example.com",
        "password": "Guest@123",
        "role": UserRole.GUEST.value,
        "avatar_url": "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=200&q=80",
        "bio": "Weekend traveller who appreciates clean architecture and quiet mornings.",
        "is_superhost": False,
    },
    {
        "name": "Sophia Lin",
        "email": "sophia.guest@example.com",
        "password": "Guest@123",
        "role": UserRole.GUEST.value,
        "avatar_url": "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&w=200&q=80",
        "bio": "Remote product designer exploring scenic homes around the world.",
        "is_superhost": False,
    },
]

DEMO_LISTINGS: list[dict[str, Any]] = [
    {
        "host_email": "clara.host@example.com",
        "title": "Cliffside Glass Villa",
        "description": (
            "Floor-to-ceiling ocean views, heated infinity pool, and serene coastal breezes."
        ),
        "location": "Big Sur, California",
        "city": "Big Sur",
        "country": "United States",
        "property_type": "Villa",
        "price_per_night_cents": 48000,
        "cleaning_fee_cents": 9500,
        "max_guests": 6,
        "bedrooms": 3,
        "beds": 3,
        "bathrooms": 2.5,
        "image_url": "https://images.unsplash.com/photo-1613490493576-7fde63acd811?auto=format&fit=crop&w=1000&q=80",
        "image_urls": [
            "https://images.unsplash.com/photo-1613490493576-7fde63acd811?auto=format&fit=crop&w=1200&q=80",
            "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1000&q=80",
            "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1000&q=80",
        ],
        "amenities": ["Ocean view", "Pool", "Wifi", "Kitchen", "Free parking", "Workspace"],
        "rating": 4.96,
        "review_count": 124,
    },
    {
        "host_email": "daniel.host@example.com",
        "title": "A-Frame Pine Cabin",
        "description": (
            "Tucked among towering evergreens with a cedar hot tub and crackling wood stove."
        ),
        "location": "Lake Tahoe, California",
        "city": "Lake Tahoe",
        "country": "United States",
        "property_type": "Cabin",
        "price_per_night_cents": 24500,
        "cleaning_fee_cents": 6500,
        "max_guests": 4,
        "bedrooms": 2,
        "beds": 2,
        "bathrooms": 1.5,
        "image_url": "https://images.unsplash.com/photo-1449158743715-0a90ebb6d2d8?auto=format&fit=crop&w=1000&q=80",
        "image_urls": [
            "https://images.unsplash.com/photo-1449158743715-0a90ebb6d2d8?auto=format&fit=crop&w=1200&q=80",
            "https://images.unsplash.com/photo-1510798831971-661eb04b3739?auto=format&fit=crop&w=1000&q=80",
        ],
        "amenities": ["Hot tub", "Fireplace", "Wifi", "Kitchen", "Free parking"],
        "rating": 4.91,
        "review_count": 89,
    },
    {
        "host_email": "clara.host@example.com",
        "title": "Sunlit SoHo Loft",
        "description": (
            "Expansive cast-iron loft featuring exposed brick, 14-foot ceilings, and curated art."
        ),
        "location": "New York, New York",
        "city": "New York",
        "country": "United States",
        "property_type": "Loft",
        "price_per_night_cents": 32000,
        "cleaning_fee_cents": 7500,
        "max_guests": 4,
        "bedrooms": 1,
        "beds": 2,
        "bathrooms": 1.0,
        "image_url": "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=1000&q=80",
        "image_urls": [
            "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=1200&q=80",
            "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=1000&q=80",
        ],
        "amenities": ["Wifi", "Workspace", "Air conditioning", "Kitchen", "Elevator"],
        "rating": 4.88,
        "review_count": 152,
    },
    {
        "host_email": "daniel.host@example.com",
        "title": "Joshua Tree Adobe Retreat",
        "description": (
            "Minimalist desert sanctuary with stargazing deck, cowboy tub, and fire pit."
        ),
        "location": "Joshua Tree, California",
        "city": "Joshua Tree",
        "country": "United States",
        "property_type": "House",
        "price_per_night_cents": 27500,
        "cleaning_fee_cents": 7000,
        "max_guests": 4,
        "bedrooms": 2,
        "beds": 2,
        "bathrooms": 2.0,
        "image_url": "https://images.unsplash.com/photo-1582268611958-ebfd161ef9cf?auto=format&fit=crop&w=1000&q=80",
        "image_urls": [
            "https://images.unsplash.com/photo-1582268611958-ebfd161ef9cf?auto=format&fit=crop&w=1200&q=80",
            "https://images.unsplash.com/photo-1600585154526-990dced4db0d?auto=format&fit=crop&w=1000&q=80",
        ],
        "amenities": ["Fire pit", "Air conditioning", "Wifi", "Kitchen", "Free parking"],
        "rating": 4.94,
        "review_count": 73,
    },
    {
        "host_email": "clara.host@example.com",
        "title": "Kyoto Courtyard Machiya",
        "description": "Restored traditional wooden townhouse opening onto a mossy stone garden.",
        "location": "Kyoto, Japan",
        "city": "Kyoto",
        "country": "Japan",
        "property_type": "House",
        "price_per_night_cents": 21000,
        "cleaning_fee_cents": 4500,
        "max_guests": 3,
        "bedrooms": 2,
        "beds": 2,
        "bathrooms": 1.0,
        "image_url": "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1000&q=80",
        "image_urls": [
            "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1200&q=80",
        ],
        "amenities": ["Garden", "Wifi", "Kitchen", "Washer", "Air conditioning"],
        "rating": 4.97,
        "review_count": 210,
    },
    {
        "host_email": "daniel.host@example.com",
        "title": "Nordic Fjord Glass House",
        "description": "Panoramic alpine retreat designed for quiet mornings and northern lights.",
        "location": "Tromsø, Norway",
        "city": "Tromsø",
        "country": "Norway",
        "property_type": "Cabin",
        "price_per_night_cents": 35000,
        "cleaning_fee_cents": 8000,
        "max_guests": 2,
        "bedrooms": 1,
        "beds": 1,
        "bathrooms": 1.0,
        "image_url": "https://images.unsplash.com/photo-1518780664697-55e3ad937233?auto=format&fit=crop&w=1000&q=80",
        "image_urls": [
            "https://images.unsplash.com/photo-1518780664697-55e3ad937233?auto=format&fit=crop&w=1200&q=80",
        ],
        "amenities": ["Fireplace", "Sauna", "Wifi", "Kitchen", "Free parking"],
        "rating": 4.95,
        "review_count": 64,
    },
    {
        "host_email": "clara.host@example.com",
        "title": "Amalfi Terrace Apartment",
        "description": "Bright Mediterranean flat with a lemon-tree balcony overlooking the sea.",
        "location": "Positano, Italy",
        "city": "Positano",
        "country": "Italy",
        "property_type": "Apartment",
        "price_per_night_cents": 29500,
        "cleaning_fee_cents": 6000,
        "max_guests": 4,
        "bedrooms": 2,
        "beds": 2,
        "bathrooms": 2.0,
        "image_url": "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1000&q=80",
        "image_urls": [
            "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1200&q=80",
        ],
        "amenities": ["Ocean view", "Air conditioning", "Wifi", "Kitchen", "Balcony"],
        "rating": 4.89,
        "review_count": 112,
    },
    {
        "host_email": "daniel.host@example.com",
        "title": "Aspen Timber Lodge",
        "description": (
            "Ski-in family lodge with vaulted cedar ceilings, game room, and mountain deck."
        ),
        "location": "Aspen, Colorado",
        "city": "Aspen",
        "country": "United States",
        "property_type": "Cabin",
        "price_per_night_cents": 56000,
        "cleaning_fee_cents": 12000,
        "max_guests": 8,
        "bedrooms": 4,
        "beds": 5,
        "bathrooms": 3.5,
        "image_url": "https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=1000&q=80",
        "image_urls": [
            "https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=1200&q=80",
        ],
        "amenities": ["Hot tub", "Fireplace", "Wifi", "Kitchen", "Free parking", "Washer"],
        "rating": 4.93,
        "review_count": 48,
    },
    {
        "host_email": "clara.host@example.com",
        "title": "Lisbon Rooftop Studio",
        "description": (
            "Charming sunlit studio in Alfama with terracotta views and morning espresso bar."
        ),
        "location": "Lisbon, Portugal",
        "city": "Lisbon",
        "country": "Portugal",
        "property_type": "Apartment",
        "price_per_night_cents": 13500,
        "cleaning_fee_cents": 3500,
        "max_guests": 2,
        "bedrooms": 1,
        "beds": 1,
        "bathrooms": 1.0,
        "image_url": "https://images.unsplash.com/photo-1493809842364-78817add7ffb?auto=format&fit=crop&w=1000&q=80",
        "image_urls": [
            "https://images.unsplash.com/photo-1493809842364-78817add7ffb?auto=format&fit=crop&w=1200&q=80",
        ],
        "amenities": ["Wifi", "Workspace", "Air conditioning", "Balcony"],
        "rating": 4.86,
        "review_count": 178,
    },
    {
        "host_email": "daniel.host@example.com",
        "title": "Bali Bamboo Jungle Villa",
        "description": (
            "Open-air architectural bamboo villa surrounded by rice terraces and river sounds."
        ),
        "location": "Ubud, Indonesia",
        "city": "Ubud",
        "country": "Indonesia",
        "property_type": "Villa",
        "price_per_night_cents": 18500,
        "cleaning_fee_cents": 4000,
        "max_guests": 4,
        "bedrooms": 2,
        "beds": 2,
        "bathrooms": 2.0,
        "image_url": "https://images.unsplash.com/photo-1580587771525-78b9dba3b914?auto=format&fit=crop&w=1000&q=80",
        "image_urls": [
            "https://images.unsplash.com/photo-1580587771525-78b9dba3b914?auto=format&fit=crop&w=1200&q=80",
        ],
        "amenities": ["Pool", "Wifi", "Kitchen", "Air conditioning", "Garden"],
        "rating": 4.92,
        "review_count": 141,
    },
    {
        "host_email": "clara.host@example.com",
        "title": "Savannah Historic Carriage House",
        "description": "Quiet brick courtyard stay steps from Spanish-moss squares and cafés.",
        "location": "Savannah, Georgia",
        "city": "Savannah",
        "country": "United States",
        "property_type": "House",
        "price_per_night_cents": 16500,
        "cleaning_fee_cents": 5000,
        "max_guests": 3,
        "bedrooms": 1,
        "beds": 2,
        "bathrooms": 1.0,
        "image_url": "https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=1000&q=80",
        "image_urls": [
            "https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=1200&q=80",
        ],
        "amenities": ["Wifi", "Kitchen", "Air conditioning", "Free parking", "Garden"],
        "rating": 4.87,
        "review_count": 96,
    },
    {
        "host_email": "daniel.host@example.com",
        "title": "Austin Modern Courtyard Home",
        "description": "Warm mid-century home with plunge pool, shaded patio, and record player.",
        "location": "Austin, Texas",
        "city": "Austin",
        "country": "United States",
        "property_type": "House",
        "price_per_night_cents": 23000,
        "cleaning_fee_cents": 6500,
        "max_guests": 6,
        "bedrooms": 3,
        "beds": 3,
        "bathrooms": 2.0,
        "image_url": "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1000&q=80",
        "image_urls": [
            "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1200&q=80",
        ],
        "amenities": ["Pool", "Wifi", "Kitchen", "Free parking", "Workspace", "Washer"],
        "rating": 4.90,
        "review_count": 67,
    },
]


def seed_users(db: Session) -> dict[str, User]:
    """Idempotently create demo users and return them keyed by email."""
    users_by_email: dict[str, User] = {}
    for user_data in DEMO_USERS:
        email = str(user_data["email"])
        existing = db.scalar(select(User).where(User.email == email))
        if existing is None:
            existing = User(
                name=str(user_data["name"]),
                email=email,
                password_hash=hash_password(str(user_data["password"])),
                role=str(user_data["role"]),
                avatar_url=str(user_data["avatar_url"]),
                bio=str(user_data["bio"]),
                is_superhost=bool(user_data["is_superhost"]),
            )
            db.add(existing)
            db.flush()
        elif not existing.password_hash:
            existing.password_hash = hash_password(str(user_data["password"]))
            db.add(existing)
            db.flush()
        users_by_email[email] = existing
    db.commit()
    return users_by_email


def seed_listings(db: Session, users_by_email: dict[str, User]) -> list[Listing]:
    """Idempotently create demo listings keyed by title and host."""
    listings: list[Listing] = []
    for data in DEMO_LISTINGS:
        host = users_by_email[str(data["host_email"])]
        title = str(data["title"])
        existing = db.scalar(
            select(Listing).where(Listing.title == title, Listing.host_id == host.id)
        )
        if existing is None:
            existing = Listing(
                host_id=host.id,
                title=title,
                description=str(data["description"]),
                location=str(data["location"]),
                city=str(data["city"]),
                country=str(data["country"]),
                property_type=str(data["property_type"]),
                price_per_night_cents=int(data["price_per_night_cents"]),
                cleaning_fee_cents=int(data["cleaning_fee_cents"]),
                max_guests=int(data["max_guests"]),
                bedrooms=int(data["bedrooms"]),
                beds=int(data["beds"]),
                bathrooms=float(data["bathrooms"]),
                image_url=str(data["image_url"]),
                image_urls=list(data["image_urls"]),
                amenities=list(data["amenities"]),
                rating=float(data["rating"]),
                review_count=int(data["review_count"]),
                is_active=True,
            )
            db.add(existing)
            db.flush()
        listings.append(existing)
    db.commit()
    return listings


DEMO_REVIEW_TEMPLATES: list[tuple[str, int, str]] = [
    (
        "arjun.guest@example.com",
        5,
        "Spotless space with stunning natural light. Check-in was effortless and the location "
        "felt calm yet close to everything we wanted to explore.",
    ),
    (
        "sophia.guest@example.com",
        5,
        "Thoughtfully designed interiors and super fast wifi for working remotely. "
        "Would happily book this stay again on my next trip.",
    ),
    (
        "guest@example.com",
        4,
        "Very comfortable and accurately pictured. Great communication from the host "
        "throughout our entire stay.",
    ),
]


def seed_reviews(
    db: Session,
    users_by_email: dict[str, User],
    listings: list[Listing],
) -> int:
    """Idempotently seed real reviews and recompute rating/review_count for each listing."""
    created_count = 0
    for idx, listing in enumerate(listings):
        # Assign 2-3 reviews per listing deterministically using non-host reviewers.
        for template_idx, (email, rating, comment) in enumerate(DEMO_REVIEW_TEMPLATES):
            if email not in users_by_email:
                continue
            # Rotate ratings slightly across listings for realistic averages.
            if template_idx == 2 and idx % 3 == 0:
                continue
            author = users_by_email[email]
            if author.id == listing.host_id:
                continue
            existing = db.scalar(
                select(Review).where(
                    Review.listing_id == listing.id,
                    Review.author_id == author.id,
                )
            )
            if existing is None:
                adjusted_rating = rating
                if template_idx == 1 and idx % 4 == 1:
                    adjusted_rating = 4
                db.add(
                    Review(
                        listing_id=listing.id,
                        author_id=author.id,
                        rating=adjusted_rating,
                        comment=comment,
                    )
                )
                created_count += 1
        db.flush()

    # Sync rating and review_count for ALL listings in the DB so unreviewed stays show 0.0 / 0.
    all_listings = list(db.scalars(select(Listing)).all())
    for listing in all_listings:
        stats_row = db.execute(
            select(func.avg(Review.rating), func.count(Review.id)).where(
                Review.listing_id == listing.id
            )
        ).one()
        avg_val = stats_row[0]
        count_val = stats_row[1]
        listing.rating = round(float(avg_val), 2) if avg_val is not None else 0.0
        listing.review_count = int(count_val or 0)
        db.add(listing)

    db.commit()
    return created_count


def run_seed(db: Session | None = None) -> None:
    """Initialize schema and seed deterministic demo data."""
    init_db()
    owns_session = db is None
    session = db or SessionLocal()
    try:
        users = seed_users(session)
        listings = seed_listings(session, users)
        reviews_added = seed_reviews(session, users, listings)
        logger.info(
            "Seeded %d demo users, %d demo listings, and %d new reviews.",
            len(users),
            len(listings),
            reviews_added,
        )
    finally:
        if owns_session:
            session.close()


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO, format="%(levelname)s: %(message)s")
    run_seed()
