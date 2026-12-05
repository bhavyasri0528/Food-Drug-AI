import pandas as pd
from rdkit import Chem
from rdkit import RDLogger
RDLogger.DisableLog('rdApp.*')


def canon(s):
    try:
        m = Chem.MolFromSmiles(str(s))
        return Chem.MolToSmiles(m) if m else None
    except Exception:
        return None


nif = canon('CC1=C(C(C(=C(N1)C)C(=O)OCC(C)C)C2=CC=CC=C2[N+](=O)[O-])C(=O)OC')
ber = canon('CC(C)=CCC/C(C)=C\\COc1c2ccoc2cc2oc(=O)ccc12')

print('Looking for canonical SMILES:')
print('  Nisoldipine:', nif)
print('  Bergamottin:', ber)
print()

nif_count = 0
ber_count = 0
nif_cyp = set()
ber_cyp = set()
total = 0

chunks = pd.read_csv(
    'arcdfi_data/dfi_final.csv',
    usecols=[
        'drugcompound_smiles', 'foodcompound_smiles',
        '1A2_Sub', '2C9_Sub', '2C19_Sub', '2D6_Sub', '3A4_Sub',
        '1A2_Inh', '2C9_Inh', '2C19_Inh', '2D6_Inh', '3A4_Inh',
    ],
    chunksize=50000, engine='python', on_bad_lines='skip',
)

for chunk in chunks:
    total += len(chunk)
    for _, row in chunk.iterrows():
        if canon(row['drugcompound_smiles']) == nif:
            nif_count += 1
            if row['3A4_Sub'] is True:
                nif_cyp.add('3A4')
        if canon(row['foodcompound_smiles']) == ber:
            ber_count += 1
            if row['3A4_Inh'] is True:
                ber_cyp.add('3A4')

print(f'Total rows: {total}')
print(f'Nisoldipine appears as drug: {nif_count} times')
print(f'  Flagged 3A4 substrate: {sorted(nif_cyp) or "never"}')
print(f'Bergamottin appears as food: {ber_count} times')
print(f'  Flagged 3A4 inhibitor: {sorted(ber_cyp) or "never"}')
