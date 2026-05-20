# AI_PROJECT_CONTEXT

## 1. Current State — ALL LAYERS COMPLETE ✅

### Backend (FastAPI)
| Layer | Status | File |
|-------|--------|------|
| 1 & 2: Data Ingestion & Normalization (spaCy NER, date parsing) | ✅ Complete | `ml/pipeline_logic.py` |
| 3: Proxy Labeling (NIFTY 50 5-day rolling vol, >1.5σ threshold) | ✅ Complete | `ml/pipeline_logic.py` |
| 4: Feature Engineering (SentenceBERT 384-dim + 5-D feature vector) | ✅ Complete | `ml/pipeline_logic.py` |
| 5: Model Training (XGBoost, Random Forest 200t, LogReg) | ✅ Complete | `train_models.py` |
| 6: Policy Maker Sandbox (`POST /api/events/sandbox`) | ✅ Complete | `routes/events.py` |
| 6b: Event Deep Analysis (`GET /api/events/analyze/{id}`) | ✅ Complete | `routes/events.py` |
| 7: SHAP Explainability + Sector Knowledge Base | ✅ Complete | `ml/sandbox_shap_explainer.py` |

### Frontend (React + Vite)
| Feature | Status | File |
|---------|--------|------|
| Policy Maker Sandbox page | ✅ Complete | `frontend/src/pages/Sandbox.jsx` |
| Clickable event analysis modal | ✅ Complete | `frontend/src/pages/EventAnalysisModal.jsx` |
| Dashboard with "Policy Sandbox" nav button | ✅ Complete | `frontend/src/pages/Dashboard.jsx` |
| API service helpers | ✅ Complete | `frontend/src/services/api.js` |

## 2. Model Logic

### Model 1 — XGBoost (Event Type τ)
- Classes: `monetary_policy`, `fraud`, `merger`, `legal`, `earnings`, `regulatory`, `bankruptcy`, `market_crash`
- Features: SentenceBERT 384-dim + 5-dim engineered vector
- Training: 500 samples from `IndianFinancialNews.csv` + synthetic augmentation for rare classes

### Model 2 — Random Forest (Risk Severity ρ)
- `n_estimators=200`, `random_state=42`
- Output: `high | medium | low`
- Proxy Labeling: 5-day rolling NIFTY 50 vol > 1.5σ → High

### Model 3 — Logistic Regression (Impact Duration δ)
- `max_iter=1000` (multinomial by default in sklearn ≥1.5)
- Output: `long_term | medium_term | short_term`

## 3. Data Integrity

| Dataset | Path | Usage |
|---------|------|-------|
| `IndianFinancialNews.csv` | `data/` | Layer 1 ingestion, NER extraction |
| 9x `*-NIFTY 50-*.csv` | `data/` | Proxy labeling (concatenated in `pipeline_logic.py`) |
| `Sentences_AllAgree.txt` | `data/FinancialPhraseBank-v1.0/` | Sentiment baseline (read with `latin-1` encoding) |

**Proxy Logic:** `5-day rolling std(pct_change) > 1.5 × global std` → label as High Risk / Long-term

## 4. Key Architecture Decisions

- **Global Explainer Cache:** `_explainer_cache` singleton in `events.py` — SentenceBERT loaded once per server restart, not per request (avoids timeout on first call)
- **Sector Knowledge Base:** Hard-coded `SECTOR_IMPACT_MATRIX` in `sandbox_shap_explainer.py` maps all 8 event types to sector-specific pain points, affected stocks, and risk narratives
- **Frontend Modal:** `EventAnalysisModal.jsx` fires `GET /api/events/analyze/{id}` with 60s timeout on click; uses the same explainer pipeline as sandbox

## 5. API Endpoints

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/api/events/` | All events (paginated) |
| GET | `/api/events/stats` | Risk distribution stats |
| GET | `/api/events/critical` | Critical-only events |
| GET | `/api/events/history?days=N` | Timeline data for charts |
| GET | `/api/events/analyze/{id}` | **Deep analysis of a specific event** |
| POST | `/api/events/sandbox` | Policy Maker Sandbox |

## 6. No Pending Tasks — Platform is Fully Operational
