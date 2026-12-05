# Docker deployment

Run from the repository root with Docker Desktop in Linux-container mode:

```powershell
docker compose up --build -d --wait --wait-timeout 600
```

Open http://localhost:8080. The frontend uses `/api` through Nginx, so no browser-facing backend port or build-time host address is needed. Deep links such as `/check` resolve to the React application. Set `APP_PORT` before starting to change the local port. The default binds only to loopback.

The optional `backend/.env` is injected at runtime, never copied into an image. Existing class labels and heuristic weights are preserved through that file. Copy `backend/.env.example` if configuring a fresh checkout. Gemini explanations require a valid API key; predictions and deterministic interpretation do not. Do not publish resolved Compose configuration because it includes runtime environment values.

The backend always uses the canonical model. Docker's build context allowlist includes only runtime modules, canonical artifacts, lookup data, and contract tests. Experiments, alternate models, notebooks, local caches, backups and `.env` are excluded. Model files are copied unchanged. The Python dependency versions match the tested local environment; the Linux image also passed all nine backend regressions and live HTTP smoke tests. The backend runs as a non-root user.

First startup builds a food-feature cache and may take several minutes. Cache changes are isolated inside the container and are regenerated when the container is recreated. This does not modify host files. PubChem resolution needs outbound network access; its availability can affect name-based predictions. The frontend's external molecular-viewer resources also require network access.

```powershell
docker compose ps
docker compose logs --tail 50
docker compose exec -T backend python -m unittest test_release_contracts -v
python scripts/docker_smoke.py
docker compose stop
```

This configuration is for local deployment verification. Internet deployment still requires a chosen hostname, TLS termination, and appropriate access controls. Never expose Docker's daemon API.

Verified on 2026-12-03: both containers healthy; canonical model and 21,054 cached food feature entries loaded. Compound prediction, SHAP, real structure SVG and whole-food prediction passed through Nginx. Desktop/mobile browser screenshots were captured and visually inspected; the screenshots directory was subsequently removed locally outside this Docker change. The full historical curated accuracy benchmark was not rerun as part of Docker verification.
