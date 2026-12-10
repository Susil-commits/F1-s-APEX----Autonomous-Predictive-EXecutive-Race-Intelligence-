# APEX — Engineering Honesty, Limitations & Reality Check

**What APEX actually computes, what is real Machine Learning vs. deterministic simulation, and where our models fail.**

---

## 1. Plain-English Reality Check: What Each Component Actually Is

Many AI/ML demos blur the line between trained models, rule engines, and third-party APIs. APEX separates every layer explicitly so reviewers, race engineers, and users know **exactly** what is running underneath every number on screen:

| Feature / UI Element | Underlying Mechanism | Real ML or Deterministic / Physics? | What It Uses & Does Not Use |
|---|---|---|---|
| **Projected Finish (`P1–P20`)** | `CatBoostRegressor` trained on real 2022–2025 F1 races | **Real Supervised ML** | Uses 12 strictly pre-race causal features. Never sees lap-1 incidents, live pit stops, or current-race points. |
| **Symmetric Uncertainty Window (`90%`)** | Split-Conformal Calibration (`q̂ = ±7.16 pos`) | **Distribution-Free Conformal Statistics** | Calibrated chronologically on the last 20% of `2022–2025` training rows (`368` calibration samples). |
| **Asymmetric Band (`P10–P90`)** | 3 Gradient-Boosted Quantile Models + CQR (`cqr_margin = +1.98`) | **Real ML + Conformalized Quantiles (CQR)** | Captures pole-sitter downside risk and backmarker upside asymmetry while correcting under-coverage (`61.3%` raw → `83.8%` CQR validation). |
| **Full 20-Car Grid Ordering (`/predict/grid`)** | Hybrid `0.75 * CatBoostRegressor + 0.25 * CatBoostRanker` | **Real Regression + Learning-to-Rank ML** | `CatBoostRanker(PairLogitPairwise)` is trained grouped by `(season, round)` (`2025 val Spearman ρ = 0.652`). |
| **Win & Podium % Odds** | Parametric Normal CDF (`residual_std`) around continuous prediction | **Parametric Calibration Approximation** | Not calibrated via Platt scaling / isotonic logistic regression; intended as directional odds aligned with position ranking. |
| **Monte Carlo Pit Strategy (`10,000` rollouts)** | Vectorized NumPy stochastic race-time & Safety Car simulator | **Stochastic Physics Simulation** | Uses parametric pit-loss deltas, Safety Car hazard priors (`CIRCUIT_SC_HAZARD_RATES`), and tyre deg curves — *not* trained on private team GPS telemetry. |
| **Pirelli Tyre Cliff Curve & Undercut** | Quadratic thermal wear + exponential cliff penalty (`>75% wear`) | **Physics-Informed Formula** | Domain mathematical approximation of thermal degradation, track temperature scaling, and cliff onset — *not* compound-specific wind-tunnel tire data. |
| **Tactical Brief (`/strategy/brief`)** | Hierarchical L0–L3 Context Assembler + Sandboxed `<200ms` Harness | **Deterministic Rule Engine** | Priority logic: Safety Car pit window → Pirelli cliff → `<1.4s` undercut defense → stay out. |
| **Race Engineer Narrative (`/predict/narrate`)** | Optional LLM API (`groq → openai → gemini` failover) + FIA TF-IDF RAG | **Generative LLM + Local Vector Retrieval** | Gracefully degrades to `None` when API keys are unset or external providers fail; core ML prediction still succeeds unchanged. |
| **Live Race Calendar & Weather** | Jolpica F1 REST API & Open-Meteo Forecast API (TTL-cached) | **Live External Data + Static Fallbacks** | Automatically falls back to bundled static 2026 calendar/seasonal weather priors if upstream APIs time out or rate-limit. |

---

## 2. Honest Model Ceiling & Measured Weaknesses

### Why Is 2026 Holdout $R^2 = 0.437$ ($\text{MAE} = 3.577$)?
Formula 1 race outcomes contain massive irreducible chaos after qualifying ends:
- Lap-1 turn-1 collisions, punctures, and mechanical retirements (~15%–20% DNF incidence per grid)
- Unpredictable mid-race Safety Cars and Red Flags inverting pit-stop strategies
- Track-evolution errors, slow pit stops, and steward time penalties

