"""Crops, markets and farmer locations the platform understands.

Ids are stable, lowercase identifiers used in the database, the API and the frontend translation files.
Aliases let the CSV importer and the government-data normaliser recognise names as they appear in
Agmarknet / eNAM exports. Coordinates are approximate town centres (used only for straight-line
distance estimates).

The crop catalogue is the single source of truth on the server: add a Crop here (and the matching
translation keys in frontend/src/locales/*.json) to support a new crop everywhere.
"""

from dataclasses import dataclass, field
from enum import StrEnum
from math import asin, cos, radians, sin, sqrt


@dataclass(frozen=True)
class Crop:
    id: str
    name: str
    category: str  # "vegetable" | "fruit"
    aliases: tuple[str, ...]
    # Days a harvested lot can wait before losing quality — used for wastage-risk rules (configurable).
    default_shelf_life_days: int


@dataclass(frozen=True)
class Location:
    id: str
    name: str
    lat: float
    lon: float
    is_market: bool = False
    aliases: tuple[str, ...] = field(default_factory=tuple)
    # Default cold/dry storage available at the market yard, in quintals (assumption, configurable).
    default_storage_capacity_qtl: float = 0.0


VEGETABLE = "vegetable"
FRUIT = "fruit"

CROPS: tuple[Crop, ...] = (
    # ---- Vegetables -----------------------------------------------------------------------
    Crop(
        "tomato", "Tomato", VEGETABLE, ("tomato", "tomatoes", "tamatar", "tomato hybrid", "tomato local"), 7
    ),
    Crop("onion", "Onion", VEGETABLE, ("onion", "onions", "big onion", "onion red", "red onion", "pyaz"), 60),
    Crop("potato", "Potato", VEGETABLE, ("potato", "potatoes", "aloo", "alu"), 45),
    Crop("brinjal", "Brinjal", VEGETABLE, ("brinjal", "egg plant", "eggplant", "baingan", "badane"), 7),
    Crop(
        "green_chilli",
        "Green Chilli",
        VEGETABLE,
        ("green chilli", "green chilly", "chilli", "chilly", "chili", "mirchi", "menasinakai"),
        10,
    ),
    Crop(
        "capsicum",
        "Capsicum",
        VEGETABLE,
        ("capsicum", "bell pepper", "shimla mirch", "green pepper", "dontakayi"),
        12,
    ),
    Crop("cabbage", "Cabbage", VEGETABLE, ("cabbage", "patta gobhi", "kosu"), 20),
    Crop("cauliflower", "Cauliflower", VEGETABLE, ("cauliflower", "gobi", "phool gobhi", "hookosu"), 10),
    Crop("carrot", "Carrot", VEGETABLE, ("carrot", "gajar", "gajjari"), 21),
    Crop("beetroot", "Beetroot", VEGETABLE, ("beetroot", "beet root", "chukandar", "beet"), 30),
    Crop("beans", "Beans", VEGETABLE, ("beans", "french beans", "green beans", "bean", "hurigadale"), 7),
    Crop(
        "okra",
        "Okra (Lady's Finger)",
        VEGETABLE,
        ("okra", "lady finger", "ladies finger", "bhindi", "bende"),
        5,
    ),
    Crop("cucumber", "Cucumber", VEGETABLE, ("cucumber", "kheera", "southe"), 7),
    Crop(
        "bitter_gourd", "Bitter Gourd", VEGETABLE, ("bitter gourd", "bittergourd", "karela", "haagalakai"), 7
    ),
    Crop("bottle_gourd", "Bottle Gourd", VEGETABLE, ("bottle gourd", "lauki", "calabash", "sorekai"), 14),
    Crop("ridge_gourd", "Ridge Gourd", VEGETABLE, ("ridge gourd", "turai", "heerekai"), 7),
    Crop("pumpkin", "Pumpkin", VEGETABLE, ("pumpkin", "kaddu", "kumbalakai"), 30),
    Crop("radish", "Radish", VEGETABLE, ("radish", "mooli", "mullangi"), 14),
    Crop("green_peas", "Green Peas", VEGETABLE, ("green peas", "green pea", "peas", "matar", "batani"), 5),
    Crop("drumstick", "Drumstick", VEGETABLE, ("drumstick", "moringa", "nuggekai"), 10),
    Crop(
        "sweet_potato",
        "Sweet Potato",
        VEGETABLE,
        ("sweet potato", "sweetpotato", "shakarkandi", "genasu"),
        30,
    ),
    Crop("spinach", "Spinach", VEGETABLE, ("spinach", "palak", "palakura", "soppu"), 3),
    Crop(
        "coriander_leaves",
        "Coriander Leaves",
        VEGETABLE,
        ("coriander leaves", "coriander", "cilantro", "kothimbir", "kothimeera", "kottambari soppu"),
        3,
    ),
    # ---- Fruits ---------------------------------------------------------------------------
    Crop("mango", "Mango", FRUIT, ("mango", "mangoes", "aam", "mavina hannu"), 10),
    Crop("banana", "Banana", FRUIT, ("banana", "bananas", "kela", "bale hannu"), 12),
    Crop("grapes", "Grapes", FRUIT, ("grapes", "grape", "angoor", "drakshi"), 7),
    Crop("pomegranate", "Pomegranate", FRUIT, ("pomegranate", "pomogranate", "anar", "dalimbe"), 30),
    Crop("papaya", "Papaya", FRUIT, ("papaya", "papita", "parangi hannu"), 7),
    Crop("guava", "Guava", FRUIT, ("guava", "amrud", "seebe hannu"), 7),
    Crop(
        "sapota",
        "Sapota (Chikoo)",
        FRUIT,
        ("sapota", "sapotta", "chikoo", "chikoos", "chiku", "sapodilla"),
        7,
    ),
    Crop("watermelon", "Watermelon", FRUIT, ("watermelon", "water melon", "tarbooj", "kallangadi hannu"), 14),
    Crop(
        "muskmelon",
        "Muskmelon",
        FRUIT,
        ("muskmelon", "musk melon", "cantaloupe", "kharbooja", "karabuja"),
        10,
    ),
    Crop("pineapple", "Pineapple", FRUIT, ("pineapple", "ananas", "ananasu"), 14),
    Crop("orange", "Orange", FRUIT, ("orange", "oranges", "santra", "kittale"), 21),
    Crop("sweet_lime", "Sweet Lime", FRUIT, ("sweet lime", "sweetlime", "mosambi", "mousambi", "batapi"), 21),
    Crop("lemon", "Lemon", FRUIT, ("lemon", "lemons", "nimbu", "nimbe hannu"), 21),
    Crop("jackfruit", "Jackfruit", FRUIT, ("jackfruit", "jack fruit", "kathal", "halasina hannu"), 7),
    Crop("custard_apple", "Custard Apple", FRUIT, ("custard apple", "sitaphal", "sithaphala", "sharifa"), 5),
    Crop("apple", "Apple", FRUIT, ("apple", "apples", "seb", "sevu"), 30),
)

