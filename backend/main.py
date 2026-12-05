from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
import pandas as pd
import numpy as np
import joblib
import urllib.request
import urllib.parse
import json
from pathlib import Path
from functools import lru_cache
from rdkit import Chem
from rdkit.Chem import Descriptors
from rdkit import RDLogger

# Silence RDKit warnings
RDLogger.DisableLog('rdApp.*')

app = FastAPI(title="Food_DrugAI Predictor")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

BASE_DIR = Path(__file__).resolve().parent
model = joblib.load(BASE_DIR / 'xgb_pairwise.pkl')
explainer = joblib.load(BASE_DIR / 'shap_explainer.pkl')
feature_names = joblib.load(BASE_DIR / 'feature_names.pkl')

food_db_path = BASE_DIR / 'food_compounds_cleaned.csv'
if food_db_path.exists():
    food_db = pd.read_csv(food_db_path)
    food_db['name'] = food_db['name'].astype(str)
    food_lookup = dict(zip(food_db['name'].str.lower(), food_db['smiles']))
else:
    food_db = pd.DataFrame(columns=['name', 'smiles'])
    food_lookup = {}

FEATURE_KEYS = [
    'MolWt', 'TPSA', 'MolLogP', 'NumHDonors', 'NumHAcceptors',
    'NumRotatableBonds', 'NumAromaticRings', 'FractionCSP3',
    'HeavyAtomCount', 'NHOHCount', 'NOCount', 'RingCount',
    'LabuteASA', 'PEOE_VSA1', 'PEOE_VSA2', 'SlogP_VSA1', 'EState_VSA1', 'VSA_EState1'
]

UI_THEME = {
    "obsidian_bg": "#05080D",
    "primary_ui": "#22D3EE",      
    "secondary_info": "#38BDF8",  
    "ai_shap": "#A78BFA",         
    "risk_levels": {
        0: {"label": "Low Risk", "color": "#10B981"},         
        1: {"label": "Moderate Risk", "color": "#F59E0B"},  
        2: {"label": "High Risk", "color": "#F43F5E"}       
    }
}

def get_descriptors(smiles: str, prefix: str):
    if not smiles or not isinstance(smiles, str):
        return None, "empty or invalid SMILES"

    mol = Chem.MolFromSmiles(smiles)
    if mol is None:
        return None, f"RDKit could not parse SMILES: '{smiles}'"

    descriptor_fns = [
        Descriptors.MolWt, Descriptors.TPSA, Descriptors.MolLogP,
        Descriptors.NumHDonors, Descriptors.NumHAcceptors, Descriptors.NumRotatableBonds,
        Descriptors.NumAromaticRings, Descriptors.FractionCSP3, Descriptors.HeavyAtomCount,
        Descriptors.NHOHCount, Descriptors.NOCount, Descriptors.RingCount,
        Descriptors.LabuteASA, Descriptors.PEOE_VSA1, Descriptors.PEOE_VSA2,
        Descriptors.SlogP_VSA1, Descriptors.EState_VSA1, Descriptors.VSA_EState1
    ]

    vals = []
    for fn in descriptor_fns:
        try:
            v = fn(mol)
            v = float(v)
            if not np.isfinite(v): 
                v = 0.0
        except Exception:
            v = 0.0
        vals.append(v)

    return {f"{prefix}_{k}": v for k, v in zip(FEATURE_KEYS, vals)}, None


@lru_cache(maxsize=256)
def resolve_smiles_pubchem(name: str):
    """Cached multi-format PubChem REST resolution (CID -> Properties) for performance & speed."""
    try:
        clean_name = name.strip()
        if not clean_name or len(clean_name) > 100:
            return None, "Invalid compound name length."
            
        safe_name = urllib.parse.quote(clean_name)
        
        cid_url = f"https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/name/{safe_name}/cids/JSON"
        req = urllib.request.Request(cid_url, headers={'User-Agent': 'Food_DrugAI_App'})
        
        with urllib.request.urlopen(req, timeout=8) as response:
            if response.status != 200:
                return None, f"'{clean_name}' not found on PubChem."
            data = json.loads(response.read().decode('utf-8'))
            cids = data.get('IdentifierList', {}).get('CID', [])
            if not cids:
                return None, f"'{clean_name}' not found on PubChem."
            cid = cids[0]
        
        prop_url = f"https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/cid/{cid}/property/IsomericSMILES,CanonicalSMILES,ConnectivitySMILES/JSON"
        prop_req = urllib.request.Request(prop_url, headers={'User-Agent': 'Food_DrugAI_App'})
        
        with urllib.request.urlopen(prop_req, timeout=8) as prop_resp:
            if prop_resp.status == 200:
                prop_data = json.loads(prop_resp.read().decode('utf-8'))
                props = prop_data.get('PropertyTable', {}).get('Properties', [{}])[0]
                
                smiles = (
                    props.get('IsomericSMILES') or 
                    props.get('CanonicalSMILES') or 
                    props.get('ConnectivitySMILES')
                )
                
                if smiles:
                    return smiles, None
                    
        return None, f"'{clean_name}' resolved on PubChem but has no structural SMILES."
        
    except urllib.error.HTTPError as e:
        return None, f"Compound lookup failed (HTTP {e.code})."
    except Exception as e:
        return None, f"PubChem API connection error."