On strictly pre-race priors across **462 unseen 2026 driver-race entries** (the 2026 regulation reset season):
- **Naive Mean Baseline (`P10.5`)**: `4.991` positions MAE
- **APEX CatBoostRegressor**: **`3.577` positions MAE** (`28.3%` error reduction vs naive, `R² = 0.437`, Spearman `ρ = 0.671`)
- We deliberately **do not** feed current-race points, race-day fastest laps, or in-race pit deltas into Tier-1 features. Doing so would artificially inflate $R^2$ above `0.90` via target leakage while making the model useless before lights out.

### The Street Circuit Disparity (`R² = 0.336` vs `0.482`)
Aggregating a single metric hides sharp reliability differences by track type (from [`core/training/evaluate.py`](../core/training/evaluate.py)):

| Track Category | Holdout Samples | MAE (pos) | RMSE | Holdout $R^2$ | Conformal Coverage | Honest Takeaway |
|---|---:|---:|---:|---:|---:|---|
| **High-Speed** | 66 | 3.49 | 4.57 | **0.482** | 89.4% | Slipstream and engine power sensitivity make finish order more predictable. |
| **Permanent** | 286 | **3.43** | 4.64 | **0.465** | **91.6%** | Clean racing room produces the strongest empirical calibration. |
| **Street** | 110 | **4.02** | **5.17** | **0.336** | **86.4%** | Walls close to apex, high Safety Car rates (>70%), and limited overtaking yield higher error and slightly lower subgroup coverage. |

### Why Conformal Intervals Are Wide (`±7.16` Positions)
- To mathematically guarantee **90.0% empirical coverage** across unforeseen chaos (like a pole-sitter retiring on lap 10 and finishing P19), symmetric split conformal calibration requires a margin of **`±7.156` positions** (mean interval width `14.31`).
- Uncalibrated quantile regression (`P10/P50/P90`) produces tighter boxes (`9.35` mean width) **at the cost of dropping to `61.3%` empirical coverage**.
- Applying **Conformalized Quantile Regression (`cqr_margin = +1.98`)** balances asymmetry and coverage: validation coverage rises to **`83.8%`** (`12.82` mean width) while preserving directional bounds (`P1` upside clamping).

### Why Sector Times (`S1/S2/S3`) Were Removed
Earlier experiments synthesized sector-time deltas proportionally from overall qualifying delta (`quali_delta_s`). Backtesting revealed it added **`+0.008` MAE** (virtually zero predictive value) while misrepresenting synthetic estimates as real telemetry. Sector deltas were permanently removed; all shipped models use strictly verifiable **12 features**.

---

## 3. Data & Operational Limitations to Understand

1. **No Private Telemetry**: APEX has no access to FIA team-internal telemetry (fuel load maps, ERS battery deployment traces, brake-by-wire pressures, or wind-tunnel aero maps).
2. **Constructor Rebrands Across Eras**: F1 teams rebrand (`Alfa Romeo → Sauber → Audi`; `AlphaTauri → RB / Racing Bulls`). [`JolpicaAdapter.normalize_constructor_id`](../core/ingestion/jolpica_adapter.py) merges continuous operational lineages (`sauber_audi`, `rb_faenza`), though true regulation resets (like 2026 Active Aero + 50/50 ICE/MGU-K split) still introduce structural shifts early in a season.
3. **Synthetic Fallback Isolation**: Unit tests or offline cold boots without `real_prerace_dataset.csv` can fall back to `generate_synthetic_training_data()` (`[APEX EVALUATION WARNING]` is emitted). Synthetic data is **never** used in any published evaluation benchmark.
4. **Live Hosted Demo vs. Local FastAPI**: When visiting the Vercel frontend without a live backend URL configured (`VITE_API_BASE_URL`) or while Render free-tier wakes up (~30–50s cold start), live `/api/core/predict` calls may time out briefly while static UI metadata remains responsive.
5. **Security Deployment Mode**: By default in `development`, RBAC admin routes (`APEX_AUTH_REQUIRED=false`) stay accessible for local exploration. Production deployments **must** set `ENVIRONMENT=production`, `APEX_AUTH_REQUIRED=true`, `APEX_STRICT_SECURITY=true`, strong `APEX_API_KEYS`, and a non-default `APEX_MODEL_SIGNING_KEY`. Model binary loading (`get_core_model`) enforces **fail-closed** HMAC-SHA256 verification and refuses tampered `.joblib` files.