LOCATIONS: tuple[Location, ...] = (
    Location(
        "hubballi",
        "Hubballi",
        15.3647,
        75.1240,
        True,
        (
            "hubballi",
            "hubli",
            "hubli (amaragol)",
            "hubballi (amaragol)",
            "amaragol",
            "hubli apmc",
            "hubballi apmc",
        ),
        3000.0,
    ),
    Location(
        "bengaluru",
        "Bengaluru",
        12.9716,
        77.5946,
        True,
        (
            "bengaluru",
            "bangalore",
            "binny mill (f&v), bangalore",
            "binny mill",
            "kr market",
            "k.r. market",
            "bangalore apmc",
            "bengaluru apmc",
            "yeshwanthpur",
        ),
        8000.0,
    ),
    Location(
        "belagavi",
        "Belagavi",
        15.8497,
        74.4977,
        True,
        ("belagavi", "belgaum", "belgaum apmc", "belagavi apmc"),
        2500.0,
    ),
    Location("dharwad", "Dharwad", 15.4589, 75.0078),
    Location("haveri", "Haveri", 14.7951, 75.3991),
    Location("gadag", "Gadag", 15.4315, 75.6355),
    Location("davanagere", "Davanagere", 14.4644, 75.9218),
    Location("tumakuru", "Tumakuru", 13.3379, 77.1173),
    Location("kolar", "Kolar", 13.1362, 78.1292),
    Location("chikkaballapur", "Chikkaballapur", 13.4355, 77.7315),
)

CROP_IDS = tuple(c.id for c in CROPS)
MARKETS = tuple(loc for loc in LOCATIONS if loc.is_market)
MARKET_IDS = tuple(m.id for m in MARKETS)
LOCATION_IDS = tuple(loc.id for loc in LOCATIONS)

# Deterministic enums keep OpenAPI documentation and FastAPI validation in sync with CROPS.
CropEnum = StrEnum("CropEnum", {c.id: c.id for c in CROPS})
MarketEnum = StrEnum("MarketEnum", {m: m for m in MARKET_IDS})

_CROP_BY_ID = {c.id: c for c in CROPS}
_LOC_BY_ID = {loc.id: loc for loc in LOCATIONS}


def _norm(text: str) -> str:
    return " ".join(str(text).strip().lower().replace("_", " ").split())


_CROP_ALIASES = {_norm(a): c.id for c in CROPS for a in (c.id, c.name, *c.aliases)}
_MARKET_ALIASES = {_norm(a): m.id for m in MARKETS for a in (m.id, m.name, *m.aliases)}


def match_crop(raw: object) -> str | None:
    if raw is None:
        return None
    key = _norm(str(raw))
    if key in _CROP_ALIASES:
        return _CROP_ALIASES[key]
    # "Tomato (Hybrid)", "Onion - Red": match on the first word.
    first = key.replace("(", " ").replace("-", " ").split()
    return _CROP_ALIASES.get(first[0]) if first else None


def match_market(raw: object) -> str | None:
    if raw is None:
        return None
    key = _norm(str(raw))
    if key in _MARKET_ALIASES:
        return _MARKET_ALIASES[key]
    for alias, market_id in _MARKET_ALIASES.items():
        if len(alias) >= 5 and alias in key:
            return market_id
    return None


def crop(crop_id: str) -> Crop:
    return _CROP_BY_ID[crop_id]


def location(location_id: str) -> Location:
    return _LOC_BY_ID[location_id]


def straight_line_km(a: str, b: str) -> float:
    """Great-circle distance between two catalogue locations, in km."""
    la, lb = location(a), location(b)
    p1, p2 = radians(la.lat), radians(lb.lat)
    dlat, dlon = p2 - p1, radians(lb.lon - la.lon)
    h = sin(dlat / 2) ** 2 + cos(p1) * cos(p2) * sin(dlon / 2) ** 2
    return 2 * 6371.0 * asin(sqrt(h))
