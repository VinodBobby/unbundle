# Unbundle ML Pipeline

## Structure

```
ml/
├── training/       — Model training scripts and configs
├── datasets/       — Dataset manifests and preprocessing scripts (NOT raw data)
├── eval/           — Evaluation scripts and metrics
├── labeling/       — Labeling tool configs and schemas
└── model-registry/ — Exported model artifacts and metadata
```

## Important

Raw audio/video data is never committed to this repository. Datasets live in S3/cloud storage. Only manifests, preprocessing scripts, and metadata belong here.

## Setup

```bash
cd ml
python -m venv .venv
source .venv/bin/activate
pip install -e ".[dev]"
```