class PairRequest(BaseModel):
    drug_name: str = Field(..., min_length=1, max_length=100)
    food_name: str = Field(..., min_length=1, max_length=100)

@app.get("/foods/search")
def search_foods(q: str = Query(..., min_length=1)):
    matches = food_db[food_db['name'].str.contains(q, case=False, na=False)]['name'].head(10).tolist()
    return {"results": matches}

@app.get("/theme")
def get_theme():
    return UI_THEME

@app.post("/predict_interaction")
def predict_interaction(req: PairRequest):
    drug_name = req.drug_name.strip()
    food_name = req.food_name.strip()

    drug_smiles, drug_err = resolve_smiles_pubchem(drug_name)
    if drug_err:
        raise HTTPException(status_code=404, detail=drug_err)

    food_query = food_name.lower()
    food_smiles = food_lookup.get(food_query)

    if not food_smiles:
        fuzzy = food_db[food_db['name'].str.lower().str.contains(food_query, na=False)]
        if not fuzzy.empty:
            food_smiles = fuzzy.iloc[0]['smiles']

    if not food_smiles:
        food_smiles, food_err = resolve_smiles_pubchem(food_name)
        if food_err:
            raise HTTPException(status_code=404, detail=f"Food compound not found: {food_err}")

    drug_feats, drug_desc_err = get_descriptors(drug_smiles, 'drug')
    if drug_feats is None:
        raise HTTPException(status_code=422, detail=f"Drug descriptor resolution error.")

    food_feats, food_desc_err = get_descriptors(food_smiles, 'food')
    
    if food_feats is None:
        food_smiles_pubchem, pubchem_err = resolve_smiles_pubchem(food_name)
        if not pubchem_err:
            food_feats, food_desc_err = get_descriptors(food_smiles_pubchem, 'food')
            food_smiles = food_smiles_pubchem  

    if food_feats is None:
        raise HTTPException(status_code=422, detail=f"Food descriptor resolution error.")

    combined_dict = {**drug_feats, **food_feats}

    missing = [f for f in feature_names if f not in combined_dict]
    if missing:
        raise HTTPException(status_code=500, detail="Feature schema mismatch detected.")

    X_input = pd.DataFrame([combined_dict])[feature_names]
    X_input = X_input.astype(float).fillna(0.0)

    pred_class = int(model.predict(X_input)[0])
    pred_proba = model.predict_proba(X_input)[0]
    
    class_probabilities = {
        str(cls): round(float(prob), 4)
        for cls, prob in zip(model.classes_, pred_proba)
    }

    risk_index_raw = (class_probabilities.get("0", 0.0) * 5.0) + \
                     (class_probabilities.get("1", 0.0) * 50.0) + \
                     (class_probabilities.get("2", 0.0) * 95.0)
                     
    dynamic_risk_score = int(min(99, max(1, round(risk_index_raw))))

    shap_vals = explainer.shap_values(X_input)
    if isinstance(shap_vals, list):
        idx = pred_class if pred_class < len(shap_vals) else 0
        vals_for_class = shap_vals[idx][0]
    elif getattr(shap_vals, "ndim", 2) == 3:
        vals_for_class = shap_vals[0, :, pred_class]
    else:
        vals_for_class = shap_vals[0]

    drug_shap, food_shap = [], []
    for feat_name, val, s_val in zip(feature_names, X_input.iloc[0], vals_for_class):
        item = {
            "feature": feat_name.replace("drug_", "").replace("food_", ""),
            "value": round(float(val), 3),
            "shap_value": round(float(s_val), 4),
            "direction": "increases_risk" if s_val > 0 else "decreases_risk",
        }
        (drug_shap if feat_name.startswith("drug_") else food_shap).append(item)

    drug_shap = sorted(drug_shap, key=lambda x: abs(x['shap_value']), reverse=True)[:5]
    food_shap = sorted(food_shap, key=lambda x: abs(x['shap_value']), reverse=True)[:5]

    risk_info = UI_THEME["risk_levels"].get(pred_class, {"label": "Unknown", "color": "#94A3B8"})

    return {
        "interaction": {
            "combined_class": pred_class, 
            "risk_label": risk_info["label"], 
            "risk_color": risk_info["color"],
            "risk_score": dynamic_risk_score,
            "probabilities": class_probabilities
        },
        "drug": {"query": req.drug_name, "smiles": drug_smiles, "top_features": drug_shap},
        "food": {"query": req.food_name, "smiles": food_smiles, "top_features": food_shap},
    }