import { formatProbability } from '../../lib/probability';
import ResultEvidence from './ResultEvidence';
import { useEffect, useState, useRef, useMemo } from 'react';
import {
  Apple, Search, AlertTriangle,
  Activity, Atom, FlaskConical, ScanSearch, SortAsc, SortDesc, Sparkles
} from 'lucide-react';
import CyberCard from '../reactbits/CyberCard';
import DoseTierSimulator from './DoseTierSimulator';
import ResultActions from './ResultActions';
import { API } from '../../lib/api';

// Deterministic note, shaped per class, used when the AI endpoint is
// unavailable so the section never renders empty.
const NARRATIVE_FALLBACK = {
  0: 'The model gave this whole food a negative label. This result alone cannot tell whether someone will have side effects.',
  1: 'The model gave this whole food a positive label. A benefit would need to be confirmed in people.',
  2: 'The model found no clear interaction. It could still miss an effect.',
};

const CLASS_STYLE = {
  0: {
    color: '#E5566B', glow: 'rose', glyph: '▲',
    badge: 'border-danger/40 text-danger bg-danger/10',
    dot: 'bg-danger', name: 'Negative',
    desc: 'At least one compound received a Negative label and had a shared enzyme flag.',
    barColor: 'bg-danger',
  },
  1: {
    color: '#10B981', glow: 'emerald', glyph: '◆',
    badge: 'border-safe/40 text-safe bg-safe/10',
    dot: 'bg-safe', name: 'Positive',
    desc: 'At least one compound received a Positive label, with no counted Negative labels.',
    barColor: 'bg-safe',
  },
  2: {
    color: '#9AA3B2', glow: 'neutral', glyph: '●',
    badge: 'border-white/15 text-stone-light bg-white/5',
    dot: 'bg-[#9AA3B2]', name: 'Non-significant',
    desc: 'The aggregation rule found no counted Negative or Positive labels.',
    barColor: 'bg-[#9AA3B2]',
  },
};

/* ── tiny helpers ── */
function classifyRisk(cls, conf) {
  if (cls === 0 && conf > 0.7) return 'critical';
  if (cls === 0) return 'high';
  if (cls === 1) return 'moderate';
  return 'low';
}

function getVoteAccounting(data) {
  const classes = ['0', '1', '2'];
  const votes = data?.votes;
  if (!votes?.counted || !votes?.set_aside || !Array.isArray(data.all_compounds)) return null;

  const counted = [];
  const setAside = [];
  for (const cls of classes) {
    const countedValue = votes.counted[cls];
    const setAsideValue = votes.set_aside[cls];
    if (
      !Number.isInteger(countedValue) || countedValue < 0 ||
      !Number.isInteger(setAsideValue) || setAsideValue < 0
    ) return null;
    counted.push(countedValue);
    setAside.push(setAsideValue);
  }

  const observedCounted = [0, 0, 0];
  const observedSetAside = [0, 0, 0];
  for (const compound of data.all_compounds) {
    if (typeof compound.counted !== 'boolean' || !classes.includes(String(compound.class))) return null;
    const target = compound.counted ? observedCounted : observedSetAside;
    target[compound.class] += 1;
  }
  if (
    counted.some((value, i) => value !== observedCounted[i]) ||
    setAside.some((value, i) => value !== observedSetAside[i])
  ) return null;

  return { counted, setAside };
}

