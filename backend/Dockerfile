FROM python:3.14.2-slim-bookworm
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 PIP_NO_CACHE_DIR=1 MODEL_VARIANT=canonical
RUN apt-get update && apt-get install -y --no-install-recommends libgomp1 libxrender1 libxext6 && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY requirements-docker.txt ./requirements.txt
RUN pip install -r requirements.txt
# RDKit SVG drawing loads font libraries separately from prediction imports.
RUN apt-get update && apt-get install -y --no-install-recommends libexpat1 libfreetype6 libfontconfig1 fonts-dejavu-core && rm -rf /var/lib/apt/lists/*
RUN python -c "from rdkit.Chem.Draw import rdMolDraw2D"
RUN useradd --create-home --uid 10001 app && chown app:app /app
COPY --chown=app:app . ./
USER app
EXPOSE 8000
HEALTHCHECK --interval=15s --timeout=5s --start-period=300s --retries=5 CMD python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8000/health', timeout=4)"
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
