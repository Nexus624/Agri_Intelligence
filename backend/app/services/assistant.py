"""Rule-based farmer assistant.

No paid language model is used. The assistant recognises a small set of intents from the question
(English, Kannada, Hindi and Telugu keywords), then answers with numbers computed by the same
services that power the pages. It never invents a price: when the data does not contain an answer it
says so. Forecasts are always labelled as forecasts, not observed prices.
"""

from __future__ import annotations

import re
from typing import Any

from sqlalchemy.orm import Session

from app.core.catalog import CROP_IDS, MARKET_IDS, match_crop, match_market
from app.core.config import Settings
from app.core.errors import InsufficientDataError
from app.db.models import Dataset
from app.schemas.settings import Assumptions
from app.services import datasets, engine

NAV_HINTS = {
    "price": "marketPrices",
    "forecast": "pricePrediction",
    "arrival": "marketPrices",
    "best": "bestMarket",
    "supply": "supplyDemand",
}

_WORDS = {
    "price": ("price", "rate", "cost", "ಬೆಲೆ", "दाम", "किंमत", "ధర", "விலை", "വില"),
    "forecast": (
        "forecast",
        "predict",
        "future",
        "tomorrow",
        "next week",
        "ಮುನ್ಸೂಚನೆ",
        "पूर्वानुमान",
        "అంచనా",
        "मुंन्सूचन",
    ),
    "arrival": ("arrival", "arrivals", "supply", "quantity", "ಆವಕ", "आवक", "రాక", "वरव"),
    "best": ("best market", "where should", "sell", "which market", "recommend", "मारुकट्ट", "बाजार", "మార్కెట్"),
    "supply": ("shortage", "surplus", "too much", "too little", "imbalance", "ಕೊರತೆ", "कमी", "కొరత"),
    "help": ("help", "how do", "what is", "explain", "ಸಹಾಯ", "मदद", "సహాయం"),
}


def _has(text: str, words: tuple[str, ...]) -> bool:
    return any(w in text for w in words)


def _intent(question: str) -> str:
    text = question.lower()
    if _has(text, _WORDS["best"]):
        return "best"
    if _has(text, _WORDS["forecast"]):
        return "forecast"
    if _has(text, _WORDS["arrival"]):
        return "arrival"
    if _has(text, _WORDS["supply"]):
        return "supply"
    if _has(text, _WORDS["price"]):
        return "price"
    return "help"


def _quantity(question: str) -> float | None:
    m = re.search(r"(\d+(?:\.\d+)?)\s*(qtl|quintal|quintals|क्विंटल|క్వింటాల్)", question.lower())
    return float(m.group(1)) if m else None


def _data_crops(db: Session, ds: Dataset, a: Assumptions) -> list[str]:
    df = datasets.observations_frame(db, ds.id)
    present = [c for c in CROP_IDS if c in set(df["commodity"].unique())]
    return present


def _facts(*pairs: tuple[str, str]) -> list[dict[str, str]]:
    return [{"label": label, "value": value} for label, value in pairs if value]


