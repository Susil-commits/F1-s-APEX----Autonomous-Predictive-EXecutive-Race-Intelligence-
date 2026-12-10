import React, { useState } from 'react';
import {
  ShieldCheck,
  Cpu,
  AlertTriangle,
  Activity,
  GitBranch,
  Play,
  ArrowLeft,
  CheckCircle2,
  Database,
  Layers,
  Lock,
  Sparkles,
  RefreshCw,
} from 'lucide-react';

interface GuidePageProps {
  onEnterPredictor: () => void;
  onBackOverview: () => void;
}

type GuideTab = 'pipeline' | 'benchmarks' | 'limitations' | 'health';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '';

const REALITY_LAYERS = [
  {
    badge: 'REAL SUPERVISED ML',
    badgeClass: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30',
    title: 'CatBoost + CQR + Ranker',
    detail:
      'Trained on 1,838 real 2022–2025 Jolpica FIA race entries + Open-Meteo historical weather, evaluated once on 462 unseen 2026 entries (R² = 0.437, MAE = 3.577 pos).',
    icon: Cpu,
  },
  {
    badge: 'STOCHASTIC PHYSICS',
    badgeClass: 'bg-cyan-500/15 text-cyan-600 dark:text-cyan-400 border-cyan-500/30',
    title: 'Monte Carlo & Pirelli Cliff',
    detail:
      '10,000-rollout NumPy pit simulator & non-linear tyre wear formula. Uses parametric hazard/cliff physics rather than private team telemetry.',
    icon: Activity,
  },
  {
    badge: 'DETERMINISTIC HARNESS',
    badgeClass: 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30',
    title: 'L0–L3 Context & <200ms SLA',
    detail:
      'Strict rule-based fallback executes inside a preemptively bounded ThreadPoolExecutor and logs every decision to a SHA-256 hash chain.',
    icon: Layers,
  },
  {
    badge: 'OPTIONAL LLM FAILOVER',
    badgeClass: 'bg-purple-500/15 text-purple-600 dark:text-purple-400 border-purple-500/30',
    title: 'FIA RAG + Multi-Provider LLM',
    detail:
      'Retrieves local FIA regulation chunks via TF-IDF and fails over Groq → OpenAI → Gemini with canary leak traps. Degrades cleanly when keys are absent.',
    icon: Sparkles,
  },
];

const CAUSAL_FEATURES = [
  { name: 'grid_position_norm', desc: 'Starting slot (P1–P20) normalized to [0, 1]. Strongest single driver.' },
  { name: 'quali_delta_to_pole_s', desc: 'Qualifying gap to pole capped at 5.0s.' },
  { name: 'driver_rolling_finish_norm', desc: 'Past-5-race causal rolling finish average (prior rounds only).' },
  { name: 'driver_circuit_experience', desc: 'Historical F1 starts at this specific venue (capped at 10).' },
  { name: 'constructor_pts_share', desc: 'Prior-round team points share with sauber_audi & rb_faenza lineage continuity.' },
  { name: 'constructor_race_gain_norm', desc: 'Team 10-entry average positions gained from grid to flag.' },
  { name: 'driver_dnf_rate', desc: 'Rolling 10-race non-finish reliability rate prior to lights out.' },
  { name: 'circuit_downforce_index', desc: 'Track downforce profile (0.10 Monza → 1.00 Monaco).' },
  { name: 'circuit_power_sensitivity', desc: 'Full-throttle PU demand (0.20 Monaco → 1.00 Monza).' },
  { name: 'circuit_is_street_track', desc: 'Street circuit flag capturing close walls & elevated SC risk.' },
  { name: 'race_rain_prob', desc: 'Open-Meteo precipitation & cloud cover signal.' },
  { name: 'weather_transition_flag', desc: 'Mid-race dry ↔ wet crossover indicator.' },
];

const CIRCUIT_SEGMENTS = [
  { label: 'High-Speed Tracks (Monza, Las Vegas, Austria)', samples: 66, r2: 0.482, mae: 3.49, cov: 89.4, barColor: 'bg-emerald-500' },
  { label: 'Permanent Circuits (Silverstone, Spa, Suzuka)', samples: 286, r2: 0.465, mae: 3.43, cov: 91.6, barColor: 'bg-cyan-500' },
  { label: 'Street Circuits (Monaco, Baku, Singapore)', samples: 110, r2: 0.336, mae: 4.02, cov: 86.4, barColor: 'bg-amber-500' },
];

