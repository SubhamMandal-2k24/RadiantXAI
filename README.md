# RadiantXAI: An Explainable Deep Learning System for Medical Image Diagnostics using Grad-CAM

RadiantXAI is a chest X-ray analysis system that tells you what it thinks is in the image and also shows where it looked. It classifies 14 thoracic pathologies from the NIH ChestX-ray14 dataset, draws a Grad-CAM heatmap over the region that drove the prediction, and, unlike most projects of this kind, I measured how well those heatmaps actually line up with radiologist-drawn boxes instead of just showing a pretty overlay.

I built the whole thing myself: the training pipeline, the evaluation work, a FastAPI backend with authentication, and a React frontend.

> **Not a medical device.** This is a research and portfolio project.

## What it does

- Multi-label classification of 14 findings (Atelectasis, Cardiomegaly, Consolidation, Edema, Effusion, Emphysema, Fibrosis, Hernia, Infiltration, Mass, Nodule, Pleural Thickening, Pneumonia, Pneumothorax) with a ResNet-50 backbone and class-weighted binary cross-entropy.
- Grad-CAM heatmap for the top predicted finding, with a blend slider and a side-by-side view.
- Two kinds of users after signup:
  - **Medical technician:** sees all 14 probabilities, a per-class reliability tier based on validation AUC, a Flagged badge based on a per-class threshold, and a short methodology note with the localization numbers.
  - **General user:** gets a plain-language summary of what the model found and what each finding means.
- JWT authentication. The whole site sits behind login, so logged-out visitors only see the login and signup pages.

## Results

Everything below was measured on the held-out validation split (11,679 images) with the epoch-9 checkpoint, apart from localization, which uses the 984 NIH bounding-box annotations.

| Metric | Value |
| --- | --- |
| Macro AUC-ROC (14 classes) | 0.776 |
| Mean expected calibration error (ECE) | 0.068 |
| Mean IoU of Grad-CAM vs. ground-truth boxes | 0.184 |
| Pointing-game accuracy | 39.6% |

Per-class breakdown:

| Pathology | AUC-ROC | ECE | Grad-CAM IoU |
| --- | --- | --- | --- |
| Emphysema | 0.889 | 0.025 | n/a |
| Cardiomegaly | 0.868 | 0.039 | 0.559 |
| Effusion | 0.848 | 0.122 | 0.133 |
| Hernia | 0.841 | 0.001 | n/a |
| Edema | 0.836 | 0.031 | n/a |
| Pneumothorax | 0.823 | 0.050 | 0.092 |
| Mass | 0.766 | 0.060 | 0.119 |
| Atelectasis | 0.756 | 0.130 | 0.094 |
| Fibrosis | 0.753 | 0.027 | n/a |
| Pleural Thickening | 0.735 | 0.054 | n/a |
| Consolidation | 0.729 | 0.071 | n/a |
| Nodule | 0.709 | 0.086 | 0.016 |
| Infiltration | 0.687 | 0.230 | 0.160 |
| Pneumonia | 0.626 | 0.025 | 0.180 |

IoU is only available for the eight findings that NIH provides bounding boxes for.

A few things the numbers show:

- **Cardiomegaly is the strongest class on every axis.** High AUC, good calibration, and by far the best localization, which makes sense because the heart is large and central.
- **Small, focal findings localize poorly.** Nodule IoU is 0.016. ResNet-50's last layer is a 7x7 grid, so Grad-CAM simply cannot point at something that small.
- **Infiltration is the weakest spot.** It has the worst calibration and a low AUC even though it has many training examples, so two independent metrics agree on it.
- **Global temperature scaling did not help.** I fit one temperature (T = 1.77) and the mean ECE barely moved (0.0679 to 0.0681), because miscalibration goes in different directions for different classes. Per-class F1-optimal thresholds did give small gains for some classes (for example Hernia, +0.084 F1), and those thresholds are what the technician view uses for its Flagged badge.

The raw CSVs are in the repo root: `evaluation_results.csv`, `calibration_results.csv`, `localization_eval_results.csv`, `temperature_scaling_results.csv`, `threshold_optimization_results.csv`. Reliability diagrams for all 14 classes are in `calibration_plots/`.

## How it's built

**Data.** NIH ChestX-ray14. I split it 80/10/10 by patient ID (not by image) so no patient appears in more than one split: 89,826 train images from 24,644 patients, 11,679 validation images from 3,080, and 10,615 test images from 3,081. The split script asserts zero patient overlap.

**Model.** ImageNet-pretrained ResNet-50 with the final layer replaced by a 14-way linear head. The loss is `BCEWithLogitsLoss` with `pos_weight` computed from the training label counts. Training ran for 10 epochs on a Kaggle T4 (about 26 minutes per epoch) with a ReduceLROnPlateau scheduler, checkpoint resume across sessions, and MLflow tracking.

**Explainability.** Grad-CAM on the last convolutional block. For the localization evaluation I rescale each ground-truth box to the model's 224x224 input, threshold the CAM into a box, and compute IoU and the pointing-game hit.

**Backend.** FastAPI. Passwords are hashed with bcrypt, sessions use JWT, and users are stored in SQLite through SQLAlchemy. `/predict` requires a valid token and returns the 14 probabilities plus URLs for the original image and the heatmap. It ships with a Dockerfile (CPU PyTorch) and a docker-compose file.

