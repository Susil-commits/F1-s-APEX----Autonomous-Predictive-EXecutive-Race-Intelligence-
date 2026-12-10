# Inside APEX — End-to-End Plain-English System Guide

A practical walkthrough for engineers, reviewers, and first-time visitors who want to see **how APEX actually works end to end**.

---

## 1. What Happens When You Click "Calculate Race Finish Prediction"

```
User selects Circuit + Driver + Grid/Weather in React UI
   │
   ▼
POST /api/core/predict/narrate  (or /api/core/predict)
   ├── 1. Gateway Middleware (core/security/gateway.py)
   │      • Rejects payloads >5 MB (HTTP 413)
   │      • Assigns / preserves X-Request-ID & measures X-Response-Time-Ms
   │      • Injects CSP, HSTS, X-Frame-Options: DENY, nosniff headers
   ├── 2. SlowAPI Rate Limit + PromptShield
   │      • Enforces per-IP limits (30/min predictions, 20/min 10k rollouts, 60/min MCP)
   │      • Blocks prompt-injection patterns (HTTP 400 + SHA-256 audit log entry)
   ├── 3. Feature Builder (core/features/feature_builder.py)
   │      • Normalizes circuit IDs (normalize_circuit_id strips _2024/_2025/_2026 & aliases)
   │      • Builds 12 zero-leakage float32 priors from RosterService + CIRCUIT_PROFILES
   ├── 4. Fail-Closed Signed Model Inference (core/api/predict.py)
   │      • Verifies HMAC-SHA256 signature & file size on apex_core_v1_model.joblib
   │      • Refuses unverified/tampered artifacts (RuntimeError + AuditLogger alert)
   │      • Computes CatBoostRegressor prediction + ±q_hat conformal window
   │      • Computes CQR-calibrated P10–P90 quantile bounds (np.floor(q10 - 1.98), np.ceil(q90 + 1.98))
   │      • Runs grid & quali_delta sensitivity counterfactuals
   └── 5. FIA RAG + Multi-Provider LLM Failover (core/api/narration.py)
          • Retrieves top TF-IDF regulation clauses from core/data/regulations/*.md
          • Redacts PII/IPs & injects cryptographic CanaryTrap token
          • Calls Groq → OpenAI → Gemini with per-provider AICircuitBreaker failover
          • Gracefully returns narrative=None if offline or no API keys configured
```

---

## 2. The 12 Zero-Leakage Features

Every Tier-1 feature is constructed strictly from facts available **before lights out**:

1. `grid_position_norm` — `(grid - 1) / 19.0`
2. `quali_delta_to_pole_s` — `min(quali_delta_s, 5.0) / 5.0`
3. `driver_rolling_finish_norm` — Rolling 5-race average finish prior to round (`(avg - 1) / 19.0`)
4. `driver_circuit_experience` — Prior F1 starts at this specific venue (`min(starts, 10) / 10.0`)
5. `constructor_pts_share` — Team championship share strictly **prior** to current round (with `sauber_audi` & `rb_faenza` constructor lineage normalization)
6. `circuit_downforce_index` — Venue cornering downforce demand (`0.10` Monza → `1.00` Monaco)
7. `circuit_power_sensitivity` — Full-throttle PU sensitivity (`0.20` Monaco → `1.00` Monza)
8. `circuit_is_street_track` — Binary flag (`1.0` street circuit, `0.0` permanent)
9. `race_rain_prob` — Historical Open-Meteo archive (training) or live `/api/core/weather/{circuit_id}` forecast (serving)
10. `weather_transition_flag` — Crossover flag (`1.0` dry ↔ wet swing risk)
11. `driver_dnf_rate` — Prior 10-race DNF attrition rate
12. `constructor_race_gain_norm` — Constructor rolling 10-entry grid-to-flag pace delta

---

## 3. Repository & Subsystem Map

| Folder | Role | Key Files |
|---|---|---|
| `core/api/` | FastAPI endpoints, rate limiting, metrics, narration | [`main.py`](../core/api/main.py), [`predict.py`](../core/api/predict.py), [`narration.py`](../core/api/narration.py) |
| `core/features/` | 12-feature builder & Pirelli tyre degradation physics | [`feature_builder.py`](../core/features/feature_builder.py), [`tyre_model.py`](../core/features/tyre_model.py) |
| `core/ingestion/` | Jolpica F1 historical + Open-Meteo archive & live forecast client | [`jolpica_adapter.py`](../core/ingestion/jolpica_adapter.py) |
| `core/training/` | Temporal benchmark (`2022–2024 → 2025 → 2026`), CQR & signing | [`train.py`](../core/training/train.py), [`evaluate.py`](../core/training/evaluate.py), [`save_model.py`](../core/training/save_model.py) |
| `core/simulation/` | Vectorized 10,000-rollout Monte Carlo pit & SC engine | [`monte_carlo.py`](../core/simulation/monte_carlo.py) |
| `core/security/` | Fail-closed HMAC integrity, RBAC, O(delta) audit chain, guardrails | [`model_integrity.py`](../core/security/model_integrity.py), [`audit.py`](../core/security/audit.py), [`auth.py`](../core/security/auth.py), [`gateway.py`](../core/security/gateway.py) |
| `core/mcp/` | JSON-RPC 2.0 Model Context Protocol server (5 tools, 4 resources, 2 prompts) | [`server.py`](../core/mcp/server.py) |
| `context/` | Hierarchical L0–L3 context assembly, compression & quality evaluator | [`assembler.py`](../context/assembler.py), [`metrics.py`](../context/quality/metrics.py) |
| `agents/` | Preemptive `<200ms` thread-timeout sandbox, replay & metamorphic tests | [`harness.py`](../agents/harness.py), [`race_replay.py`](../agents/evaluation/race_replay.py) |
| `frontend/` | React + TypeScript + Tailwind + lazy-loaded Three.js & Pit Wall UI | [`App.tsx`](../frontend/src/App.tsx), [`GuidePage.tsx`](../frontend/src/components/GuidePage.tsx), [`CoreMode.tsx`](../frontend/src/modes/core/CoreMode.tsx), [`PitWallWarRoom.tsx`](../frontend/src/modes/core/components/PitWallWarRoom.tsx) |

---

## 4. Verify Everything Yourself in 60 Seconds

```bash
# 1. Check backend syntax, lint, and full 97-test suite
python -m compileall -q core agents context tests
uvx ruff check --select F,E9,W6 core agents context tests
pytest tests/ -v

# 2. Check frontend types, Vitest components, and bundle split
cd frontend && npm test && npm run build

# 3. Inspect deep backend cryptographic & readiness health
curl "http://localhost:8000/api/health?deep=true"
```

When running the UI, click **System Guide** in the top navigation bar to inspect the interactive feature explorer, honest benchmark charts, limitation disclosures, and live readiness probe directly inside the application.