export const GuidePage: React.FC<GuidePageProps> = ({ onEnterPredictor, onBackOverview }) => {
  const [activeTab, setActiveTab] = useState<GuideTab>('pipeline');
  const [healthLoading, setHealthLoading] = useState(false);
  const [healthResult, setHealthResult] = useState<{
    status: number;
    requestId?: string | null;
    responseTimeMs?: string | null;
    payload?: Record<string, any>;
    error?: string;
  } | null>(null);

  const runDeepHealthCheck = async () => {
    setHealthLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/health?deep=true`);
      const payload = await res.json();
      setHealthResult({
        status: res.status,
        requestId: res.headers.get('X-Request-ID'),
        responseTimeMs: res.headers.get('X-Response-Time-Ms'),
        payload,
      });
    } catch {
      setHealthResult({
        status: 0,
        error:
          'Backend API is offline or sleeping (Render cold start / local server not started). All documentation numbers above come from saved training artifacts.',
      });
    } finally {
      setHealthLoading(false);
    }
  };

  return (
    <div className="w-full max-w-6xl mx-auto py-6 px-2 sm:px-4 space-y-8">
      {/* Header Banner */}
      <div className="matte-panel-elevated p-6 sm:p-8 flex flex-col gap-5 relative overflow-hidden">
        <div className="racing-accent-bar absolute top-0 left-0 right-0" />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-red-600/10 border border-red-600/20 text-xs font-bold text-[#E10600] uppercase tracking-wider">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Inside APEX · Radical Engineering Honesty</span>
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onBackOverview}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-300/70 dark:border-white/15 text-slate-700 dark:text-slate-300 hover:bg-slate-200/50 dark:hover:bg-white/5 flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Overview</span>
            </button>
            <button
              type="button"
              onClick={onEnterPredictor}
              className="btn-f1-primary px-4 py-1.5 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Launch Predictor</span>
            </button>
          </div>
        </div>

        <div className="space-y-2 max-w-3xl">
          <h1 className="text-3xl sm:text-5xl font-extrabold uppercase tracking-tight text-slate-900 dark:text-white font-['Outfit']">
            WHAT APEX <span className="text-[#E10600]">ACTUALLY IS</span>
          </h1>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
            This guide shows the real mechanics behind every prediction in APEX: what uses trained machine learning,
            where physics simulations and deterministic guardrails take over, what our 2026 holdout metrics genuinely
            score, and where pre-race forecasting reaches its natural ceiling.
          </p>
        </div>

        {/* 4 Reality Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 pt-2">
          {REALITY_LAYERS.map((layer) => {
            const Icon = layer.icon;
            return (
              <div
                key={layer.title}
                className="p-4 rounded-xl bg-slate-100/80 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10 flex flex-col gap-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold border ${layer.badgeClass}`}>
                    {layer.badge}
                  </span>
                  <Icon className="w-4 h-4 text-[#E10600] shrink-0" />
                </div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">{layer.title}</h2>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{layer.detail}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-2 p-1.5 rounded-xl bg-slate-200/70 dark:bg-black/40 border border-slate-300/60 dark:border-white/10 w-fit">
        {(
          [
            { id: 'pipeline', label: 'Pipeline & 12 Features' },
            { id: 'benchmarks', label: 'Honest 2026 Benchmarks' },
            { id: 'limitations', label: 'Known Limitations' },
            { id: 'health', label: 'Live Readiness Probe' },
          ] as { id: GuideTab; label: string }[]
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
              activeTab === tab.id
                ? 'bg-[#E10600] text-white shadow-md shadow-red-600/20'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: PIPELINE & 12 CAUSAL FEATURES */}
      {activeTab === 'pipeline' && (
        <div className="space-y-6">
          <div className="matte-panel p-6 space-y-4">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900 dark:text-white flex items-center gap-2">
              <GitBranch className="w-4 h-4 text-[#E10600]" />
              <span>End-to-End Request Execution Trace</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-5 gap-3 text-xs">
              {[
                { step: '1. Gateway', text: '5MB guard, SlowAPI rate limits, CSP/HSTS, X-Request-ID correlation header.' },
                { step: '2. Zero-Leakage Prep', text: 'normalize_circuit_id + 12 strictly pre-lights-out features built.' },
                { step: '3. Fail-Closed ML', text: 'Verifies HMAC-SHA256 & byte size on .joblib before CatBoost + CQR inference.' },
                { step: '4. Context & SLA', text: 'L0–L3 bundle compressed within token budget; <200ms preemptive thread timeout.' },
                { step: '5. Grounded Output', text: 'Split-conformal window, sensitivity levers, optional Groq→OpenAI→Gemini RAG.' },
              ].map((item) => (
                <div
                  key={item.step}
                  className="p-3.5 rounded-xl bg-slate-100/70 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10 space-y-1.5"
                >
                  <div className="font-mono font-bold text-[#E10600]">{item.step}</div>
                  <p className="text-slate-600 dark:text-slate-400 leading-relaxed">{item.text}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="matte-panel p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900 dark:text-white flex items-center gap-2">
                <Database className="w-4 h-4 text-[#E10600]" />
                <span>The 12 Strictly Causal Pre-Race Features</span>
              </h3>
              <span className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400">
                Zero current-race points leakage
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {CAUSAL_FEATURES.map((feat) => (
                <div
                  key={feat.name}
                  className="p-3 rounded-lg bg-slate-100/60 dark:bg-white/[0.02] border border-slate-200 dark:border-white/10"
                >
                  <div className="font-mono text-xs font-bold text-slate-900 dark:text-white">{feat.name}</div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">{feat.desc}</p>
                </div>
              ))}
            </div>
            <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-800 dark:text-amber-300 flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <strong>Why Sector 1/2/3 Deltas Were Dropped:</strong> Sector split times are absent from historical
                pre-race archives (`real_prerace_dataset.csv`). Generating synthetic heuristics from `quali_delta_s`
                changed MAE by only `+0.008`, so we removed them cleanly to protect data integrity.
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: HONEST BENCHMARKS */}
      {activeTab === 'benchmarks' && (
        <div className="space-y-6">
          <div className="matte-panel p-6 space-y-4">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900 dark:text-white">
              Temporal Split Validation & Real 2026 Holdout (`N = 462`)
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Architecture selection ran strictly on 2025 (trained on 2022–2024). The winner was refitted on 2022–2025
              and evaluated once on unseen 2026 Grands Prix.
            </p>
            <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-white/10">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-gray-400 font-mono uppercase text-[10px]">
                  <tr>
                    <th className="px-3 py-2.5">Model / Method</th>
                    <th className="px-3 py-2.5">2025 Selection</th>
                    <th className="px-3 py-2.5">2026 Holdout R²</th>
                    <th className="px-3 py-2.5">2026 Holdout MAE</th>
                    <th className="px-3 py-2.5">Role</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-white/5 font-mono">
                  <tr>
                    <td className="px-3 py-2.5 font-sans font-semibold">Naive Mean (P10.5)</td>
                    <td className="px-3 py-2.5">—</td>
                    <td className="px-3 py-2.5">—</td>
                    <td className="px-3 py-2.5">4.991 pos</td>
                    <td className="px-3 py-2.5 text-slate-500">Baseline</td>
                  </tr>
                  <tr>
                    <td className="px-3 py-2.5 font-sans font-semibold">GradientBoostingRegressor</td>
                    <td className="px-3 py-2.5">R² 0.416 · MAE 3.404</td>
                    <td className="px-3 py-2.5">—</td>
                    <td className="px-3 py-2.5">—</td>
                    <td className="px-3 py-2.5 text-slate-500">Candidate</td>
                  </tr>
                  <tr>
                    <td className="px-3 py-2.5 font-sans font-semibold">XGBRegressor</td>
                    <td className="px-3 py-2.5">R² 0.413 · MAE 3.402</td>
                    <td className="px-3 py-2.5">—</td>
                    <td className="px-3 py-2.5">—</td>
                    <td className="px-3 py-2.5 text-slate-500">Candidate</td>
                  </tr>
                  <tr>
                    <td className="px-3 py-2.5 font-sans font-semibold">CatBoostRanker (PairLogitPairwise)</td>
                    <td className="px-3 py-2.5">Spearman ρ = 0.652</td>
                    <td className="px-3 py-2.5">Hybrid Grid Blend</td>
                    <td className="px-3 py-2.5">—</td>
                    <td className="px-3 py-2.5 text-cyan-500">20-Car Ordering</td>
                  </tr>
                  <tr className="bg-emerald-500/10">
                    <td className="px-3 py-2.5 font-sans font-bold text-slate-900 dark:text-white">
                      CatBoostRegressor (Shipped)
                    </td>
                    <td className="px-3 py-2.5 font-bold">R² 0.445 · MAE 3.245</td>
                    <td className="px-3 py-2.5 font-bold text-emerald-600 dark:text-emerald-400">0.437</td>
                    <td className="px-3 py-2.5 font-bold text-emerald-600 dark:text-emerald-400">3.577 pos (-28.3%)</td>
                    <td className="px-3 py-2.5 font-bold text-emerald-600 dark:text-emerald-400">WINNER</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="matte-panel p-6 space-y-4">
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900 dark:text-white">
                Circuit-Segmented Reality (Street Circuit Gap)
              </h3>
              <div className="space-y-3">
                {CIRCUIT_SEGMENTS.map((seg) => (
                  <div key={seg.label} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-semibold text-slate-700 dark:text-slate-200">{seg.label}</span>
                      <span className="font-mono text-slate-600 dark:text-slate-400">
                        R² {seg.r2.toFixed(3)} · MAE {seg.mae.toFixed(2)} · Cov {seg.cov}%
                      </span>
                    </div>
                    <div className="w-full h-2.5 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${seg.barColor}`}
                        style={{ width: `${Math.round(seg.r2 * 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="matte-panel p-6 space-y-3">
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900 dark:text-white">
                Uncertainty Coverage: Raw vs. CQR vs. Split Conformal
              </h3>
              <div className="space-y-2.5 text-xs">
                <div className="p-3 rounded-lg bg-slate-100 dark:bg-white/[0.03] flex justify-between items-center">
                  <span>Raw Quantile Regression (P10/P90)</span>
                  <span className="font-mono text-amber-600 dark:text-amber-400 font-bold">
                    61.3% coverage · 9.35 width
                  </span>
                </div>
                <div className="p-3 rounded-lg bg-cyan-500/10 border border-cyan-500/20 flex justify-between items-center">
                  <span>CQR Calibrated Quantiles (margin +1.98)</span>
                  <span className="font-mono text-cyan-600 dark:text-cyan-300 font-bold">
                    83.8% val coverage · 12.82 width
                  </span>
                </div>
                <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex justify-between items-center">
                  <span>Symmetric Split Conformal (q̂ = ±7.16)</span>
                  <span className="font-mono text-emerald-600 dark:text-emerald-400 font-bold">
                    90.0% 2026 coverage · 14.31 width
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: KNOWN LIMITATIONS */}
      {activeTab === 'limitations' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[
            {
              title: '1. Lap-1 Collisions & Mechanical DNFs',
              body: 'With strictly pre-race inputs, ~56% of race outcome variance comes from unpredictable in-race chaos (retirements, Safety Cars, pit errors). Confidence intervals intentionally stay wide (±7.16 pos) to preserve 90% coverage.',
            },
            {
              title: '2. Street Circuit Variance (R² = 0.336)',
              body: 'Venues like Monaco, Baku, and Singapore carry elevated Safety Car probabilities (>70%) and narrow overtaking margins, elevating holdout error to MAE 4.02 vs 3.43 on permanent circuits.',
            },
            {
              title: '3. Regulation Resets & Mid-Season Transfers',
              body: 'Constructor lineage normalization merges Alfa/Sauber/Audi and AlphaTauri/RB priors, and /api/core/drivers/sync fetches current standings, yet early-season regulation shocks still shift baseline team pace.',
            },
            {
              title: '4. Live Upstream Fallbacks & Security Modes',
              body: 'Open-Meteo and Jolpica adapters use exponential retry and static seasonal fallbacks when offline or rate-limited. Production deployments must set APEX_AUTH_REQUIRED=true, APEX_STRICT_SECURITY=true, and custom secrets.',
            },
          ].map((card) => (
            <div key={card.title} className="matte-panel p-5 space-y-2">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                <Lock className="w-4 h-4 text-[#E10600]" />
                <span>{card.title}</span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{card.body}</p>
            </div>
          ))}
        </div>
      )}

      {/* TAB 4: LIVE READINESS PROBE */}
      {activeTab === 'health' && (
        <div className="matte-panel p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900 dark:text-white">
                Live Backend Deep Readiness Probe (`/api/health?deep=true`)
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                Verifies live HMAC-SHA256 model integrity, SHA-256 audit hash-chain continuity, and request correlation.
              </p>
            </div>
            <button
              type="button"
              onClick={runDeepHealthCheck}
              disabled={healthLoading}
              className="btn-f1-primary px-4 py-2 text-xs font-bold flex items-center gap-2 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${healthLoading ? 'animate-spin' : ''}`} />
              <span>{healthLoading ? 'Checking...' : 'Run Deep Health Check'}</span>
            </button>
          </div>

          {healthResult && (
            <div className="p-4 rounded-xl bg-slate-100 dark:bg-black/40 border border-slate-200 dark:border-white/10 font-mono text-xs space-y-2">
              {healthResult.error ? (
                <div className="text-amber-600 dark:text-amber-400">{healthResult.error}</div>
              ) : (
                <>
                  <div className="flex flex-wrap items-center gap-4">
                    <span className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-bold">
                      <CheckCircle2 className="w-4 h-4" />
                      HTTP {healthResult.status} · {healthResult.payload?.status}
                    </span>
                    {healthResult.requestId && <span>X-Request-ID: {healthResult.requestId}</span>}
                    {healthResult.responseTimeMs && <span>Latency: {healthResult.responseTimeMs}ms</span>}
                  </div>
                  <pre className="overflow-x-auto text-[11px] text-slate-700 dark:text-slate-300 pt-2">
                    {JSON.stringify(healthResult.payload, null, 2)}
                  </pre>
                </>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default GuidePage;
