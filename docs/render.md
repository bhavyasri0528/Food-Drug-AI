# Render deployment

Status: prepared and locally tested; no live Render service has been deployed yet.

Use `Dockerfile.render` with repository-root build context and branch `codex/workstation-release`. This image serves React at `/` and the original API at `/api`. It listens on Render's `PORT` (default 10000), uses `/api/health`, and precomputes the deterministic food descriptor cache during the build. Canonical model artifacts and prediction behavior are unchanged.

Keep the GitHub repository private. Install/connect Render's GitHub integration with access limited to Food_Drug. Select the Food_DrugAI project and Production environment. The standalone `render.yaml` blueprint is also provided.

The 512 MB constrained startup was killed for exceeding memory (exit 137, OOMKilled=true). At 2 GB, all nine backend regressions and the full HTTP smoke test passed (SPA routes, health, compound probabilities, SHAP, structure SVG, whole-food predictions). The prepared blueprint requests Standard / 1 CPU / 2 GB; this is paid hosting and requires the owner's approval before deployment. Check Render's current price in the service form. No paid service has been created.

Set the non-secret class labels and severity weights shown in `render.yaml` to match the demo configuration. Gemini is optional: the owner can add GEMINI_API_KEY directly in Render's secret environment settings. Never copy `.env` into the image or commit it. Without the key, deterministic explanations and predictions remain available.

After deployment, run `python scripts/docker_smoke.py https://YOUR-SERVICE.onrender.com` and check the rendered prediction screen. The local Compose deployment remains unchanged.
