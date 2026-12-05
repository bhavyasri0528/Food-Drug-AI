import pandas as pd
import numpy as np
import joblib
import xgboost as xgb
import shap
from rdkit import Chem
from rdkit.Chem import Descriptors
from rdkit import RDLogger

# Silence RDKit warnings
RDLogger.DisableLog('rdApp.*')

# 1. RDKit Feature Extractor (18 Molecular Descriptors)
FEATURE_NAMES = [
    'MolWt', 'TPSA', 'MolLogP', 'NumHDonors', 'NumHAcceptors', 
    'NumRotatableBonds', 'NumAromaticRings', 'FractionCSP3', 
    'HeavyAtomCount', 'NHOHCount', 'NOCount', 'RingCount',
    'LabuteASA', 'PEOE_VSA1', 'PEOE_VSA2', 'SlogP_VSA1', 'EState_VSA1', 'VSA_EState1'
]

def extract_18_descriptors(smiles: str, prefix: str):
    """Extracts 18 RDKit descriptors from a SMILES string with a column prefix."""
    try:
        mol = Chem.MolFromSmiles(smiles)
        if mol is None: return None
        vals = [
            Descriptors.MolWt(mol), Descriptors.TPSA(mol), Descriptors.MolLogP(mol),
            Descriptors.NumHDonors(mol), Descriptors.NumHAcceptors(mol), Descriptors.NumRotatableBonds(mol),
            Descriptors.NumAromaticRings(mol), Descriptors.FractionCSP3(mol), Descriptors.HeavyAtomCount(mol),
            Descriptors.NHOHCount(mol), Descriptors.NOCount(mol), Descriptors.RingCount(mol),
            Descriptors.LabuteASA(mol), Descriptors.PEOE_VSA1(mol), Descriptors.PEOE_VSA2(mol),
            Descriptors.SlogP_VSA1(mol), Descriptors.EState_VSA1(mol), Descriptors.VSA_EState1(mol)
        ]
        return {f"{prefix}_{name}": val for name, val in zip(FEATURE_NAMES, vals)}
    except:
        return None

# 2. Curated Pristine Dataset (Bypassing the broken CSV for training)
print("Loading curated food and drug SMILES...")

food_compounds = [
    ("Ascorbic Acid (Vitamin C)", "C(C(C1C(=O)C(=C(O1)O)O)O)O"),
    ("Naringenin (Grapefruit)", "C1C(OC2=CC(=CC(=C2C1=O)O)O)C3=CC=C(C=C3)O"),
    ("Caffeine (Coffee/Tea)", "CN1C=NC2=C1C(=O)N(C(=O)N2C)C"),
    ("Piperine (Black Pepper)", "C1CCN(CC1)C(=O)/C=C/C=C/C2=CC3=C(C=C2)OCO3"),
    ("Sulforaphane (Broccoli)", "CS(=O)CCCCN=C=S"),
    ("Allicin (Garlic)", "C=CCSS(=O)CC=C"),
    ("Curcumin (Turmeric)", "COC1=C(C=CC(=C1)/C=C/C(=O)CC(=O)/C=C/C2=CC(=C(C=C2)O)OC)O"),
    ("Quercetin (Apples)", "C1=CC(=C(C=C1C2=C(C(=O)C3=C(C=C(C=C3O2)O)O)O)O)O"),
    ("Tyramine (Aged Cheese)", "NCCC1=CC=C(O)C=C1")
]

sample_drugs = [
    ("Warfarin", "CC(=O)CC(c1ccccc1)c2c(O)c3ccccc3oc2=O"),
    ("Atorvastatin", "CC(C)c1c(c(c2ccccc2)c(c1C(=O)Nc3ccccc3)c4ccc(F)cc4)CC(O)CC(O)CC(=O)O"),
    ("Acetaminophen", "CC(=O)Nc1ccc(O)cc1"),
    ("Aspirin", "CC(=O)Oc1ccccc1C(=O)O"),
    ("Metformin", "CN(C)C(=N)N=C(N)N"),
    ("Ibuprofen", "CC(C)CC1=CC=C(C=C1)C(C)C(=O)O")
]

rows = []
labels = []

print("Extracting 36 pairwise features...")
for food_name, food_smiles in food_compounds:
    food_feats = extract_18_descriptors(food_smiles, 'food')
    if food_feats is None: continue
    
    for drug_name, drug_smiles in sample_drugs:
        drug_feats = extract_18_descriptors(drug_smiles, 'drug')
        if drug_feats is None: continue
        
        # Merge into single 36-feature record
        combined = {**drug_feats, **food_feats}
        rows.append(combined)
        
        # Synthetic risk labeling for baseline demonstration
        logp_sum = drug_feats['drug_MolLogP'] + food_feats['food_MolLogP']
        if logp_sum > 5.0:
            labels.append(2) # High Risk
        elif logp_sum > 2.5:
            labels.append(1) # Moderate Risk
        else:
            labels.append(0) # Low Risk

df_pairwise = pd.DataFrame(rows)
y = np.array(labels)

print(f"Dataset generated: {df_pairwise.shape[0]} samples with {df_pairwise.shape[1]} features.")

# 3. Train XGBoost Model & SHAP Explainer
model = xgb.XGBClassifier(n_estimators=100, max_depth=4, learning_rate=0.1, random_state=42)
model.fit(df_pairwise, y)

explainer = shap.TreeExplainer(model)

# 4. Save Artifacts
joblib.dump(model, 'xgb_pairwise.pkl')
joblib.dump(explainer, 'shap_explainer.pkl')
joblib.dump(list(df_pairwise.columns), 'feature_names.pkl')

print("Success! Saved 'xgb_pairwise.pkl', 'shap_explainer.pkl', and 'feature_names.pkl'.")