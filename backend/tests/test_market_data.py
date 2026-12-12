"""Phase 1/2 checks: the expanded catalogue, the unconfigured live-data path and the assistant."""

API = "/api/v1"

VEGETABLES = {
    "tomato",
    "onion",
    "potato",
    "brinjal",
    "green_chilli",
    "capsicum",
    "cabbage",
    "cauliflower",
    "carrot",
    "beetroot",
    "beans",
    "okra",
    "cucumber",
    "bitter_gourd",
    "bottle_gourd",
    "ridge_gourd",
    "pumpkin",
    "radish",
    "green_peas",
    "drumstick",
    "sweet_potato",
    "spinach",
    "coriander_leaves",
}
FRUITS = {
    "mango",
    "banana",
    "grapes",
    "pomegranate",
    "papaya",
    "guava",
    "sapota",
    "watermelon",
    "muskmelon",
    "pineapple",
    "orange",
    "sweet_lime",
    "lemon",
    "jackfruit",
    "custard_apple",
    "apple",
}


def test_catalogue_has_all_39_crops_with_categories(client):
    body = client.get(API + "/catalog").json()
    by_id = {c["id"]: c["category"] for c in body["crops"]}
    assert len(by_id) == 39
    assert {c for c, cat in by_id.items() if cat == "vegetable"} == VEGETABLES
    assert {c for c, cat in by_id.items() if cat == "fruit"} == FRUITS
    assert all(c["shelf_life_days"] >= 1 for c in body["crops"])


def test_any_catalogue_crop_is_accepted_by_the_api(seeded):
    # The demo dataset has no pomegranate records: that must be a clear empty state, not a crash.
    r = seeded.get(API + "/markets/prices?commodity=pomegranate")
    assert r.status_code == 200
    assert r.json()["prices"] == []


def test_live_data_is_reported_as_unconfigured_and_never_fakes_a_sync(client):
    status = client.get(API + "/market-data/status").json()
    assert status["configured"] is False
    assert status["dataset"] is None
    run = client.post(API + "/market-data/refresh").json()
    assert run["status"] == "skipped"
    assert "DATA_GOV_API_KEY" in run["message"]
    providers = client.get(API + "/market-data/providers").json()["providers"]
    assert {p["id"] for p in providers} == {"data.gov.in", "ceda"}
    assert all(p["configured"] is False for p in providers)


def test_assistant_answers_from_the_loaded_data(seeded):
    r = seeded.post(API + "/assistant/ask", json={"question": "tomato price in Hubballi"})
    body = r.json()
    assert r.status_code == 200
    assert body["intent"] == "price"
    assert body["answer"]["key"] == "chatbot.answers.price"
    assert body["answer"]["params"]["market"] == "hubballi"
    assert body["facts"]


def test_assistant_says_so_when_data_is_missing(client):
    body = client.post(API + "/assistant/ask", json={"question": "onion price?"}).json()
    assert body["answer"]["key"] == "chatbot.answers.noData"