/* ── Bubble Constellation Map ── */
function ConstellationMap({ compounds }) {
  const svgRef = useRef(null);
  const [hovered, setHovered] = useState(null);

  const nodes = useMemo(() => {
    if (!compounds?.length) return [];
    const cx = 360, cy = 150, radius = 110;
    return compounds.map((c, i) => {
      const angle = (2 * Math.PI * i) / compounds.length - Math.PI / 2;
      const r = radius * (0.5 + 0.5 * (1 - c.confidence));
      const style = CLASS_STYLE[c.class] ?? CLASS_STYLE[2];
      return {
        ...c,
        x: cx + r * Math.cos(angle),
        y: cy + r * Math.sin(angle),
        size: 8 + c.confidence * 20,
        color: style.color,
        style
      };
    });
  }, [compounds]);

  if (!nodes.length) return null;

  return (
    <div className="relative w-full overflow-hidden rounded-lg border border-bg-border bg-bg-subtle" style={{ height: 300 }}>
      <span className="absolute left-3 top-2.5 font-mono text-[10px] uppercase tracking-wide text-stone">
        Risk field topology
      </span>
      <svg ref={svgRef} viewBox="0 0 720 300" className="w-full h-full">
        {/* Subtle grid */}
        {[1, 2, 3].map(r => (
          <circle key={r} cx={360} cy={150} r={r * 40}
            stroke="rgba(255,255,255,0.04)" strokeWidth="1" fill="none" />
        ))}
        {/* Center nucleus */}
        <circle cx={360} cy={150} r={6} fill="#19A7A0" opacity={0.75} />
        <circle cx={360} cy={150} r={12} stroke="#19A7A0" strokeWidth="1" fill="none" opacity={0.3} />
        {/* Bond lines */}
        {nodes.map((n, i) => (
          <line key={i} x1={360} y1={150} x2={n.x} y2={n.y}
            stroke={n.color} strokeWidth={hovered?.compound === n.compound ? 2 : 0.6}
            opacity={hovered?.compound === n.compound ? 0.7 : 0.18}
            strokeDasharray="3 4"
          />
        ))}
        {/* Compound bubbles */}
        {nodes.map((n, i) => (
          <g key={i}
            onMouseEnter={() => setHovered(n)}
            onMouseLeave={() => setHovered(null)}
            style={{ cursor: 'pointer' }}
          >
            <circle cx={n.x} cy={n.y} r={n.size + 4} fill={n.color} opacity={0.08} />
            <circle cx={n.x} cy={n.y} r={n.size} fill={n.color} opacity={0.18}
              stroke={n.color} strokeWidth={hovered?.compound === n.compound ? 2.5 : 1}
            />
            <text x={n.x} y={n.y + 3} textAnchor="middle"
              fill="#E7EDF5" fontSize={10} fontFamily="'Geist Mono', monospace"
              opacity={0.9}
            >
              {(n.compound || '').length > 10 ? n.compound.slice(0, 9) + '…' : n.compound}
            </text>
          </g>
        ))}
      </svg>
      {/* Tooltip */}
      {hovered && (
        <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-3 whitespace-nowrap rounded-lg border border-bg-border bg-bg-elevated px-4 py-2.5 font-mono text-xs text-ink shadow-xl">
          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: hovered.color }} />
          <span className="font-semibold">{hovered.compound}</span>
          <span className="text-stone-light">·</span>
          <span style={{ color: hovered.color }}>{hovered.style.name}</span>
          <span className="text-stone-light">·</span>
          <span className="text-accent-light">{formatProbability(hovered.confidence)} model score</span>
        </div>
      )}
    </div>
  );
}

/* ── Stacked vote bar: counted votes plus a separate set-aside segment ── */
function VoteBar({ counts, setAside, total }) {
  if (!counts || !setAside) {
    return (
      <div className="font-mono text-xs text-stone">
        Class distribution · vote accounting unavailable from this API response.
      </div>
    );
  }
  const asideTotal = setAside[0] + setAside[1] + setAside[2];
  return (
    <div className="space-y-2">
      <div className="font-mono text-xs uppercase tracking-wide text-stone">
        Class distribution · constituent vote
      </div>
      <div className="relative flex h-4 overflow-hidden rounded-full border border-white/5 bg-bg-subtle">
        {[0, 1, 2].map(c => counts[c] > 0 && (
          <div key={c}
            className={`h-full transition-all duration-1000 ease-out ${CLASS_STYLE[c].barColor}`}
            style={{ width: `${(counts[c] / total) * 100}%` }}
            title={`${CLASS_STYLE[c].name}: ${counts[c]} counted`}
          />
        ))}
        {asideTotal > 0 && (
          <div
            className="h-full"
            style={{
              width: `${(asideTotal / total) * 100}%`,
              backgroundImage: 'repeating-linear-gradient(45deg, rgba(229,86,107,0.32) 0 4px, rgba(148,163,184,0.16) 4px 8px)',
            }}
            title={`${asideTotal} flag(s) set aside — not counted toward the verdict`}
          />
        )}
      </div>
      <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs font-mono text-stone-light">
        {[0, 1, 2].map(c => (
          <span key={c} className="inline-flex items-center gap-1.5">
            <span className={`w-2 h-2 rounded-full ${CLASS_STYLE[c].dot}`} />
            <span aria-hidden="true" style={{ color: CLASS_STYLE[c].color }}>{CLASS_STYLE[c].glyph}</span>
            <span>{CLASS_STYLE[c].name}:</span>
            <span className="font-semibold text-ink">{counts[c]}</span>
          </span>
        ))}
        {asideTotal > 0 && (
          <span className="inline-flex items-center gap-1.5"
            title="Negative predictions without a shared CYP enzyme are not counted toward the overall class.">
            <span
              className="w-2 h-2 rounded-full border border-white/20"
              style={{ backgroundImage: 'repeating-linear-gradient(45deg, rgba(229,86,107,0.55) 0 2px, rgba(148,163,184,0.35) 2px 4px)' }}
            />
            <span aria-hidden="true" className="text-stone">◌</span>
            <span>{'Set aside by guardrail (not counted)'}:</span>
            <span className="font-semibold text-stone-light">{asideTotal}</span>
            <span className="text-[10px] text-stone">ⓘ</span>
          </span>
        )}
      </div>
    </div>
  );
}

