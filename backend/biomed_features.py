import joblib
from pathlib import Path

from PyBioMed.PyMolecule import moe
from PyBioMed.PyInteraction import PyInteraction
from rdkit import Chem
from rdkit import RDLogger
from rdkit.Chem import AllChem

RDLogger.DisableLog('rdApp.*')

FP_BITS = 512
FP_RADIUS = 2

FEATURE_18 = [
    'MTPSA+MTPSA', 'MRVSA9', 'MRVSA8', 'MRVSA0', 'MRVSA2',
    'VSAEstate10+VSAEstate10', 'EstateVSA0*LabuteASA', 'PEOEVSA12',
    'PEOEVSA10', 'PEOEVSA5', 'PEOEVSA9', 'slogPVSA2', 'slogPVSA0',
    'slogPVSA9', 'VSAEstate7+VSAEstate7', 'EstateVSA7', 'EstateVSA2',
    'EstateVSA1*VSAEstate8',
]

_CAL_PATH = Path(__file__).resolve().parent / "calibration.pkl"
if _CAL_PATH.exists():
    _cal = joblib.load(_CAL_PATH)
    _SCALE = _cal["scale"]
    _SHIFT = _cal["shift"]
else:
    _SCALE = None
    _SHIFT = None


def _calibrate(values):
    if _SCALE is None:
        return values
    return [
        float(values[i] * _SCALE[i] + _SHIFT[i])
        for i in range(len(values))
    ]


def compute_moe(smiles):
    mol = Chem.MolFromSmiles(smiles)
    if mol is None:
        return None
    try:
        return moe.GetMOE(mol)
    except Exception:
        return None


def pair_features(drug_smiles, food_smiles):
    d = compute_moe(drug_smiles)
    f = compute_moe(food_smiles)
    if d is None or f is None:
        return None
    return _combine(d, f)


def _combine(d, f):
    try:
        a = PyInteraction.CalculateInteraction1(d, f)
        b = PyInteraction.CalculateInteraction2(d, f)
        c = PyInteraction.CalculateInteraction3(d, f)
        a.update(b)
        a.update(c)
        values = []
        for name in FEATURE_18:
            v = a.get(name, 0.0)
            values.append(float(v) if v is not None else 0.0)
        return _calibrate(values)
    except (KeyError, TypeError, ValueError):
        return None


def pairwise_from_cached(drug_moe, food_moe):
    return _combine(drug_moe, food_moe)


def morgan_fp(smiles, nBits=FP_BITS):
    """ECFP-style Morgan fingerprint as a float bit vector.

    Returns None when the SMILES cannot be parsed. Bit order matches
    RDKit's GetMorganFingerprintAsBitVect (radius=2) and must stay in
    sync between training and inference.
    """
    try:
        mol = Chem.MolFromSmiles(str(smiles))
        if mol is None:
            return None
        bv = AllChem.GetMorganFingerprintAsBitVect(
            mol, FP_RADIUS, nBits=nBits)
        return [float(b) for b in bv]
    except Exception:
        return None