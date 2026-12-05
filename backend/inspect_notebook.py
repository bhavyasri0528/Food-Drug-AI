from pathlib import Path

nb_path = Path(r"C:\Food_DrugAI\paper_archive\clinical_recommendation.ipynb")
text = nb_path.read_text(encoding="utf-8")
print(text)