/* ── Highest-risk constituent spotlight (labels set-aside flags) ── */
function WorstOffender({ compounds, drug }) {
  const worst = useMemo(() => {
    if (!compounds?.length) return null;
    const neg = compounds.filter(c => c.class === 0).sort((a, b) => b.confidence - a.confidence);
    return neg[0] || null;
  }, [compounds]);

  if (!worst) return null;

  // A set-aside flag must never read as the driver of the verdict.
  const setAside = worst.counted === false;
  const accountingUnavailable = typeof worst.counted !== 'boolean';

  return (
    <div className={`relative rounded-lg border p-5 ${setAside || accountingUnavailable
      ? 'border-dashed border-white/15 bg-white/[0.02]'
      : 'border-danger/40 bg-danger/5'}`}>
      <div className="flex items-start gap-3">
        <div className={`flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg border ${
          setAside || accountingUnavailable ? 'border-white/15 bg-white/5' : 'border-danger/40 bg-danger/10'}`}>
          <AlertTriangle size={18} className={setAside || accountingUnavailable ? 'text-stone' : 'text-danger'} />
        </div>
        <div className="min-w-0 flex-1">
          <div className={`mb-1 font-mono text-xs uppercase tracking-wide ${
            setAside || accountingUnavailable ? 'text-stone' : 'text-danger'}`}>
            {accountingUnavailable
              ? 'Vote accounting unavailable'
              : setAside
              ? 'Set aside by guardrail — not counted'
              : 'Highest-scoring Negative constituent'}
          </div>
          <div className="truncate text-base font-semibold text-ink">{worst.compound}</div>
          <div className="mt-1.5 flex flex-wrap items-center gap-2 font-mono text-xs">
            <span className={`rounded border px-2 py-0.5 ${
              setAside || accountingUnavailable ? 'border-white/15 bg-white/5 text-stone-light' : 'border-danger/40 bg-danger/10 text-danger'}`}>
              {formatProbability(worst.confidence)} model score
            </span>
            {worst.shared_enzymes?.length > 0 && (
              <span className={`rounded border px-2 py-0.5 ${
                setAside || accountingUnavailable ? 'border-bg-border bg-bg-subtle text-stone-light' : 'border-danger/30 bg-bg-subtle text-danger'}`}>
                Shared flags: CYP{worst.shared_enzymes.join(', CYP')}
              </span>
            )}
          </div>
          <p className={`mt-2 text-xs leading-relaxed ${setAside || accountingUnavailable ? 'text-stone-light' : 'text-ink-muted'}`}>
            {accountingUnavailable
              ? 'This API response does not include per-compound vote accounting.'
              : setAside
              ? `Predicted Negative without a shared CYP enzyme, so it is not counted toward the overall class for ${drug}.`
              : `Among evaluated compounds labeled Negative for ${drug}, this one had the highest model score.`}
          </p>
        </div>
      </div>
    </div>
  );
}

