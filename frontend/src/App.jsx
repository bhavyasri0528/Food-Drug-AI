import { formatProbability } from './lib/probability';
import ResearchHero from './components/layout/ResearchHero';
import ResultEvidence from './components/workstation/ResultEvidence';
import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  FlaskConical, ArrowRight, Info, Apple, ExternalLink,
  Sparkles, XCircle, ArrowLeftRight, Activity, Atom,
  SlidersHorizontal,
} from 'lucide-react';
import Header from './components/layout/Header';
import Footer from './components/layout/Footer';
import PipelineSection from './components/layout/PipelineSection';
import OntologyMarquee from './components/layout/OntologyMarquee';
import FaqSection from './components/layout/FaqSection';
import CompoundInput from './components/workstation/CompoundInput';
import PresetBar from './components/workstation/PresetBar';
import { WHOLE_FOOD_PRESETS } from './components/workstation/presets';
import MoleculeViewer from './components/workstation/MoleculeViewer';
import ShapAnalysis from './components/workstation/ShapAnalysis';
import StructurePreview from './components/workstation/StructurePreview';
import AlternativesPanel from './components/workstation/AlternativesPanel';
import HistoryDrawer from './components/workstation/HistoryDrawer';
import CypMatrix from './components/workstation/CypMatrix';
import WholeFoodPanel from './components/workstation/WholeFoodPanel';
import PathwayDiagram from './components/workstation/PathwayDiagram';
import MolecularTelemetry from './components/workstation/MolecularTelemetry';
import DosageSimulator from './components/workstation/DosageSimulator';
import TextSizeControl from './components/workstation/TextSizeControl';
import ResultActions from './components/workstation/ResultActions';
import MechanismInsights from './components/workstation/MechanismInsights';
import SessionStats from './components/workstation/SessionStats';
import { Badge, Button, Card, Tabs } from './components/ui';
import { API } from './lib/api';

const CLASS_CONFIG = {
  0: {
    label: 'Negative',
    glyph: '▲',
    color: '#E5566B',
    icon: XCircle,
    tone: 'danger',
    desc: 'The model selected its Negative interaction class. Review the enzyme panel for shared flags.',
  },
  1: {
    label: 'Positive',
    glyph: '◆',
    color: '#10B981',
    icon: Activity,
    tone: 'safe',
    desc: 'The model selected its Positive interaction class. This label alone cannot establish the mechanism or a benefit.',
  },
  2: {
    label: 'Non-significant',
    glyph: '●',
    color: '#9AA3B2',
    icon: Info,
    tone: 'neutral',
    desc: 'The model selected its Non-significant class. An interaction may still be missed.',
  },
};

// Deterministic notes, shaped per class, used when the AI layer is
// unavailable so the report still states the effect and outcome.
const NARRATIVE_FALLBACK = {
  0: 'The model gave this pair a negative label. This result alone cannot tell whether someone will have side effects.',
  1: 'The model gave this pair a positive label. A benefit would need to be confirmed in people.',
  2: 'The model found no clear interaction. It could still miss an effect.',
};

const REPORT_TABS = [
  { id: 'overview', label: 'Overview', icon: Activity },
  { id: 'chemistry', label: 'Molecular analysis', icon: Atom },
  { id: 'evidence', label: 'SHAP & probabilities', icon: FlaskConical },
  { id: 'tools', label: 'Research tools', icon: SlidersHorizontal },
];

const AI_EXPLANATION_TIMEOUT_MS = 15000;

function loadHistory() {
  try {
    const raw = localStorage.getItem('fda-history');
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 25) : [];
  } catch {
    return [];
  }
}

function probabilityList(probabilities) {
  return [0, 1, 2].map((key) => {
    const meta = CLASS_CONFIG[key];
    const value = Number(probabilities?.[String(key)]) || 0;
    return { key, ...meta, value, pct: value * 100 };
  });
}

