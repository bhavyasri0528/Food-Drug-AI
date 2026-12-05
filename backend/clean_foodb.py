import os
import pandas as pd

csv_path = os.path.join('foodb_2020_04_07_csv', 'Compound.csv')

print(f"Loading {csv_path}... This takes about 10–20 seconds.")

# Load essential columns using exact FooDB column names
df = pd.read_csv(csv_path, usecols=['public_id', 'name', 'moldb_smiles'])

# Rename moldb_smiles to standard 'smiles'
df = df.rename(columns={'moldb_smiles': 'smiles'})

# Drop entries missing SMILES structures
df_clean = df.dropna(subset=['smiles'])

# Export to clean CSV
output_file = 'food_compounds_cleaned.csv'
df_clean.to_csv(output_file, index=False)

print(f"Success! Filtered down to {len(df_clean)} compounds with valid SMILES strings.")
print(f"Saved to '{output_file}'.")