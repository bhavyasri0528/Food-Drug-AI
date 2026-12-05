"""
Rebuild the food CYP-inhibitor lookup the right way.

Problem: filter_cyp_lookup.py kept only 5 exact-name matches, so Class 0
(Negative) can almost never fire. ArcDFI's raw _Inh flags are too noisy to
use wholesale (sodium, iron and starch are flagged).

Fix: literature-driven perpetrator list with VARIANT-tolerant matching
against the 70k food CSV, ArcDFI flags where they exist, curated default
enzymes otherwise, and a PubChem fallback for blockbusters missing locally
(e.g. EGCG, dihydroxybergamottin). Hyperforin is deliberately EXCLUDED:
it is a CYP3A4 inducer, the wrong direction for inhibitor flags.

Run:  venv/Scripts/python rebuild_cyp_lookup.py
"""
import joblib
import httpx
import pandas as pd
from pathlib import Path
from rdkit import Chem
from rdkit import RDLogger

RDLogger.DisableLog('rdApp.*')
BASE = Path(__file__).resolve().parent

# Sugar-conjugated derivatives (glucosides etc.) have very different
# pharmacokinetics from the aglycone: exclude them from VARIANT matches.
# Exact-name matches (e.g. Naringin itself) are always kept.
SUGAR_WORDS = ('glucoside', 'galactoside', 'rutinoside', 'glucuronide',
               'rhamnoside', 'xyloside', 'arabinoside', 'apioside',
               'sophoroside', 'glucosyl', 'malonate', 'pyranos', 'furanos',
               'rhamno', 'oligosaccharide')

# name -> (match variants, default enzymes if ArcDFI has no flags)
PERPETRATORS = {
    'Bergamottin': (['bergamottin'], {'3A4'}),
    "6',7'-Dihydroxybergamottin": (['dihydroxybergamottin'], {'3A4'}),
    'Bergapten': (['bergapten'], {'3A4'}),
    'Naringin': (['naringin'], {'3A4'}),
    'Naringenin': (['naringenin', 'chalconaringenin'], {'3A4', '1A2'}),
    'Quercetin': (['quercetin'], {'1A2', '2C9', '2C19', '3A4'}),
    'Kaempferol': (['kaempferol'], {'1A2', '3A4'}),
    'Apigenin': (['apigenin'], {'2C9', '2D6', '3A4'}),
    'Resveratrol': (['resveratrol'], {'1A2', '2C9', '3A4'}),
    'Curcumin': (['curcumin'], {'1A2', '2C9', '3A4'}),
    'Piperine': (['piperine'], {'3A4', '2C9', '1A2'}),
    'Capsaicin': (['capsaicin'], {'2C9', '3A4'}),
    'Gingerol': (['gingerol'], {'2C9', '3A4'}),
    'EGCG': (['epigallocatechin gallate', 'egcg'], {'3A4', '2C9', '2D6'}),
}

PUBCHEM_FALLBACK = {  # PubChem names for blockbusters missing locally
    'EGCG': 'Epigallocatechin gallate',
    "6',7'-Dihydroxybergamottin": "6',7'-Dihydroxybergamottin",
    'Bergapten': 'Bergapten',
}


def canon(s):
    try:
        m = Chem.MolFromSmiles(str(s))
        return Chem.MolToSmiles(m) if m else None
    except Exception:
        return None


def pubchem_smiles(name):
    from urllib.parse import quote
    try:
        r = httpx.get(
            'https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/name/'
            f'{quote(name)}/cids/JSON',
            timeout=15, headers={'User-Agent': 'FoodDrugAI-Educational/5.0'},
        )
        if r.status_code != 200:
            return None
        cids = r.json().get('IdentifierList', {}).get('CID', [])
        if not cids:
            return None
        r = httpx.get(
            f'https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/cid/'
            f'{cids[0]}/property/IsomericSMILES/JSON',
            timeout=15, headers={'User-Agent': 'FoodDrugAI-Educational/5.0'},
        )
        if r.status_code != 200:
            return None
        props = r.json().get('PropertyTable', {}).get('Properties', [])
        if not props:
            return None
        return props[0].get('IsomericSMILES') or props[0].get('SMILES')
    except Exception:
        return None


print('Loading ArcDFI food _Inh flags...')
ENZ = ['1A2', '2C9', '2C19', '2D6', '3A4']
INHS = [f'{e}_Inh' for e in ENZ]
arcdfi_inh = {}
chunks = pd.read_csv(BASE / 'arcdfi_data' / 'dfi_final.csv',
                     usecols=['foodcompound_smiles'] + INHS,
                     chunksize=100_000, engine='python', on_bad_lines='skip')
for ch in chunks:
    flags = ch[INHS].fillna(False).astype(bool)
    for smi, row in zip(ch['foodcompound_smiles'], flags.itertuples(index=False)):
        cs = canon(smi)
        if cs is None or not any(row):
            continue
        arcdfi_inh.setdefault(cs, set()).update(
            e for e, v in zip(ENZ, row) if v)
print(f'  ArcDFI inhibitor SMILES: {len(arcdfi_inh)}')

print('\nMatching perpetrators against local food CSV...')
food_names = []
for row in pd.read_csv(BASE / 'food_compounds_cleaned.csv',
                       usecols=['name', 'smiles']).dropna().itertuples(index=False):
    cs = canon(row.smiles)
    if cs:
        food_names.append((str(row.name).strip(), cs))

new_inh = {}
for label, (variants, default_enz) in PERPETRATORS.items():
    matched = set()
    for n, cs in food_names:
        nl = n.casefold()
        if not any(v in nl for v in variants):
            continue
        exact = nl in variants or nl == label.casefold()
        if not exact and any(s in nl for s in SUGAR_WORDS):
            continue
        matched.add((n, cs))
    if not matched and label in PUBCHEM_FALLBACK:
        ps = pubchem_smiles(PUBCHEM_FALLBACK[label])
        pcs = canon(ps) if ps else None
        if pcs:
            matched = {(f'{label} (PubChem)', pcs)}
            print(f'  {label}: not local, resolved via PubChem')
        else:
            print(f'  {label}: PubChem fallback failed for '
                  f'"{PUBCHEM_FALLBACK[label]}"')
    if not matched:
        print(f'  {label}: NO MATCH — skipped')
        continue
    for name, cs in matched:
        enz = set(arcdfi_inh.get(cs, set())) or set(default_enz)
        new_inh.setdefault(cs, set()).update(enz)
    print(f'  {label}: {len(matched)} structure(s), '
          f'e.g. {sorted(n for n, _ in matched)[0]}')

# Keep the existing 5 (they are a subset, union for safety)
old = joblib.load(BASE / 'cyp_food_inhibitors.pkl')
for k, v in old.items():
    new_inh.setdefault(k, set()).update(v)

print(f'\nOld lookup: {len(old)} entries')
print(f'New lookup: {len(new_inh)} entries')
joblib.dump(new_inh, BASE / 'cyp_food_inhibitors.pkl')
print('Saved cyp_food_inhibitors.pkl')
