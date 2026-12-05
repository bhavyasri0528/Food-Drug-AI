# Food_DrugAI

The backend defaults to the preserved 28-feature canonical model. The optional structural ensemble remains experimental and requires separately retained local model artifacts. Its 51.73% accuracy and 0.4586 macro F1 come from the existing five medicine-grouped folds, not independent external validation. Model predictions are unchanged by the interface refinements.

Food_DrugAI is a research workstation for exploring how a drug and a food constituent are classified by an XGBoost model. Enter two names to see a prediction, class probabilities, molecular structures, CYP450 overlap and SHAP feature contributions. Whole-food mode repeats the analysis for selected constituents. The results are intended for education and model evaluation. Medication and dietary decisions require clinical evidence and professional review.

![Release configuration: 28 features](https://img.shields.io/badge/release_model-28_features-blue) ![Use: research and education](https://img.shields.io/badge/use-research_and_education-teal)

![Desktop workstation with analysis inputs and example pairs](docs/images/workstation-desktop.png)

[Landing page](docs/images/landing.png) · [Mobile workstation](docs/images/workstation-mobile.png) · [Method and evaluation view](docs/images/method.png)

![Pair result showing Simvastatin and Quercetin, class probabilities and the workstation interpretation](docs/images/prediction-result.png)

## Contents

[Key features](#key-features) / [Docker setup](#docker) / [Windows setup](#run-the-workstation-on-windows) / [Architecture](#system-architecture) / [Pipeline](#molecular-prediction-pipeline) / [Model and data](#model-and-data) / [API](#api-and-external-services) / [Evaluation](#evaluation-and-demonstration) / [Limitations](#limitations) / [Sources](#dataset-sources-and-research) / [Licensing](#dataset-and-model-licensing) / [Future scope](#future-scope) / [Credits](#author-and-project-credits)

## Key features

- **Screen a compound pair.** Search by name, compare the three class scores and inspect the resolved structures.
- **Inspect a prediction.** Explore SHAP contributions and see which CYP enzymes appear in both lookup records.
- **Screen a whole food.** Select a constituent count, inspect individual predictions and see how the app arrived at its aggregate.
- **Share a result.** Export JSON, copy a report or print the workstation view.

*Screenshots captured from the Docker deployment on 3 December 2026. The results view shows a live Simvastatin × Quercetin analysis, actual molecular depictions, model class probabilities, and the separately labeled heuristic risk index. These are research outputs, not clinical conclusions.*

## Run the workstation on Windows

Use two PowerShell terminals from the repository root. The existing demo environment uses Python 3.14.2, XGBoost 3.4.1, SHAP 0.52.0, scikit-learn 1.9.0 and PyBioMed 1.0. Vite requires Node 20.19+ on the 20.x line or Node 22.12+. The frontend includes an npm lockfile. The Python requirements do not constitute a complete environment lock.

**Backend.** For a fresh checkout, create the environment and install its dependencies. On the existing demo machine, reuse the working backend environment and start at the Uvicorn command.

~~~powershell
cd backend
py -3.14 -m venv venv
.\venv\Scripts\python.exe -m pip install -r requirements.txt
.\venv\Scripts\python.exe -m uvicorn main:app --host 127.0.0.1 --port 8000
~~~

The API loads the bundled model, SHAP explainer, feature names and lookup tables. It builds a local food descriptor cache on first startup. Wait for application startup to finish. Check [health](http://127.0.0.1:8000/health) for status **ready**, model_loaded **true** and n_features **28**. Interactive request and response schemas are in the [API docs](http://127.0.0.1:8000/docs).

**Frontend.** In the second terminal run the following and open the [workstation](http://localhost:5173).

~~~powershell
cd frontend
npm ci
npm run dev -- --port 5173
~~~

The frontend defaults to http://localhost:8000. Set VITE_API_BASE before starting Vite or building for another backend. Set FRONTEND_ORIGINS on the backend to the comma-separated browser origins you intend to allow.

## System architecture

~~~mermaid
flowchart TD
    UI["React workstation"] --> API["FastAPI"]
    API --> Resolve["Resolve names and structures"]
    Resolve --> Local["Local tables and cache"]
    Resolve --> PubChem["PubChem lookup"]
    API --> Features["Pair descriptors and CYP flags"]
    Features --> Model["XGBoost classifier"]
    Features --> SHAP["SHAP contributions for the predicted class"]
    API --> Whole["Whole-food constituent aggregation"]
    Whole --> Features
    API --> Narrative["Optional Gemini explanation"]
    API --> Coverage["Held-out structure counts and curated examples"]
    API --> Preview["RDKit conformer and 2D depiction"]
~~~

### Technology stack

| Layer | Components | Role |
|---|---|---|
| Browser | React, Vite, Tailwind CSS, Recharts | Workstation, interactive results and charts |
| Service | FastAPI, Pydantic, Uvicorn | Input validation, HTTP endpoints and application startup |
| Chemistry | RDKit, PyBioMed | SMILES parsing, molecular descriptors and structural similarity |
| Prediction | XGBoost, pandas, NumPy, SHAP, joblib | Feature assembly, classification, interpretation and artifact loading |
| External services | PubChem, Gemini | Compound resolution and optional written explanations |

## Molecular prediction pipeline

For **Tetracycline + Calcium**, the API resolves each name to a structure and builds a feature row in the order recorded in the shipped feature names. The classifier produced **class 1 (Positive)** in the demo check. Here, "Positive" identifies a modeled interaction. It gives no evidence that taking the combination is beneficial. The UI presents class scores, shared enzymes and SHAP contributions so a reviewer can examine the result.

## Model and data

The API resolves compound names to SMILES, computes 18 pairwise MOE descriptors with RDKit and PyBioMed, and appends five drug substrate flags and five food inhibitor flags. XGBoost classifies that 28-value row. SHAP estimates feature contributions to the model output. A shared enzyme or a high model probability alone cannot establish an interaction mechanism or clinical severity.

| Model class | Workstation label | Interpretation |
|---|---|---|
| 0 | Negative (red) | Negative interaction category in the training labels, including CYP-derived labels. |
| 1 | Positive (green) | Predicted interaction in the positive category, which includes non-CYP interactions. Green does not establish a health benefit. |
| 2 | Non-significant (gray) | Model predicts the non-significant category. Clinical safety remains unverified. |

Whole-food mode evaluates up to the selected number of constituents (default 5, maximum 25). The response distinguishes counted votes from Negative predictions set aside for lack of a shared CYP enzyme. Read both totals alongside the constituent results. The aggregate does not estimate serving size, dose or patient-specific risk.

| Repository path | Purpose |
|---|---|
| backend/main.py and backend/biomed_features.py | FastAPI routes, feature generation, prediction and explanations |
| backend/xgb_pairwise.pkl, backend/shap_explainer.pkl, backend/feature_names.pkl | Canonical inference artifacts, loaded together |
| backend/cyp_*.pkl, backend/food_to_compounds.pkl, backend/food_compounds_cleaned.csv | CYP lookups, whole-food mapping and compound catalog |
| backend/train_arcdfi_3class.py and backend/augment_pairs.csv | Training pipeline and supplementary records |
| backend/test_release_contracts.py, backend/test_curated.py, backend/live_eval.py | Mocked API behavior tests and live evaluation scripts |
| frontend/src | React workstation, molecule views, results and session history |
| paper_archive/ | Historical research materials |

Inference uses the shipped artifacts. Retraining requires the separately obtained ArcDFI data at backend/arcdfi_data/dfi_final.csv. Run training in a separate checkout to protect the deployed artifacts. Local experiment outputs and alternative model variants are maintained separately from the release.

## API and external services

| Method | Route | Purpose |
|---|---|---|
| GET | /health | Readiness, feature count and AI configuration |
| GET | /drugs/search, /foods/search, /foods/whole/search | Name autocomplete |
| POST | /predict_interaction | Pair prediction, probabilities and feature contributions |
| POST | /predict_whole_food | Constituent predictions and vote accounting |
| POST | /alternatives | Model-based candidate screening for a drug |
| POST | /structure | Computed 3D coordinates, heavy-atom count and 2D drawing for the submitted SMILES |
| POST | /ai/explain | Optional narrative about pair or whole-food results |

PubChem lookups can require network access for uncached compounds. For optional Gemini explanations, copy backend/.env.example to backend/.env if you do not already have one. Set GEMINI_API_KEY there and restart the API. GEMINI_MODEL and GEMINI_MODEL_FALLBACK select the models. The prediction and deterministic frontend explanation remain available when the narrative service fails.

Keep API keys on the backend. Requests to PubChem and Gemini can disclose the compound query or explanation context to the provider. Use public example compounds for demonstrations. Load pickle/joblib artifacts only from a trusted release. Local environment files, raw data and generated caches stay outside version control. The loopback setup above is intended for local use.

## Evaluation and demonstration

The canonical model classified **20 of 27 curated pairs correctly (74.1%)**. A December 1 in-process run completed all 27 cases: Negative 6/8, Positive 12/15 and Non-significant 2/4. A separate five-fold grouped experiment on ArcDFI plus augmentation produced the following out-of-fold results. The grouping unit determines which entities are held out.

| Held-out unit | Accuracy | Macro F1 |
|---|---:|---:|
| Drug-food pair | 97.89% | 0.9791 |
| Drug | 40.96% | 0.2716 |
| Food constituent | 62.90% | 0.5558 |

The result panel looks up per-medicine held-out counts by exact canonical structure. Where no structure matches, it shows named curated example coverage when available. These sources answer different questions.

The unseen-drug result is especially relevant when presenting a prediction for a new medicine. Pair-grouped folds can still contain familiar drugs and foods. The probabilities are uncalibrated model scores. The small curated set and the grouped experiment answer different evaluation questions.

For the demo, check health first, then run **Simvastatin × Quercetin** (previously observed class 0), **Tetracycline × Calcium** (class 1) and **Caffeine × Ascorbic Acid** (class 2). Open the SHAP view for one pair, then demonstrate how a whole-food result counts its constituents. Warm up these lookups before presenting. A cold alternatives screen can take several minutes.

Run the focused backend tests from backend/. For the curated evaluation, keep the API running on port 8000 in another terminal.

~~~powershell
.\venv\Scripts\python.exe -m unittest -v test_release_contracts
.\venv\Scripts\python.exe test_curated.py
~~~

Run frontend checks from frontend/.

~~~powershell
npm run lint
npm run build
~~~

## Limitations

- Holding out entire drugs reduced accuracy from 97.89% on pair-grouped folds to 40.96%. A familiar drug can appear in training and test sets when only pairs are held out. Unseen medicines are a substantially harder use case.
- Some training labels derive from CYP overlap, and CYP flags are also inputs. Agreement with these labels gives limited independent evidence of biological validity.
- The curated evaluation has 27 cases, including only four Non-significant examples. Two correct predictions in that class give 50% recall, with considerable uncertainty.
- A whole-food screen covers selected constituents. It does not model their concentrations, preparation, exposure, dose or patient history. SHAP explains a prediction and cannot establish causality.

## Dataset sources and research

| Source | Use in this project |
|---|---|
| [ArcDFI publication](https://doi.org/10.1371/journal.pcbi.1013055) and [KU-MedAI data repository](https://github.com/KU-MedAI/ArcDFI) | Source of the pair data used by the training script. Food_DrugAI trains its own XGBoost classifier. |
| [FooDB downloads](https://www.foodb.ca/downloads) | Source for food constituent data used in the local catalog and whole-food mapping. |
| [NCBI PubChem](https://pubchem.ncbi.nlm.nih.gov/) | Runtime lookup of compound records and structures. |
| [Explainable drug-food prediction study](https://doi.org/10.3390/s23083962) and [companion repository](https://github.com/Henrykaa/drug_food_interactions) | Prior three-class research represented in the paper archive. Its published results belong to that study. |
| [SHAP paper](https://arxiv.org/abs/1705.07874) | Methodological reference for interpreting feature contributions. |
| [Project augmentation records](backend/augment_pairs.csv) and [curated questions](backend/curated_test_set.csv) | Supplementary training rows and the separate 27-pair evaluation set, respectively. |

## Dataset and model licensing

| Material | Recorded licensing status |
|---|---|
| Workstation source and trained artifacts | This release contains no root license or separate model license. Public reuse and redistribution permissions have not been established here. |
| ArcDFI records and historical research archive | Licensing for redistribution of the specific bundled or derived materials remains unverified. Consult the upstream repositories and original data providers. |
| FooDB-derived tables | FooDB's downloads page displays CC BY-NC 4.0 and directs users to its terms for use and distribution. Consult the terms for the particular release and intended use. [FooDB downloads](https://www.foodb.ca/downloads) |
| PubChem records | Source-specific conditions can apply. Check the contributing source when reusing downloaded records. [PubChem data sources](https://pubchem.ncbi.nlm.nih.gov/sources/) |

## Future scope

Evaluate new medicines on an independent external dataset, estimate probability calibration using training-only folds, and investigate how measured constituent concentrations affect whole-food aggregation.

## Author and project credits

**Koushik Adapala** is credited in the release history. The workstation builds on the ArcDFI authors' data, the FooDB and PubChem teams' compound resources, and the open-source chemistry and machine-learning projects listed above. The original authors of the archived research are credited through their publication and companion repository.

## Docker

Start the verified local deployment from the repository root:

```powershell
docker compose up --build -d --wait --wait-timeout 600
```

Open [localhost:8080](http://localhost:8080). First startup builds the food-feature cache and may take several minutes. Both services have health checks; the backend is available through the frontend’s `/api` proxy. The optional `backend/.env` is injected at runtime and excluded from images.

See [Docker deployment](docs/docker.md) for configuration, verification commands, and public-hosting considerations.