function VerdictSummary({ classMeta, ClassIcon, risk, probabilities, drug, food, compounds }) {
  const entries = probabilityList(probabilities);
  return <section aria-label="Verdict summary" className="prediction-center" style={{ '--verdict-color': classMeta.color }}>
    <div className="prediction-heading">
      <div><p className="hero-kicker">Pairwise model prediction</p><h2>{drug} <span>×</span> {food}</h2></div>
      <span className="prediction-verdict"><ClassIcon size={18} />{classMeta.label}</span>
    </div>
    <div className="prediction-data">
      <div className="prediction-risk"><p>Heuristic risk index</p><strong>{Number.isFinite(risk) ? risk.toFixed(1) : '—'}<small> / 100</small></strong><div className="risk-track"><span style={{ width: `${Number.isFinite(risk) ? Math.max(0, Math.min(100, risk)) : 0}%` }} /></div><span>Model-derived index, not a clinical risk probability.</span></div>
      <div className="prediction-probabilities"><p>Model class probabilities</p>{entries.map(entry => <div key={entry.key} className="probability-row"><span>{entry.label}</span><div><i style={{ width: `${entry.pct}%`, backgroundColor: entry.color }} /></div><strong>{formatProbability(entry.value)}</strong></div>)}<small>Model scores do not measure clinical certainty.</small></div>
      <div className="prediction-structures"><StructurePreview compound={compounds.drug} /><StructurePreview compound={compounds.food} /></div>
    </div>
    <p className="prediction-disclaimer">Research and education only. Not medical advice. Clinical effects require independent evidence.</p>
  </section>;
}