/* ── CYP enzyme hotspot grid ── */
function CypHotspot({ blockedExits }) {
  if (!Object.keys(blockedExits).length) return null;
  const maxHits = Math.max(...Object.values(blockedExits), 1);
  const enzymes = ['1A2', '2C9', '2C19', '2D6', '3A4'];

  return (
    <div className="space-y-2">
      <div className="font-mono text-xs uppercase tracking-wide text-stone">
        Shared enzyme flags by compound
      </div>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
        {enzymes.map(e => {
          const hits = blockedExits[e] || 0;
          const intensity = hits / maxHits;
          return (
            <div key={e}
              className="relative overflow-hidden rounded-lg border p-3 text-center"
              style={{
                backgroundColor: `rgba(229, 86, 107, ${0.03 + intensity * 0.18})`,
                borderColor: `rgba(229, 86, 107, ${0.15 + intensity * 0.55})`,
              }}
            >
              <div className="mb-0.5 font-mono text-xs font-semibold text-ink">CYP{e}</div>
              <div
                className="font-mono text-lg font-semibold"
                style={{ color: hits > 0 ? '#E5566B' : '#64748B' }}
              >
                {hits}
              </div>
              <div className="font-mono text-[10px] uppercase tracking-wide text-stone-light">
                {hits > 0 ? `compound${hits > 1 ? 's' : ''}` : 'clear'}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ── Main component ── */
export default function WholeFoodPanel({ drug, food }) {
  const [requestState, setRequestState] = useState({ key: null, data: null, error: '' });
  const [topN, setTopN] = useState(10);
  const requestKey = JSON.stringify([drug, food, topN]);
  const data = requestState.key === requestKey ? requestState.data : null;
  const busy = Boolean(drug?.trim() && food?.trim()) && requestState.key !== requestKey;
  const error = requestState.key === requestKey ? requestState.error : '';
  const [query, setQuery] = useState('');
  const [filterClass, setFilterClass] = useState(null); // null = all
  const [sortDir, setSortDir] = useState('desc'); // confidence sort
  const [aiState, setAiState] = useState({ key: null, status: 'idle' }); // class-specific narrative
  const ai = aiState.key === requestKey ? aiState : { status: 'idle' };
  const [activeView, setActiveView] = useState('overview'); // 'overview' | 'constellation' | 'compounds'

  // Ask the AI layer for a class-shaped narrative (uses / effects / meaning).
  // Kept out of the effect body so it runs after the aggregate resolves.
  function fetchNarrative(d, signal, key) {
    const accounting = getVoteAccounting(d);
    if (!accounting) {
      setAiState({ key, status: 'unavailable' });
      return;
    }
    const shared = [...new Set(
      (d.driving_compounds ?? []).flatMap(x => x.shared_enzymes ?? [])
    )];
    setAiState({ key, status: 'loading' });
    fetch(`${API}/ai/explain`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        predicted_class: d.overall_class,
        counts: { '0': accounting.counted[0], '1': accounting.counted[1], '2': accounting.counted[2] },
        set_aside_counts: { '0': accounting.setAside[0], '1': accounting.setAside[1], '2': accounting.setAside[2] },
        drug: d.drug,
        food: d.food,
        mode: 'whole',
        shared_enzymes: shared,
        compounds_evaluated: d.compounds_evaluated,
        driving_compounds: (d.driving_compounds ?? []).map(x => x.compound).slice(0, 5),
      }),
      signal,
    })
      .then(r => (r.ok ? r.json() : Promise.reject(new Error(`AI ${r.status}`))))
      .then(x => { if (!signal.aborted) setAiState({ key, status: 'ready', summary: x.summary }); })
      .catch(() => { if (!signal.aborted) setAiState({ key, status: 'unavailable' }); });
  }

  useEffect(() => {
    if (!drug?.trim() || !food?.trim()) return;
    const controller = new AbortController();

    fetch(`${API}/predict_whole_food`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ drug_name: drug.trim(), food_name: food.trim(), top_compounds: topN }),
      signal: controller.signal,
    })
      .then(async (res) => {
        if (!res.ok) {
          const body = await res.json().catch(() => ({}));
          throw new Error(body.detail || `Whole-food lookup failed (${res.status})`);
        }
        return res.json();
      })
      .then((d) => {
        if (controller.signal.aborted) return;
        setRequestState({ key: requestKey, data: d, error: '' });
        fetchNarrative(d, controller.signal, requestKey);
      })
      .catch((err) => {
        if (!controller.signal.aborted && err.name !== 'AbortError') {
          setRequestState({ key: requestKey, data: null, error: err.message });
        }
      });

    return () => controller.abort();
  }, [drug, food, topN, requestKey]);

  /* derived */
  const meta   = data ? (CLASS_STYLE[data.overall_class] ?? CLASS_STYLE[2]) : null;
  const glow   = !data ? 'cyan' : meta?.glow ?? 'cyan';
  const total  = Math.max(1, data?.all_compounds?.length ?? 1);
  const voteAccounting = getVoteAccounting(data);
  const counted = voteAccounting?.counted ?? null;
  const setAside = voteAccounting?.setAside ?? null;
  const setAsideTotal = setAside ? setAside[0] + setAside[1] + setAside[2] : null;
  const counts = counted;
  const blockedExits = {};
  if (data) {
    for (const a of data.all_compounds) {
      for (const e of (a.shared_enzymes ?? [])) blockedExits[e] = (blockedExits[e] || 0) + 1;
    }
  }

  /* filtered + sorted compound table */
  const filteredCompounds = useMemo(() => {
    if (!data) return [];
    return data.all_compounds
      .filter(c =>
        (filterClass === null || c.class === filterClass) &&
        (query === '' || c.compound.toLowerCase().includes(query.toLowerCase()))
      )
      .sort((a, b) => sortDir === 'desc' ? b.confidence - a.confidence : a.confidence - b.confidence);
  }, [data, filterClass, query, sortDir]);

  /* plain-text summary handed to the shared action bar */
  function buildSummary() {
    if (!data) return '';
    return [
      `Food × Drug Interaction Summary`,
      `Food: ${food}  Drug: ${drug}`,
      `Overall class: ${meta.name} (Class ${data.overall_class})`,
      'Grounding strength: not assessed by this endpoint.',
      `Compounds evaluated: ${data.compounds_evaluated}`,
      counts
        ? `Counted votes — Negative: ${counts[0]}  Positive: ${counts[1]}  Non-significant: ${counts[2]}`
        : 'Vote accounting: unavailable from this API response.',
      ...(setAsideTotal > 0
        ? [`Set aside by guardrail (not counted): ${setAsideTotal}`]
        : []),
      Object.keys(blockedExits).length > 0
        ? `Shared CYP flags: ${Object.entries(blockedExits).map(([e, n]) => `CYP${e}×${n}`).join(', ')}`
        : 'No CYP conflicts detected.',
      `Analysis: Research screening only — not medical advice.`
    ].join('\n');
  }

  const VIEWS = [
    { id: 'overview',      label: 'Overview',      icon: Activity },
    { id: 'constellation', label: 'Risk Map',       icon: Atom },
    { id: 'compounds',     label: 'Compounds',      icon: FlaskConical },
  ];

  return (
    <CyberCard glow={glow} className="surface-3d animate-fade-in">
      <div className="p-6 md:p-8">

        {/* ── Header ── */}
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-6">
          <div>
            <div className="mb-1 flex items-center gap-2">
              <Apple size={14} className="text-accent" />
              <span className="font-mono text-xs font-medium uppercase tracking-wide text-accent">
                Whole-food aggregate analysis
              </span>
            </div>
            <h3 className="text-2xl font-semibold tracking-tight text-ink">
              <span className="text-accent">{drug}</span>
              <span className="mx-2 text-xs text-stone">×</span>
              <span className="text-brass">{food}</span>
            </h3>
            <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-ink-muted">
              Evaluated {data?.compounds_evaluated ?? '…'} constituent compounds; the worst-case class rules the verdict.
            </p>
          </div>

          <div className="flex flex-col items-end gap-2 min-w-0 sm:max-w-[55%]">
            {meta && (
              <span className={`rounded-lg border px-3 py-1.5 font-mono text-xs uppercase ${meta.badge}`}>
                <span aria-hidden="true" className="mr-1.5">{meta.glyph}</span>
                {`${meta.name} · Class ${data.overall_class}`}
              </span>
            )}
            {data && (
              <ResultActions
                drug={data.drug}
                food={data.food}
                mode="whole"
                report={buildSummary()}
                exportData={{ drug: data.drug, food: data.food, mode: 'whole_food', exportedAt: new Date().toISOString(), result: data }}
              />
            )}
          </div>
        </div>

        {/* ── Top-N control ── */}
        <div className="flex flex-wrap items-center gap-3 mb-6">
          <div className="flex items-center gap-1 rounded-lg border border-bg-border bg-bg-elevated p-1" role="group" aria-label="Compounds evaluated">
            <span className="px-2 font-mono text-[10px] uppercase text-stone">Top compounds</span>
            {[5, 10, 25].map((n) => (
              <button key={n} type="button" onClick={() => setTopN(n)} aria-pressed={topN === n}
                className={`rounded-md border px-3 py-1.5 text-xs font-medium transition-colors btn-press cursor-pointer ${
                  topN === n ? 'border-accent/40 bg-accent/15 text-ink' : 'border-transparent text-stone hover:bg-white/5 hover:text-ink'
                }`}>
                {n}
              </button>
            ))}
          </div>

          {/* View switcher */}
          {data && (
            <div className="flex flex-shrink-0 items-center gap-1 rounded-lg border border-bg-border bg-bg-elevated p-1" role="tablist">
              {VIEWS.map(v => {
                const Icon = v.icon;
                return (
                  <button key={v.id} type="button" role="tab"
                    aria-selected={activeView === v.id}
                    onClick={() => setActiveView(v.id)}
                    className={`flex items-center gap-1.5 whitespace-nowrap rounded-md border px-3 py-1.5 text-xs font-medium transition-colors btn-press cursor-pointer ${
                      activeView === v.id ? 'border-accent/40 bg-accent/15 text-ink' : 'border-transparent text-stone hover:bg-white/5 hover:text-ink'
                    }`}>
                    <Icon size={12} />
                    {v.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* ── Loading ── */}
        {busy && (
          <div className="flex flex-col items-center gap-4 py-10 text-sm text-ink-muted">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg border border-accent/30 bg-accent/10 text-accent">
              <FlaskConical size={22} />
            </div>
            <div className="text-center">
              <p className="font-semibold text-ink">
                {`Decomposing ${food} into constituent compounds…`}
              </p>
              <p className="mt-1 font-mono text-xs text-stone">Running pairwise inference × {topN} constituents</p>
            </div>
            <div className="loader-track h-1.5 w-64 overflow-hidden rounded-full border border-white/5 bg-bg-subtle">
              <div className="loader-bar h-full w-2/5 rounded-full bg-accent" />
            </div>
          </div>
        )}

        {/* ── Error ── */}
        {error && (
          <div className="flex items-center gap-2 rounded-lg border border-danger/30 bg-danger/10 p-4 text-sm text-danger">
            <AlertTriangle size={15} className="flex-shrink-0" />
            {error}
          </div>
        )}

        {/* ── Data views ── */}
        {data && (
          <>
            {/* ── OVERVIEW TAB ── */}
            {activeView === 'overview' && (
              <div className="space-y-6 animate-fade-in">
                {/* Overall verdict banner */}
                <div className="relative overflow-hidden rounded-lg border border-l-4 border-bg-border bg-bg-subtle p-4"
                  style={{ borderLeftColor: meta.color }}>
                  <div className="flex items-start gap-3">
                    <div className="mt-1.5 h-2 w-2 flex-shrink-0 rounded-full"
                      style={{ backgroundColor: meta.color }} />
                    <div>
                      <div className="text-base font-semibold" style={{ color: meta.color }}>
                        {meta.name} interaction
                      </div>
                      <p className="mt-0.5 text-sm leading-relaxed text-ink-muted">
                        {(data.overall_class !== 0 && setAsideTotal > 0)
                          ? `${setAsideTotal}/${total} constituents predicted Negative without a shared CYP enzyme, so they were not counted toward the overall class.`
                          : meta.desc}
                      </p>
                      {(data.overall_class !== 0 && setAsideTotal > 0 && data.aggregation_note) && (
                        <p className="mt-2 border-l-2 border-brass/40 pl-3 text-xs leading-relaxed text-brass">
                          {data.aggregation_note}
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {/* AI narrative — class-shaped: uses / effects / what to expect */}
                {data && ai.status !== 'idle' && (
                  <div className="rounded-lg border border-brass/25 bg-brass/5 p-4">
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wide text-brass">
                        <Sparkles size={12} />
                        What the result means
                      </span>
                      <span className="flex-shrink-0 rounded border border-brass/20 bg-brass/10 px-2 py-0.5 font-mono text-[10px] text-brass">
                        {ai.status === 'ready' ? 'Gemini' : ai.status === 'loading' ? 'Generating' : 'Built-in summary'}
                      </span>
                    </div>
                    {ai.status === 'loading' ? (
                      <div className="flex items-center gap-3 py-2 text-sm text-ink-muted">
                        <FlaskConical size={16} className="text-brass" />
                        <span>Writing the explanation…</span>
                      </div>
                    ) : (
                      <p className="text-sm leading-relaxed text-ink-muted">
                        {ai.status === 'ready'
                          ? ai.summary
                          : (NARRATIVE_FALLBACK[data.overall_class] ?? NARRATIVE_FALLBACK[2])}
                      </p>
                    )}
                    <p className="mt-2 font-mono text-[10px] uppercase text-stone">
                      Model output only · not medical advice
                    </p>
                  </div>
                )}

                <ResultEvidence result={data} whole />
                {/* Vote bar */}
                <VoteBar counts={counts} setAside={setAside} total={total} />

                {/* Stats row — counted votes, plus the set-aside flags */}
                <div className={`grid grid-cols-2 gap-3 ${setAsideTotal > 0 ? 'sm:grid-cols-5' : 'sm:grid-cols-4'}`}>
                  {[
                    { label: 'Compounds evaluated', value: data.compounds_evaluated, color: '#CBD5E1' },
                    { label: 'Negative · counted', value: counts ? counts[0] : '—', color: '#E5566B', glyph: '▲', help: counts ? undefined : 'Vote accounting unavailable from this API response.' },
                    { label: 'Positive · counted', value: counts ? counts[1] : '—', color: '#10B981', glyph: '◆', help: counts ? undefined : 'Vote accounting unavailable from this API response.' },
                    { label: 'Non-significant · counted', value: counts ? counts[2] : '—', color: '#9AA3B2', glyph: '●', help: counts ? undefined : 'Vote accounting unavailable from this API response.' },
                    ...(setAsideTotal > 0
                      ? [{ label: 'Set aside by guardrail', value: setAsideTotal, color: '#8B93A3', muted: true, glyph: '◌', help: 'Negative predictions without a shared CYP enzyme are not counted toward the overall class.' }]
                      : []),
                  ].map(s => (
                    <div key={s.label} title={s.help}
                      className={`rounded-lg border p-3 text-center ${s.muted ? 'border-dashed border-white/15 bg-white/[0.02]' : 'border-bg-border bg-bg-subtle'}`}>
                      <div className="font-mono text-2xl font-semibold" style={{ color: s.color }}>
                        {s.glyph && <span aria-hidden="true" className="mr-1.5 align-middle text-base opacity-80">{s.glyph}</span>}
                        {s.value}
                      </div>
                      <div className="mt-0.5 font-mono text-[10px] uppercase tracking-wide text-stone">{s.label}</div>
                    </div>
                  ))}
                </div>

                {/* Worst offender spotlight */}
                <WorstOffender compounds={data.all_compounds} drug={drug} />

                {/* CYP hotspot heatmap */}
                <CypHotspot blockedExits={blockedExits} />
                {setAsideTotal > 0 && data.overall_class !== 0 && (
                  <p className="text-[11px] font-sans text-stone leading-relaxed max-w-3xl">
                    Includes {setAsideTotal} set-aside constituent{setAsideTotal === 1 ? '' : 's'} — shown for completeness, not counted toward the verdict.
                  </p>
                )}

                {/* Dose check — only meaningful when at least one vote counted */}
                <div>
                  <div className="mb-1 font-mono text-xs uppercase tracking-wide text-stone">
                    Dose-response illustration
                  </div>
                  {counts[0] > 0 ? (
                    <>
                      <p className="mb-4 max-w-3xl text-sm leading-relaxed text-ink-muted">
                        Illustrative scaling only: the verdict above stands regardless of the amount selected.
                      </p>
                      <DoseTierSimulator
                        baseScore={Math.round((counts[0] / total) * 100)}
                        basisNote={`Base = share of counted Negative votes (${counts[0]}/${total}) × 100. Illustrative scaling, not a pharmacokinetic model.`}
                      />
                    </>
                  ) : (
                    <p className="max-w-3xl text-sm leading-relaxed text-ink-muted">
                      {counts
                        ? 'No counted Negative votes to project: amount selection has nothing to scale.'
                        : 'Vote accounting is unavailable from this API response, so a dose illustration cannot be computed.'}
                    </p>
                  )}
                </div>

                {/* Driving compounds */}
                {data.driving_compounds?.length > 0 && (
                  <div>
                    <div className="mb-3 font-mono text-xs uppercase tracking-wide text-stone">
                      Dominant driving compounds
                    </div>
                    <div className="space-y-2.5">
                      {data.driving_compounds.map((d) => {
                        const s = CLASS_STYLE[d.class] ?? CLASS_STYLE[2];
                        const risk = classifyRisk(d.class, d.confidence);
                        return (
                          <div key={d.compound}
                            className={`flex items-center justify-between gap-3 rounded-lg border p-3.5 transition-colors ${
                              risk === 'critical' ? 'border-danger/40 bg-danger/5'
                              : risk === 'high'    ? 'border-danger/25 bg-danger/[0.03]'
                              : 'border-bg-border bg-bg-subtle'
                            }`}
                          >
                            <div className="flex min-w-0 items-center gap-3">
                              <span className={`h-2 w-2 flex-shrink-0 rounded-full ${s.dot}`} />
                              <span className="truncate text-base font-medium text-ink">{d.compound}</span>
                            </div>
                            <span className="flex flex-shrink-0 items-center gap-2.5">
                              {d.shared_enzymes?.length > 0 && (
                                <span className="hidden font-mono text-[10px] text-danger sm:inline">
                                  CYP{d.shared_enzymes.join(', CYP')}
                                </span>
                              )}
                              <span className={`rounded border px-2 py-0.5 font-mono text-[10px] uppercase ${s.badge}`}>
                                {s.name}
                              </span>
                              <code className="w-14 text-right font-mono text-xs text-stone-light">
                                {formatProbability(d.confidence)}
                              </code>
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {data.aggregation_note && data.overall_class === 0 && (
                  <p className="max-w-3xl border-l-2 border-bg-border pl-3 text-xs leading-relaxed text-stone">
                    {data.aggregation_note}
                  </p>
                )}
              </div>
            )}

            {/* ── CONSTELLATION TAB ── */}
            {activeView === 'constellation' && (
              <div className="space-y-4 animate-fade-in">
                <div className="flex items-center gap-2 font-mono text-xs text-stone-light">
                  <Atom size={13} className="text-accent" />
                  <span>
                    Bubble position encodes posterior confidence; colour encodes predicted interaction class. Hover to inspect.
                  </span>
                </div>
                <ConstellationMap compounds={data.all_compounds} />
                <VoteBar counts={counts} setAside={setAside} total={total} />
                <CypHotspot blockedExits={blockedExits} />
              </div>
            )}

            {/* ── COMPOUNDS TAB ── */}
            {activeView === 'compounds' && (
              <div className="space-y-4 animate-fade-in">
                {/* Search + filter bar */}
                <div className="flex flex-col sm:flex-row gap-3">
                  <div className="relative flex-1">
                    <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-stone-light" />
                    <input
                      type="search"
                      aria-label="Search constituent compounds"
                      value={query}
                      onChange={e => setQuery(e.target.value)}
                      placeholder="Search constituent compounds…"
                      className="w-full rounded-lg border border-bg-border bg-bg-subtle py-2.5 pl-9 pr-4 text-sm text-ink outline-none transition-colors placeholder:text-stone focus:border-accent/50"
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex flex-wrap items-center gap-1 rounded-lg border border-bg-border bg-bg-elevated p-1">
                      {[
                        { cls: null,  label: 'All' },
                        { cls: 0,     label: 'Negative' },
                        { cls: 1,     label: 'Positive' },
                        { cls: 2,     label: 'Non-significant' },
                      ].map(f => (
                        <button key={String(f.cls)} aria-pressed={filterClass === f.cls} type="button" onClick={() => setFilterClass(f.cls)}
                          className={`rounded-md border px-2.5 py-1 font-mono text-xs transition-colors btn-press cursor-pointer ${
                            filterClass === f.cls ? 'border-accent/40 bg-accent/15 text-ink' : 'border-transparent text-stone hover:text-ink'
                          }`}>
                          {f.label}
                        </button>
                      ))}
                    </div>
                    <button type="button" aria-label={sortDir === 'desc' ? 'Sort confidence ascending' : 'Sort confidence descending'} onClick={() => setSortDir(d => d === 'desc' ? 'asc' : 'desc')}
                      className="rounded-lg border border-bg-border bg-bg-elevated p-2.5 text-stone transition-colors hover:border-accent/40 hover:text-accent-light cursor-pointer">
                      {sortDir === 'desc' ? <SortDesc size={14} /> : <SortAsc size={14} />}
                    </button>
                  </div>
                </div>

                {/* Results count */}
                <div className="font-mono text-xs text-stone">
                  Showing <span className="font-semibold text-accent-light">{filteredCompounds.length}</span> of {data.all_compounds.length} compounds
                  {query && <> matching <span className="text-ink">"{query}"</span></>}
                </div>

                {/* Compound table */}
                <div className="overflow-hidden rounded-lg border border-bg-border">
                  <div className="max-h-96 overflow-x-auto overflow-y-auto">
                    <table className="w-full border-collapse text-left">
                      <thead className="sticky top-0 z-10 bg-bg-surface">
                        <tr className="border-b border-bg-border font-mono text-[11px] uppercase tracking-wide text-stone">
                          <th className="px-4 pb-3 pt-3">#</th>
                          <th className="pb-3 pr-4 pt-3">Compound</th>
                          <th className="px-4 pb-3 pt-3">Class</th>
                          <th className="hidden px-4 pb-3 pt-3 sm:table-cell">CYP overlap</th>
                          <th className="pb-3 pl-4 pt-3 text-right">Confidence</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5 text-sm">
                        {filteredCompounds.map((a, i) => {
                          const s = CLASS_STYLE[a.class] ?? CLASS_STYLE[2];
                          // Set-aside flags are muted so they never read as verdict drivers.
                          const setAsideRow = a.counted === false;
                          const accountingUnavailable = typeof a.counted !== 'boolean';
                          const risk = setAsideRow || accountingUnavailable ? 'none' : classifyRisk(a.class, a.confidence);
                          return (
                            <tr key={a.compound}
                              className={`group/row transition-colors ${
                                risk === 'critical' ? 'hover:bg-danger/[0.06]'
                                : risk === 'high'   ? 'hover:bg-danger/[0.04]'
                                : 'hover:bg-white/[0.02]'
                              }`}
                            >
                              <td className="px-4 py-3 font-mono text-xs text-stone">
                                {String(i + 1).padStart(2, '0')}
                              </td>
                              <td className="py-3 pr-4">
                                <div className="flex items-center gap-2">
                                  <span className={`h-1.5 w-1.5 flex-shrink-0 rounded-full ${s.dot}`} />
                                  <span className="font-medium text-ink transition-colors group-hover/row:text-white">{a.compound}</span>
                                </div>
                              </td>
                              <td className="px-4 py-3">
                                <span className={`rounded border px-2 py-0.5 font-mono text-[10px] uppercase ${
                                  setAsideRow || accountingUnavailable ? 'border-dashed border-white/15 text-stone' : s.badge}`}>
                                  {s.name}
                                </span>
                                {(setAsideRow || accountingUnavailable) && (
                                  <span className="ml-1.5 rounded border border-dashed border-white/15 px-1.5 py-0.5 font-mono text-[10px] uppercase text-stone">
                                    {setAsideRow ? 'not counted' : 'accounting unavailable'}
                                  </span>
                                )}
                              </td>
                              <td className="hidden px-4 py-3 sm:table-cell">
                                {a.shared_enzymes?.length > 0 ? (
                                  <div className="flex flex-wrap gap-1">
                                    {a.shared_enzymes.map(e => (
                                      <span key={e} className="rounded border border-danger/30 bg-danger/10 px-1.5 py-0.5 font-mono text-[10px] text-danger">
                                        CYP{e}
                                      </span>
                                    ))}
                                  </div>
                                ) : (
                                  <span className="font-mono text-[10px] text-stone">—</span>
                                )}
                              </td>
                              <td className="py-3 pl-4 text-right">
                                <div className="flex items-center justify-end gap-2">
                                  <div className="hidden h-1.5 w-20 overflow-hidden rounded-full bg-bg-subtle sm:block">
                                    <div className={`h-full rounded-full transition-all duration-700 ${s.barColor}`}
                                      style={{ width: `${a.confidence * 100}%` }} />
                                  </div>
                                  <code className="w-12 text-right font-mono text-xs text-stone-light">
                                    {formatProbability(a.confidence)}
                                  </code>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                        {filteredCompounds.length === 0 && (
                          <tr>
                            <td colSpan={5} className="py-12 text-center">
                              <div className="flex flex-col items-center gap-2 text-stone">
                                <ScanSearch size={28} className="text-stone-light opacity-30" />
                                <span className="font-mono text-xs">No compounds match your filter</span>
                              </div>
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* ── Footer ── */}
            <p className="mt-8 border-t border-bg-border pt-4 font-mono text-[11px] uppercase tracking-wide text-stone">
              Research screening only — not medical advice. · {data.compounds_evaluated} constituents evaluated
            </p>
          </>
        )}
      </div>
    </CyberCard>
  );
}
