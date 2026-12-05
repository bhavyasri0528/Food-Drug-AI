"""Clean food_compounds_cleaned.csv: drop pigments/dyes, lipid-shorthand
combinatorial entries, and confirmed industrial chemicals. Keep minerals,
flavors, and natural toxicants. Backup first, report everything."""
import re
import shutil
import pandas as pd
from pathlib import Path

BASE = Path('.')
SRC = BASE / 'food_compounds_cleaned.csv'
BAK = BASE / 'backup_pre_retrain' / 'food_compounds_cleaned.csv'

if not BAK.exists():
    shutil.copy2(SRC, BAK)
    print('backup ->', BAK)
else:
    print('backup already exists, keeping original')

df = pd.read_csv(SRC)
print('before:', len(df))

PIGMENT = re.compile(r'C\.I\.|pigment|\bdye\b|trademark|\blake\b|colour index',
                     re.IGNORECASE)
LIPID = re.compile(r'^(Lyso)?(PC|PE|PS|PG|PI|PA|TG|DG|MG|CL|SM|Cer|GlcCer|GalCer|'
                   r'LPC|LPE)\(', re.IGNORECASE)
BLOCK = {
    'quinacridone', 'toluidine', 'o-toluidine',
    '4,11-dichloro-5,12-dihydroquino[2,3-b]acridine-7,14-dione',
    'aniline', 'chloroform', 'pyridine', 'quinoline',
}
MUST_KEEP = ['calcium', 'oleic acid', 'glucose', 'quercetin', 'bergamottin',
             'naringin', 'berberine', 'ascorbic acid', 'caffeine',
             'tetracycline', 'sodium', 'iron', 'ethanol', 'kaempferol',
             'apigenin', 'curcumin', 'piperine', 'capsaicin']

name = df['name'].fillna('').str.strip()
is_pigment = name.str.contains(PIGMENT, na=False)
is_lipid = name.str.contains(LIPID, na=False)
is_block = name.str.casefold().isin(BLOCK)
drop = is_pigment | is_lipid | is_block

print(f'drop pigment/dye: {is_pigment.sum()}')
print(f'drop lipid shorthand: {is_lipid.sum()}')
print(f'drop blocklist: {is_block.sum()}')
print('dropped samples:', name[drop].head(5).tolist())

kept = df[~drop].reset_index(drop=True)
missing = [k for k in MUST_KEEP if k not in set(kept['name'].str.casefold())]
assert not missing, f'MUST_KEEP missing: {missing}'
print('must-keep check: all present')

kept.to_csv(SRC, index=False)
print(f'after: {len(kept)} (removed {drop.sum()})')