function ProbabilityDetail({ probabilities }) {
  const entries = probabilityList(probabilities);
  return (
    <Card className="p-5 sm:p-6">
      <p className="font-mono text-xs uppercase tracking-wide text-accent">Class probabilities</p>
      <h3 className="mt-1 text-lg font-semibold text-ink">Model distribution</h3>
      <p className="mt-2 text-sm leading-relaxed text-ink-muted">
        These are model class scores, not the probability of a clinical outcome. Held-out evaluation measures performance on separate data.
      </p>
      <div className="mt-5 space-y-4">
        {entries.map((entry) => (
          <div key={entry.key}>
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-2 text-ink-muted">
                <span aria-hidden="true" style={{ color: entry.color }}>{entry.glyph}</span>
                {entry.label}
              </span>
              <span className="font-mono font-semibold" style={{ color: entry.color }}>{formatProbability(entry.value)}</span>
            </div>
            <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-white/5">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{ width: `${entry.pct}%`, backgroundColor: entry.color }}
              />
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}

function pageFromLocation() {
  const page = window.location.pathname.replace(/\/$/, '');
  if (page === '/check' || window.location.search.includes('drug=')) return 'analysis';
  if (['/history', '/method', '/guide'].includes(page)) return page.slice(1);
  return 'home';
}

export default function App() {
  const initialParams = new URLSearchParams(window.location.search);
  const initialMode = initialParams.get('mode');
  const [tab, setActiveTab] = useState(pageFromLocation);
  const reducedMotion = useReducedMotion();
  const pageRef = useRef(null);
  function setTab(next) {
    if (next === tab) return;
    window.history.pushState(null, '', next === 'home' ? '/' : next === 'analysis' ? '/check' : `/${next}`);
    setActiveTab(next);
  }
  useEffect(() => {
    const onPopState = () => setActiveTab(pageFromLocation());
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);
  const [drug, setDrug] = useState(() => initialParams.get('drug') || '');
  const [food, setFood] = useState(() => initialParams.get('food') || '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [history, setHistory] = useState(loadHistory);
  const [health, setHealth] = useState('checking');
  const [healthMeta, setHealthMeta] = useState(null);
  const [ai, setAi] = useState({ status: 'idle' });
  const [textSize, setTextSize] = useState(() => localStorage.getItem('fda-textsize') || 'medium');
  const [mode, setMode] = useState(() => (
    initialMode === 'whole' || initialMode === 'compound'
      ? initialMode
      : localStorage.getItem('fda-mode') || 'compound'
  ));
  const [whole, setWhole] = useState(null);
  const [suggestWhole, setSuggestWhole] = useState(null);
  const [reportTab, setReportTab] = useState('overview');

  const requestRef = useRef(null);
  const runRef = useRef(0);
  const busyRef = useRef(false);
  const resultsRef = useRef(null);
  const autoRanRef = useRef(false);

  // Medium-type scale: Compact / Medium / Comfortable
  useEffect(() => {
    document.documentElement.dataset.textsize = textSize;
    localStorage.setItem('fda-textsize', textSize);
  }, [textSize]);

  // Analysis mode preference
  useEffect(() => {
    localStorage.setItem('fda-mode', mode);
  }, [mode]);

  // Persist session audit trail
  useEffect(() => {
    try {
      localStorage.setItem('fda-history', JSON.stringify(history.slice(0, 25)));
    } catch { /* storage full — ignore */ }
  }, [history]);

  useEffect(() => {
    const controller = new AbortController();
    fetch(`${API}/health`, { signal: controller.signal })
      .then((res) => res.json())
      .then((data) => {
        if (!controller.signal.aborted) {
          setHealth(data.status === 'ready' ? 'ready' : 'offline');
          setHealthMeta({ modelVariant: data.model_variant || 'canonical', nFeatures: data.n_features || 28 });
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setHealth('offline');
      });

    return () => {
      controller.abort();
      requestRef.current?.abort();
      runRef.current += 1;
    };
  }, []);

  // Deep-link support: ?drug=Warfarin&food=Phytonadione
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const d = params.get('drug');
    const f = params.get('food');
    const m = params.get('mode');
    if (d && f && !autoRanRef.current) {
      const t = setTimeout(() => {
        if (autoRanRef.current) return;
        autoRanRef.current = true;
        runAnalysis(null, d, f, m === 'whole' ? 'whole' : m === 'compound' ? 'compound' : mode);
      }, 600);
      return () => clearTimeout(t);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Scroll to results on new prediction
  useEffect(() => {
    if (result && !busy) {
      const t = setTimeout(() => resultsRef.current?.scrollIntoView({ behavior: reducedMotion ? 'instant' : 'smooth', block: 'start' }), 120);
      return () => clearTimeout(t);
    }
  }, [result, busy, reducedMotion]);

  // Keyboard shortcuts: Ctrl/Cmd+Enter = run, Esc = reset
  useEffect(() => {
    function onKey(e) {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        runAnalysis();
      } else if (e.key === 'Escape' && !e.defaultPrevented && !busyRef.current && (drug || food || result)) {
        reset();
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [drug, food, result, mode]);

  function reset() {
    requestRef.current?.abort();
    runRef.current += 1;
    busyRef.current = false;
    setBusy(false);
    setDrug('');
    setFood('');
    setResult(null);
    setWhole(null);
    setSuggestWhole(null);
    setAi({ status: 'idle' });
    setError('');
    setTab('analysis');
    setReportTab('overview');
    window.history.replaceState(null, '', window.location.pathname);
  }

  function changeMode(nextMode) {
    if (nextMode === mode) return;
    requestRef.current?.abort();
    runRef.current += 1;
    busyRef.current = false;
    setBusy(false);
    setResult(null);
    setWhole(null);
    setAi({ status: 'idle' });
    setError('');
    setSuggestWhole(null);
    setReportTab('overview');
    setMode(nextMode);
  }

  function swapInputs() {
    setDrug(food);
    setFood(drug);
  }

  function handlePresetSelect(presetDrug, presetFood) {
    setDrug(presetDrug);
    setFood(presetFood);
    setError('');
  }

  async function runAnalysis(e, drugOverride, foodOverride, modeOverride) {
    if (e) e.preventDefault();
    const activeMode = modeOverride ?? mode;
    const drugName = (drugOverride ?? drug).trim();
    const foodName = (foodOverride ?? food).trim();
    if (busyRef.current || !drugName || !foodName) return;

    requestRef.current?.abort();
    const controller = new AbortController();
    requestRef.current = controller;
    const runId = ++runRef.current;
    const current = () => runRef.current === runId && !controller.signal.aborted;

    // Whole-food mode: the panel below fetches /predict_whole_food itself.
    // Returns before touching busy state — the compound pipeline (history,
    // AI narrative, busy spinner) stays compound-only.
    if (activeMode === 'whole') {
      setWhole({ drug: drugName, food: foodName, id: runId });
      setResult(null);
      setError('');
      setSuggestWhole(null);
      setAi({ status: 'idle' });
      setReportTab('overview');
      return;
    }

    setWhole(null);
    busyRef.current = true;
    setBusy(true);
    setResult(null);
    setError('');
    setSuggestWhole(null);
    setAi({ status: 'idle' });
    setReportTab('overview');

    // Keep shareable URL in sync
    try {
      const url = `${window.location.pathname}?drug=${encodeURIComponent(drugName)}&food=${encodeURIComponent(foodName)}`;
      window.history.replaceState(null, '', url);
    } catch { /* ignore */ }

    try {
      const res = await fetch(`${API}/predict_interaction`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ drug_name: drugName, food_name: foodName }),
        signal: controller.signal,
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.detail || `Server error (${res.status})`);
      }

      const data = await res.json();
      if (!current()) return;

      setResult(data);
      setHealth('ready');
      setHistory((prev) => [{
        id: runId,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        result: data,
      }, ...prev].slice(0, 25));

      setAi({ status: 'loading' });
      const aiController = new AbortController();
      let aiTimedOut = false;
      const abortAI = () => aiController.abort();
      controller.signal.addEventListener('abort', abortAI, { once: true });
      const aiTimeout = setTimeout(() => {
        aiTimedOut = true;
        aiController.abort();
      }, AI_EXPLANATION_TIMEOUT_MS);

      void (async () => {
        try {
          const aiRes = await fetch(`${API}/ai/explain`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              predicted_class: data.interaction.combined_class,
              probabilities: data.interaction.probabilities,
              drug: data.drug?.query || drugName,
              food: data.food?.query || foodName,
              mode: 'compound',
              shared_enzymes: data.cyp?.shared_enzymes || [],
            }),
            signal: aiController.signal,
          });
          if (!aiRes.ok) {
            throw new Error(`AI explanation request failed (${aiRes.status})`);
          }
          const explanation = await aiRes.json();
          if (current()) setAi({ status: 'ready', summary: explanation.summary });
        } catch (aiErr) {
          if (current()) {
            setAi({
              status: 'unavailable',
              error: aiTimedOut ? 'AI explanation timed out' : aiErr.message,
            });
          }
        } finally {
          clearTimeout(aiTimeout);
          controller.signal.removeEventListener('abort', abortAI);
        }
      })();
    } catch (err) {
      if (current()) {
        setError(err.message || 'Interaction prediction failed');
        // Cross-mode guard: a food typed as a single chemical may be a
        // whole food instead — offer one-click mode switch when it matches.
        const msg = err.message || '';
        if (activeMode === 'compound' && /pubchem/i.test(msg) && foodName) {
          const checkId = runId;
          fetch(`${API}/foods/whole/search?q=${encodeURIComponent(foodName)}`)
            .then((r) => (r.ok ? r.json() : { results: [] }))
            .then((d) => {
              if (runRef.current === checkId && Array.isArray(d.results) && d.results.length > 0) {
                setSuggestWhole({ query: foodName, matches: d.results.slice(0, 3) });
              }
            })
            .catch(() => { /* autocomplete backend down — stay silent */ });
        }
      }
    } finally {
      if (current()) {
        busyRef.current = false;
        setBusy(false);
      }
    }
  }

  function openHistoryItem(item) {
    setDrug(item.result.drug?.query || '');
    setFood(item.result.food?.query || '');
    setResult(item.result);
    setAi({ status: 'unavailable', error: 'Explanations not cached in local history' });
    setReportTab('overview');
    setTab('analysis');
  }

  const interaction = result?.interaction;
  const cls = interaction?.combined_class;
  const classMeta = CLASS_CONFIG[cls] || CLASS_CONFIG[1];
  const ClassIcon = classMeta.icon;
  const risk = interaction?.risk_score;

  return (
    <div className="relative flex min-h-screen flex-col overflow-x-clip bg-bg font-sans text-ink">
      {tab !== 'home' && <Header
        tab={tab}
        setTab={setTab}
        onHome={() => setTab('home')}
        historyCount={history.length}
        health={health}
        healthMeta={healthMeta}
        textSize={textSize}
        onTextSize={setTextSize}
      />}

      <AnimatePresence mode="wait" initial={false} onExitComplete={() => window.scrollTo({ top: 0, behavior: 'instant' })}>
      <motion.main
        key={tab}
        ref={pageRef}
        tabIndex={-1}
        className="relative z-10 flex-1 outline-none"
        initial={{ opacity: 0, y: reducedMotion ? 0 : 22 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: reducedMotion ? 0 : -14 }}
        transition={{ duration: reducedMotion ? 0 : 0.3, ease: [0.22, 1, 0.36, 1] }}
        onAnimationComplete={() => pageRef.current?.focus({ preventScroll: true })}
      >
        {tab === 'home' && (
          <div className="landing-page mx-auto w-full max-w-7xl px-4 sm:px-6 md:px-8">
            <ResearchHero onExplore={() => setTab('analysis')} />
          </div>
        )}
        {tab === 'analysis' && (
          <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 md:px-8 md:py-10">
            <section id="workstation" className="workstation-heading">
              <div><p className="hero-kicker">Analysis workspace</p><h2>{mode === 'whole' ? 'Medicine + whole food' : 'Medicine + food compound'}</h2></div>
              <div className="flex flex-wrap items-center gap-2">
                <SessionStats history={history} />
                <TextSizeControl value={textSize} onChange={setTextSize} />
              </div>
            </section>

            <details className={`pairing-editor ${result || whole ? "has-result" : ""}`} open={!result && !whole}><summary>{drug || "Medicine"} × {food || "Food"}<span>Edit pairing</span></summary>
            <section className="interaction-composer" aria-label="Set up an interaction analysis">
              <div className="min-w-0">
              <div className="composer-intro">
                <div><p className="hero-kicker">Interaction setup</p><h2>Define the molecular pair</h2></div>
                <p>Connect a medicine with food chemistry.<br />Explore the prediction and the evidence behind it.</p>
              </div>
              <div
                className="composer-modes"
                role="group"
                aria-label="Analysis mode"
              >
                {[
                  { id: 'compound', label: 'Food compound' },
                  { id: 'whole', label: 'Whole food' },
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => changeMode(m.id)}
                    aria-pressed={mode === m.id}
                    className={`composer-mode ${
                      mode === m.id
                        ? 'border-accent/40 bg-accent/15 text-ink'
                        : 'border-transparent text-stone hover:bg-white/5 hover:text-ink'
                    }`}
                  >
                    {mode === m.id && <motion.span className="composer-mode-highlight" layoutId="pairing-mode" transition={{ duration: reducedMotion ? 0 : 0.3, ease: [0.22, 1, 0.36, 1] }} aria-hidden="true" />}
                    {m.label}
                    <span className="mode-description">{m.id === 'compound' ? 'One defined molecule' : 'Compounds within a food'}</span>
                  </button>
                ))}
              </div>

              <form onSubmit={runAnalysis} className="composer-form">
                <div className="composer-fields">
                  <div className="pairing-panel medicine-panel">
                    <div className="pairing-caption"><span>01 / MEDICINE</span></div>
                    <p className="pairing-title">Medicine</p>
                  <CompoundInput kind="drug" value={drug} onChange={setDrug} disabled={busy} />
                  </div>

                  <button
                    type="button"
                    onClick={swapInputs}
                    disabled={busy || (!drug && !food)}
                    title="Swap drug and food"
                    aria-label="Swap drug and food inputs"
                    className="composer-swap"
                  >
                    <ArrowLeftRight size={16} />
                  </button>

                  <div className="pairing-panel food-panel">
                    <div className="pairing-caption"><span>02 / {mode === 'whole' ? 'WHOLE FOOD' : 'FOOD COMPOUND'}</span></div>
                    <motion.p key={mode} className="pairing-title" initial={{ opacity: reducedMotion ? 1 : 0, y: reducedMotion ? 0 : 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: reducedMotion ? 0 : 0.32 }}>{mode === 'whole' ? 'Whole-food matrix' : 'Dietary compound'}</motion.p>
                  <CompoundInput
                    label={mode === 'whole' ? 'Whole food' : 'Food compound'}
                    kind="food"
                    value={food}
                    onChange={setFood}
                    disabled={busy}
                    suggestUrl={mode === 'whole' ? `${API}/foods/whole/search?q=` : undefined}
                    sourceTag={mode === 'whole' ? 'Whole food' : undefined}
                    placeholder={mode === 'whole' ? 'e.g. Grapefruit, Turmeric' : undefined}
                    helper={mode === 'whole' ? 'Whole-food database: 900+ mapped foods' : undefined}
                  />
                  </div>
                </div>

                <div className="composer-actions">
                  <span className="composer-hint"><span className={`pairing-status ${drug.trim() && food.trim() ? 'is-ready' : ''}`} />{drug.trim() && food.trim() ? 'Pair ready to analyse' : 'Add a medicine and a food to begin'}<small>Model predictions are for research, not clinical decisions.</small></span>

                  <Button
                    type="submit"
                    variant="primary"
                    size="lg"
                    disabled={busy || !drug.trim() || !food.trim()}
                    className="composer-submit"
                  >
                    <span>{busy ? 'Checking…' : 'Run analysis'}</span>
                    {!busy && <ArrowRight size={18} />}
                  </Button>
                </div>
              </form>
              <div className="composer-evidence"><span><Atom size={16} /> Molecular structures</span><span><Activity size={16} /> Interaction prediction</span><span><SlidersHorizontal size={16} /> Evidence & explanations</span></div>
              </div>

              <PresetBar
                onSelect={handlePresetSelect}
                disabled={busy}
                presets={mode === 'whole' ? WHOLE_FOOD_PRESETS : undefined}
                title={mode === 'whole' ? 'Whole-food examples' : undefined}
              />
            </section></details>

            {mode === 'whole' && whole && (
              <section id="whole-food-results" className="mt-6 scroll-mt-28 animate-fade-in md:scroll-mt-20">
                <WholeFoodPanel key={whole.id} drug={whole.drug} food={whole.food} />
              </section>
            )}

            {error && (
              <Card tone="danger" className="mt-4 flex items-start gap-3 p-4">
                <Info size={17} className="mt-0.5 flex-shrink-0 text-danger" />
                <p className="text-sm text-danger">{error}</p>
              </Card>
            )}

            {suggestWhole && (
              <Card tone="safe" className="mt-4 flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
                <div className="flex flex-1 items-start gap-3">
                  <Apple size={17} className="mt-0.5 flex-shrink-0 text-safe" />
                  <p className="text-sm text-ink-muted">
                    “{suggestWhole.query}” looks like a whole food ({suggestWhole.matches.join(', ')}),
                    not a single chemical.
                  </p>
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => changeMode('whole')}
                >
                  Switch to whole food
                </Button>
              </Card>
            )}

            {busy && (
              <Card tone="accent" className="mt-6 p-6 animate-fade-in">
                <div className="flex items-center gap-3">
                  <FlaskConical size={20} className="flex-shrink-0 text-accent" />
                  <div>
                    <h3 className="text-base font-semibold text-ink">Checking your mix…</h3>
                    <p className="mt-1 text-sm text-ink-muted">
                      Looking up both chemicals, comparing their chemistry, checking liver enzymes,
                      and querying the model.
                    </p>
                  </div>
                </div>
                <div className="loader-track mt-4 h-1.5 rounded-full bg-bg-elevated">
                  <div className="loader-bar h-full w-2/5 rounded-full bg-accent" />
                </div>
              </Card>
            )}

            {result && !busy && (
              <section ref={resultsRef} className="results-workspace mt-5 scroll-mt-36 md:scroll-mt-24">
                <VerdictSummary
                  compounds={result}
                  classMeta={classMeta}
                  ClassIcon={ClassIcon}
                  risk={risk}
                  probabilities={interaction.probabilities}
                  drug={result.drug?.query || drug}
                  food={result.food?.query || food}
                />

                <ResultEvidence result={result} />
                <div className="mt-3">
                  <ResultActions
                    drug={result.drug?.query || drug}
                    food={result.food?.query || food}
                    result={result}
                    onSwap={swapInputs}
                    onReset={reset}
                  />
                </div>

                {Array.isArray(result.food?.found_in) && result.food.found_in.length > 0 && (
                  <div className="mt-3 flex flex-wrap items-center gap-2 rounded-lg border border-bg-border bg-bg-surface px-3 py-2.5">
                    <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wide text-stone">
                      <Apple size={13} className="text-safe" />
                      Found in
                    </span>
                    {result.food.found_in.map((f) => (
                      <Badge key={f} tone="safe">{f}</Badge>
                    ))}
                    {result.food.foodb_url && (
                      <a
                        href={result.food.foodb_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-medium text-accent-light hover:underline"
                      >
                        FooDB sources <ExternalLink size={11} />
                      </a>
                    )}
                  </div>
                )}

                <div className="mt-4">
                  <Tabs
                    tabs={REPORT_TABS}
                    value={reportTab}
                    onChange={setReportTab}
                    ariaLabel="Result report sections"
                  />
                </div>

                <div className="mt-4">
                  {reportTab === 'overview' && (
                    <div className="space-y-4 animate-fade-in">
                      <div className="interpretation-layout">
                        <Card tone="accent" className="interpretation-panel p-5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="flex items-center gap-2 font-mono text-xs uppercase tracking-wide text-accent">
                              <Sparkles size={14} />
                              Interpretation
                            </span>
                            <Badge tone={ai.status === 'ready' ? 'accent' : 'neutral'}>
                              {ai.status === 'ready' ? 'Gemini' : ai.status === 'loading' ? 'Generating' : 'Built-in summary'}
                            </Badge>
                          </div>
                          <h3 className="mt-3 text-lg font-semibold text-ink">
                            What the result means
                          </h3>
                          <p className="mt-3 text-sm leading-relaxed text-ink-muted">{NARRATIVE_FALLBACK[cls] ?? NARRATIVE_FALLBACK[2]}</p>
                          {ai.status === 'ready' && ai.summary && <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: reducedMotion ? 0 : 0.2 }} className="ai-explanation mt-3 text-sm leading-relaxed text-ink-muted">{ai.summary}</motion.p>}
                          {ai.status === 'loading' && <div className="explanation-progress" role="status"><span className="explanation-skeleton" /><span>Generating a plain-English explanation…</span></div>}
                          <p className="mt-4 border-t border-bg-border pt-3 text-sm text-stone">
                            Ask a pharmacist before changing how you take a medicine.
                          </p>
                        </Card>

                      </div>
                      <div className="evidence-shortcuts" aria-label="Explore prediction evidence">
                        <button type="button" onClick={() => setReportTab('evidence')}><span>01 / FEATURE ATTRIBUTION</span><strong>Inspect SHAP contributions →</strong></button>
                        <a href="#cyp-evidence"><span>02 / ENZYME EVIDENCE</span><strong>Review CYP450 flags ↓</strong></a>
                        <button type="button" onClick={() => setReportTab('chemistry')}><span>03 / MOLECULAR ANALYSIS</span><strong>Explore structures →</strong></button>
                      </div>

                      <MechanismInsights result={result} />

                      <div id="cyp-evidence" className="grid scroll-mt-36 gap-4 lg:grid-cols-12">
                        <div className="min-w-0 lg:col-span-7">
                          <CypMatrix drugName={result.drug?.query} foodName={result.food?.query} cyp={result.cyp} />
                        </div>
                        <div className="min-w-0 lg:col-span-5">
                          <PathwayDiagram drugName={result.drug?.query} foodName={result.food?.query} cyp={result.cyp} />
                        </div>
                      </div>
                    </div>
                  )}

                  {reportTab === 'chemistry' && (
                    <div className="space-y-4 animate-fade-in">
                      <div className="grid gap-4 md:grid-cols-2">
                        <MoleculeViewer compound={result.drug} title="Pharmaceutical ligand" kind="drug" />
                        <MoleculeViewer compound={result.food} title="Dietary compound" kind="food" />
                      </div>
                      <MolecularTelemetry
                        drugName={result.drug?.query}
                        foodName={result.food?.query}
                        similarity={result.similarity}
                      />
                    </div>
                  )}

                  {reportTab === 'evidence' && (
                    <div className="grid gap-4 animate-fade-in lg:grid-cols-12">
                      <div className="min-w-0 lg:col-span-5">
                        <ProbabilityDetail probabilities={interaction.probabilities} />
                      </div>
                      <div className="min-w-0 lg:col-span-7">
                        <ShapAnalysis
                          compound={result.drug}
                          explainedClass={cls}
                          labels={interaction.class_labels}
                        />
                      </div>
                    </div>
                  )}

                  {reportTab === 'tools' && (
                    <div className="space-y-4 animate-fade-in">
                      <DosageSimulator
                        baseScore={interaction.risk_score}
                        drugName={result.drug?.query}
                        foodName={result.food?.query}
                        basisNote="Base = model heuristic index (0–100) for this pair. Illustrative scaling, not a pharmacokinetic model."
                      />
                      <AlternativesPanel key={result.drug?.query} drug={result.drug?.query} />
                    </div>
                  )}
                </div>
              </section>
            )}
          </div>
        )}

        {tab === 'history' && (
          <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 md:px-8 md:py-10">
            <HistoryDrawer
              history={history}
              onSelect={openHistoryItem}
              onClear={() => setHistory([])}
              onNewAnalysis={reset}
            />
          </div>
        )}

        {tab === 'method' && (
          <div>
            <PipelineSection />
            <OntologyMarquee />
          </div>
        )}

        {tab === 'guide' && (
          <div className="py-10">
            <FaqSection />
          </div>
        )}
      </motion.main>
      </AnimatePresence>

      <Footer />
    </div>
  );
}