**Frontend.** React 19 in plain JavaScript, built with Vite. Styling is Tailwind CSS v4, data fetching goes through TanStack Query, routing uses React Router, and the animations use `motion`. The landing page has a WebGL aurora background and a scroll-driven walkthrough built from real NIH images.

## Running it locally

You need Python 3.11 or newer, Node.js, and a trained checkpoint. The checkpoint is not in the repo because of its size (about 283 MB). Put it at `checkpoints/checkpoint.pth`. You can train your own with the steps further down.

**Backend** (PowerShell, from the repo root):

```powershell
pip install -r backend/requirements.txt
pip install torch torchvision --index-url https://download.pytorch.org/whl/cpu

cd backend
$env:PYTHONPATH = "C:\Projects\radiantxai"          # path to the repo root
$env:RADIANTXAI_CHECKPOINT = "C:\Projects\radiantxai\checkpoints\checkpoint.pth"
python -m uvicorn app.main:app --reload --port 8000
```

On macOS or Linux, use `export PYTHONPATH=$(pwd)/..` and `export RADIANTXAI_CHECKPOINT=../checkpoints/checkpoint.pth` instead. The API docs are at http://localhost:8000/docs.

**Frontend:**

```bash
cd frontend
cp .env.example .env      # optional, VITE_API_BASE_URL defaults to http://localhost:8000
npm install
npm run dev
```

**With Docker:**

```bash
docker-compose up --build
```

This mounts `./checkpoints` into the container read-only.

**Tests.** The backend has 22 tests covering auth, prediction and the preprocessing pipeline. Setting `RADIANTXAI_USE_MOCK=1` makes the API return mock predictions, so the tests run without a checkpoint or PyTorch (this is what CI does).

```bash
cd backend
pytest tests/
```

## Reproducing the ML results

Training needs a GPU, so I ran it on Kaggle with the "NIH Chest X-rays" dataset attached. Run everything from the repo root.

```bash
python -m ml.datasets.make_splits          # patient-level train/val/test CSVs
python -m ml.train --epochs 10             # trains and writes checkpoint.pth
python evaluate.py                         # per-class AUC-ROC and AP on the validation set
python calibration.py                      # ECE and reliability diagrams
python temperature_scaling.py              # temperature fit and per-class thresholds
python run_localization_eval.py            # Grad-CAM IoU and pointing game
```

`ml.train` has to be run as a module (`-m`), otherwise the `ml` package imports fail. The evaluation scripts read paths from the `RADIANTXAI_ROOT_DIR`, `RADIANTXAI_VAL_CSV` and `RADIANTXAI_CHECKPOINT` environment variables. The localization evaluation only needs the 880 bounding-box images, so it runs on a CPU laptop.

## Project layout

```
backend/            FastAPI app (auth, inference, schemas), tests, Dockerfile
  app/routers/      auth and predict endpoints
  app/inference/    model loading, preprocessing, Grad-CAM heatmaps
frontend/           React + Vite app
  src/pages/        landing, about, login, signup, dashboard, results
  src/components/   heatmap overlay, prediction bars, general-user summary, animations
  src/data/         per-class AUC, thresholds, plain-language text
ml/
  datasets/         patient-level splits and the PyTorch dataset
  models/           ResNet-50 multi-label model
  losses/           class-weighted BCE
  explainability/   Grad-CAM, Integrated Gradients, localization evaluation
  export/           ONNX export
  train.py          training loop with resume and MLflow
notebooks/          exploratory data analysis
loadtest/           Locust load test
scripts/            asset generation for the landing page
calibration_plots/  reliability diagrams for all 14 classes
*.py, *.csv         evaluation, calibration, temperature scaling and results (repo root)
```

## Limitations and next steps

This is a single ResNet-50 baseline trained for 10 epochs, and I treat the numbers above as a baseline rather than a finished model. What I'd do next:

- **Retrain with regularization.** The training loss ended far below the validation loss, so the next run adds data augmentation and weight decay, with the learning rate reset on resume.
- **Finer localization.** A 7x7 Grad-CAM grid is the reason small findings localize poorly. Using an earlier layer or a higher-resolution input should help.
- **Per-class calibration.** Since one global temperature did not fix miscalibration, per-class calibration is the obvious next experiment, mainly for Infiltration, Atelectasis and Effusion.
- **Deployment.** The ONNX export script is in place for a lighter inference path. The app currently runs locally.

## Data and credits

The model is trained on the NIH ChestX-ray14 dataset: Wang et al., "ChestX-ray8: Hospital-scale Chest X-ray Database and Benchmarks on Weakly-Supervised Classification and Localization of Common Thorax Diseases", CVPR 2017. The NIH labels were produced by automatic text mining of radiology reports, so they are noisy, and that sets a ceiling on how well any model trained on them can do.

## License

MIT. See [LICENSE](LICENSE).

## Contact

Subham Mandal: [LinkedIn](https://www.linkedin.com/in/subham-mandal-215383343) · [GitHub](https://github.com/SubhamMandal-2k24) · [2k24.csds1d.2413905@gmail.com](mailto:2k24.csds1d.2413905@gmail.com)