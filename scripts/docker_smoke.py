"""Smoke-test the deployed UI/proxy and live prediction paths (requires PubChem)."""
import json
import math
import sys
from urllib.request import Request, urlopen

base = (sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8080").rstrip("/")

def request(path, payload=None):
    body = None if payload is None else json.dumps(payload).encode()
    req = Request(base + path, data=body, headers={"Content-Type": "application/json"})
    with urlopen(req, timeout=180) as response:
        data = response.read().decode()
        return json.loads(data) if "application/json" in response.headers.get("Content-Type", "") else data

for route in ("/", "/check", "/history", "/method", "/guide"):
    assert '<div id="root">' in request(route), route
health = request("/api/health")
assert health["model_loaded"] and health["model_variant"] == "canonical"
assert health["n_features"] == 28 and health["food_moe_cache_size"] > 0
pair = request("/api/predict_interaction", {"drug_name": "Simvastatin", "food_name": "Quercetin"})
probs = pair["interaction"]["probabilities"]
assert set(probs) == {"0", "1", "2"}
assert all(math.isfinite(p) and 0 <= p <= 1 for p in probs.values())
assert abs(sum(probs.values()) - 1) < 0.00001
assert pair["disclaimer"] and pair["drug"]["top_features"]
structure = request("/api/structure", {"smiles": pair["drug"]["smiles"]})
assert "<svg" in structure["depiction_svg"]
whole = request("/api/predict_whole_food", {"drug_name": "Simvastatin", "food_name": "Grapefruit"})
assert whole["compounds_evaluated"] > 0 and whole["disclaimer"]
print("PASS: SPA routes, proxy, canonical health, probabilities, SHAP, structure and whole-food prediction")
print("Compound class:", pair["interaction"]["combined_class"], "Whole-food compounds:", whole["compounds_evaluated"])