def answer(
    db: Session,
    settings: Settings,
    a: Assumptions,
    ds: Dataset | None,
    question: str,
    commodity: str | None = None,
    market: str | None = None,
) -> dict[str, Any]:
    question = (question or "").strip()[:500]
    intent = _intent(question)
    detected_crop = match_crop(question) or (commodity if commodity in CROP_IDS else None)
    detected_market = match_market(question) or (market if market in MARKET_IDS else None)

    reply: dict[str, Any] = {
        "intent": intent,
        "question": question,
        "answer": {"key": "chatbot.answers.help", "params": {}},
        "facts": [],
        "followUps": [],
        "provenance": "observed",
        "navTo": NAV_HINTS.get(intent),
    }
    if intent == "help":
        reply["followUps"] = ["price", "forecast", "best", "arrival"]
        return reply

    if ds is None:
        reply["answer"] = {"key": "chatbot.answers.noData"}
        return reply

    crops = _data_crops(db, ds, a)
    if not crops:
        reply["answer"] = {"key": "chatbot.answers.noData"}
        return reply
    if detected_crop is None:
        detected_crop = "tomato" if "tomato" in crops else crops[0]

    try:
        prices = engine.latest_prices(db, ds, detected_crop)
    except InsufficientDataError:
        prices = []
    price_by_market = {p["market"]: p for p in prices}

    if intent == "price":
        chosen = detected_market if detected_market in price_by_market else next(iter(price_by_market), None)
        if chosen is None:
            reply["answer"] = {"key": "chatbot.answers.noDataForCrop", "params": {"crop": detected_crop}}
            return reply
        p = price_by_market[chosen]
        reply["answer"] = {
            "key": "chatbot.answers.price",
            "params": {
                "crop": detected_crop,
                "market": chosen,
                "price": round(p["modal_price"]),
                "date": p["date"],
            },
        }
        reply["facts"] = _facts(
            (
                "chatbot.facts.minMax",
                f"₹{round(p['min_price'] or p['modal_price'])} – ₹{round(p['max_price'] or p['modal_price'])}",
            ),
            ("chatbot.facts.arrivals", "—" if p["arrival_qtl"] is None else f"{p['arrival_qtl']:.0f} qtl"),
            ("chatbot.facts.recordedOn", p["date"]),
        )
        reply["followUps"] = ["forecast", "best", "arrival"]
        return reply

    if intent == "arrival":
        chosen = detected_market if detected_market in price_by_market else next(iter(price_by_market), None)
        p = price_by_market.get(chosen) if chosen else None
        if p is None:
            reply["answer"] = {"key": "chatbot.answers.noDataForCrop", "params": {"crop": detected_crop}}
            return reply
        if p["arrival_qtl"] is None:
            reply["answer"] = {
                "key": "chatbot.answers.noArrivals",
                "params": {"crop": detected_crop, "market": chosen},
            }
            return reply
        reply["answer"] = {
            "key": "chatbot.answers.arrivals",
            "params": {
                "crop": detected_crop,
                "market": chosen,
                "qty": round(p["arrival_qtl"]),
                "date": p["date"],
            },
        }
        reply["followUps"] = ["price", "supply"]
        return reply

    if intent == "supply":
        rows = engine.intelligence(db, settings, ds, a, detected_crop, with_forecast=False)["rows"]
        if not rows:
            reply["answer"] = {"key": "chatbot.answers.noDataForCrop", "params": {"crop": detected_crop}}
            return reply
        row = next((r for r in rows if r["market"] == detected_market), rows[0])
        reply["answer"] = {
            "key": "chatbot.answers.supplyStatus",
            "params": {"crop": detected_crop, "market": row["market"], "status": row["status"]},
        }
        if row["ratio"] is not None:
            reply["facts"] = _facts(("chatbot.facts.ratio", f"{row['ratio']:.2f}×"))
        reply["followUps"] = ["price", "forecast"]
        return reply

    if intent == "forecast":
        chosen = (
            detected_market
            if detected_market in MARKET_IDS
            else next((m for m in MARKET_IDS if m in price_by_market), "hubballi")
        )
        try:
            fc = engine.get_forecast(db, settings, ds, detected_crop, chosen, 7)
        except InsufficientDataError:
            reply["answer"] = {
                "key": "chatbot.answers.forecastUnavailable",
                "params": {"crop": detected_crop, "market": chosen},
            }
            return reply
        last = fc["forecast"][-1]
        reply["answer"] = {
            "key": "chatbot.answers.forecast",
            "params": {
                "crop": detected_crop,
                "market": chosen,
                "price": round(last["price"]),
                "date": last["date"],
            },
        }
        reply["provenance"] = "forecast"
        reply["facts"] = _facts(
            ("chatbot.facts.forecastRange", f"₹{round(last['lower'])} – ₹{round(last['upper'])}"),
            ("chatbot.facts.basedOn", fc["last_observed_date"]),
        )
        reply["disclaimer"] = "chatbot.forecastDisclaimer"
        reply["followUps"] = ["best", "price"]
        return reply

    if intent == "best":
        quantity = _quantity(question) or 20.0
        origin = detected_market or "hubballi"
        try:
            rec = engine.recommend(
                db, settings, ds, a, commodity=detected_crop, quantity=quantity, origin=origin, sell_in_days=0
            )
        except InsufficientDataError:
            reply["answer"] = {"key": "chatbot.answers.noDataForCrop", "params": {"crop": detected_crop}}
            return reply
        best = rec["explanation"]["recommended"]
        row = next(r for r in rec["markets"] if r["market"] == best)
        reply["answer"] = {
            "key": "chatbot.answers.bestMarket",
            "params": {
                "crop": detected_crop,
                "market": best,
                "net": round(row["net_revenue"]),
                "quantity": round(quantity),
            },
        }
        reply["facts"] = _facts(
            ("chatbot.facts.netPerQuintal", f"₹{round(row['net_per_qtl'])}"),
            ("chatbot.facts.transport", f"₹{round(row['transport_cost_per_qtl'])} / qtl"),
        )
        reply["followUps"] = ["forecast", "supply"]
        return reply

    return reply


def glossary_topic(question: str) -> str | None:
    """Map a 'what is …' question to one of the help topics used by the UI."""
    q = question.lower()
    topics = {
        "modal": ("modal price", "modal"),
        "range": ("minimum", "maximum", "min price", "max price", "range"),
        "arrival": ("arrival", "arrivals"),
        "volatility": ("volatility", "volatile"),
        "excess": ("excess supply", "surplus", "too much supply"),
        "insufficient": ("insufficient supply", "shortage", "too little supply"),
        "netProfit": ("net profit", "net revenue", "profit"),
        "differentPrices": ("different prices", "two markets", "why prices differ"),
    }
    for topic, words in topics.items():
        if any(w in q for w in words):
            return topic
    return None
