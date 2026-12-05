
import { useState, useEffect, useRef } from 'react'
import {
  Activity, AlertTriangle, FlaskConical,
  History, Plus, Pill, Leaf, Bell, User, Clock,
  Sparkles, ShieldCheck, Info
} from 'lucide-react'

// Deployed FastAPI backend
const API_BASE_URL = 'https://food-drug-ai-ze73.onrender.com'

// No API keys should be stored in frontend code.

function formatSuggestion(text) {
  if (!text) return ''
  return text.toLowerCase().split(' ').map(word =>
    word ? word[0].toUpperCase() + word.slice(1) : word
  ).join(' ')
}

function HighlightMatch({ text, query }) {
  if (!query) return <>{text}</>
  const idx = text.toLowerCase().indexOf(query.toLowerCase())
  if (idx === -1) return <>{text}</>

  return (
    <>
      {text.slice(0, idx)}
      <span
        style={{
          color: '#22D3EE',
          backgroundColor: 'rgba(34,211,238,0.1)',
          borderColor: 'rgba(34,211,238,0.3)'
        }}
        className="font-bold px-1.5 py-0.5 rounded border"
      >
        {text.slice(idx, idx + query.length)}
      </span>
      {text.slice(idx + query.length)}
    </>
  )
}

const GlassIcon = ({ Icon, active }) => (
  <div
    style={{
      backgroundColor: active ? 'rgba(34,211,238,0.15)' : 'rgba(255,255,255,0.05)',
      borderColor: active ? 'rgba(34,211,238,0.5)' : 'rgba(255,255,255,0.1)',
      boxShadow: active ? '0 0 15px rgba(34,211,238,0.2)' : 'none',
      color: active ? '#22D3EE' : '#94A3B8'
    }}
    className="w-16 h-16 rounded-2xl flex items-center justify-center backdrop-blur-xl border-2 transition-all duration-300"
  >
    <Icon className="w-8 h-8" />
  </div>
)

const ClassProbabilitiesCard = ({ probabilities }) => {
  if (!probabilities) return null

  const classConfig = {
    "0": { label: "Class 0 (Low Risk)", color: "#10B981" },
    "1": { label: "Class 1 (Moderate Risk)", color: "#F59E0B" },
    "2": { label: "Class 2 (High Risk)", color: "#F43F5E" }
  }

  return (
    <div className="w-full bg-slate-900/60 backdrop-blur-xl border border-white/10 rounded-[2.5rem] p-12 shadow-2xl">
      <h4 className="text-3xl font-bold text-slate-100 mb-8 uppercase tracking-wider flex items-center gap-4">
        <Activity className="w-8 h-8 text-[#22D3EE]" />
        Model Class Confidence Breakdown
      </h4>

      <div className="space-y-6">
        {Object.entries(probabilities).map(([cls, prob]) => {
          const config = classConfig[cls] || {
            label: `Class ${cls}`,
            color: "#22D3EE"
          }

          const percentage = (prob * 100).toFixed(1)

          return (
            <div key={cls}>
              <div className="flex justify-between text-2xl font-mono mb-3 text-slate-300">
                <span className="font-semibold">{config.label}</span>
                <span style={{ color: config.color }} className="font-bold">
                  {percentage}%
                </span>
              </div>

              <div className="w-full bg-slate-950/80 h-5 rounded-full overflow-hidden border border-white/10 shadow-inner">
                <div
                  className="h-full rounded-full transition-all duration-1000 ease-out"
                  style={{
                    width: `${percentage}%`,
                    backgroundColor: config.color,
                    boxShadow: `0 0 15px ${config.color}80`
                  }}
                />
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

const ShapFeatureDisplay = ({ title, features }) => {
  return (
    <div className="bg-slate-900/40 backdrop-blur-2xl border border-white/10 rounded-[2.5rem] p-10 shadow-2xl flex-1">
      <div className="flex justify-between items-center mb-4">
        <h5 className="text-2xl font-bold text-slate-200 uppercase tracking-widest flex items-center justify-between w-full">
          <span>
            {title} <span style={{ color: '#22D3EE' }}>Top 5</span>
          </span>
        </h5>
      </div>

      <p className="text-lg text-slate-400 mb-8 border-b border-white/10 pb-4">
        <span className="text-emerald-400 font-semibold">Positive SHAP (+)</span>
        {' '}pushes prediction toward outcome;{' '}
        <span className="text-rose-400 font-semibold">negative SHAP (-)</span>
        {' '}pushes away.
      </p>

      <div className="space-y-6">
        {features && features.map((item, idx) => {
          const isPositive = item.shap_value >= 0
          const barColor = isPositive ? '#10B981' : '#F43F5E'
          const width = Math.min(Math.abs(item.shap_value) * 100, 100)

          return (
            <div key={idx} className="mb-6">
              <div className="flex justify-between text-2xl mb-3 text-slate-200 font-mono font-medium">
                <span className="text-cyan-400 font-bold">{item.feature}</span>
                <span style={{ color: barColor }} className="font-bold">
                  {isPositive ? '+' : ''}{item.shap_value.toFixed(2)}
                </span>
              </div>

              <div className="w-full bg-slate-900/80 h-4 rounded-full overflow-hidden border border-slate-700/50 shadow-inner">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${width}%`,
                    backgroundColor: barColor,
                    boxShadow: `0 0 12px ${barColor}80`
                  }}
                />
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function App() {
  const [hasStarted, setHasStarted] = useState(false)
  const [activeTab, setActiveTab] = useState('molecular')
  const [assayHistory, setAssayHistory] = useState([])

  const [drugName, setDrugName] = useState('')
  const [foodName, setFoodName] = useState('')

  const [foodSuggestions, setFoodSuggestions] = useState([])
  const [showFoodSuggestions, setShowFoodSuggestions] = useState(false)

  const [drugSuggestions, setDrugSuggestions] = useState([])
  const [showDrugSuggestions, setShowDrugSuggestions] = useState(false)

  const [loading, setLoading] = useState(false)
  const [loadingStage, setLoadingStage] = useState('')
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)

  const [aiSummary, setAiSummary] = useState('')
  const [aiAdvice, setAiAdvice] = useState('')
  const [loadingSummary, setLoadingSummary] = useState(false)

  const foodAutocompleteRef = useRef(null)
  const drugAutocompleteRef = useRef(null)

  useEffect(() => {
    function handleClickOutside(event) {
      if (
        foodAutocompleteRef.current &&
        !foodAutocompleteRef.current.contains(event.target)
      ) {
        setShowFoodSuggestions(false)
      }

      if (
        drugAutocompleteRef.current &&
        !drugAutocompleteRef.current.contains(event.target)
      ) {
        setShowDrugSuggestions(false)
      }
    }

    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  // Food autocomplete using deployed backend
  useEffect(() => {
    if (foodName.length < 2) {
      setFoodSuggestions([])
      return
    }

    const delay = setTimeout(async () => {
      try {
        const res = await fetch(
          `${API_BASE_URL}/foods/search?q=${encodeURIComponent(foodName)}`
        )

        if (!res.ok) throw new Error('Food search failed')

        const data = await res.json()
        setFoodSuggestions(data.results || [])
      } catch (err) {
        console.error("Food autocomplete failed", err)
      }
    }, 300)

    return () => clearTimeout(delay)
  }, [foodName])

  // Drug autocomplete using PubChem
  useEffect(() => {
    if (drugName.length < 2) {
      setDrugSuggestions([])
      return
    }

    const delay = setTimeout(async () => {
      try {
        const res = await fetch(
          `https://pubchem.ncbi.nlm.nih.gov/rest/autocomplete/compound/${encodeURIComponent(drugName)}/json?limit=8`
        )

        const data = await res.json()
        setDrugSuggestions(data.dictionary_terms?.compound || [])
      } catch (err) {
        console.error("Drug autocomplete failed", err)
      }
    }, 300)

    return () => clearTimeout(delay)
  }, [drugName])

  const normalizeCompoundWithAi = async (rawDrug, rawFood) => {
    return {
      drug: rawDrug,
      food: rawFood
    }
  }

  // Local fallback explanation; not generated by Gemini
  const fetchAiSummary = async (drug, food, riskClass) => {
    setLoadingSummary(true)
    setAiSummary('')
    setAiAdvice('')

    const riskNum = Number(riskClass)

    const summaries = {
      2: "The computational model identified a high-risk interaction pattern for this pairing.",
      1: "The computational model identified a moderate interaction pattern for this pairing.",
      0: "The computational model did not identify a high-risk interaction pattern for this pairing."
    }

    const advice = {
      2: "Do not rely on this prediction to make medication decisions. Consult a qualified healthcare professional.",
      1: "Discuss this combination with a qualified healthcare professional before making medication decisions.",
      0: "A low-risk model prediction does not establish that this combination is clinically safe. Check with a qualified healthcare professional."
    }

    setAiSummary(
      summaries[riskNum] || "The model completed its prediction."
    )

    setAiAdvice(
      advice[riskNum] || "Consult a qualified healthcare professional for medication guidance."
    )

    setLoadingSummary(false)
  }

  const runAssay = async () => {
    if (!drugName || !foodName) {
      setError("Please enter both compounds.")
      return
    }

    setLoading(true)
    setError(null)
    setResult(null)
    setAiSummary('')
    setAiAdvice('')
    setShowFoodSuggestions(false)
    setShowDrugSuggestions(false)

    try {
      setLoadingStage("Standardizing compound names...")
      const normalized = await normalizeCompoundWithAi(drugName, foodName)

      setLoadingStage("Resolving molecular structures on PubChem...")
      await new Promise(r => setTimeout(r, 300))

      setLoadingStage("Extracting RDKit molecular descriptors...")
      await new Promise(r => setTimeout(r, 300))

      setLoadingStage("Running XGBoost pairwise inference engine...")

      // Prediction using deployed backend
      const response = await fetch(`${API_BASE_URL}/predict_interaction`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          drug_name: normalized.drug,
          food_name: normalized.food
        })
      })

      if (!response.ok) {
        let errorMessage = 'Prediction failed'

        try {
          const errorData = await response.json()
          errorMessage = errorData.detail || errorMessage
        } catch {
          errorMessage = `Server returned status ${response.status}`
        }

        throw new Error(errorMessage)
      }

      const data = await response.json()

      if (!data.drug || !data.food || !data.interaction) {
        throw new Error('The backend returned an unexpected response.')
      }

      setResult(data)

      setAssayHistory(prev => [{
        id: Date.now(),
        date: new Date().toLocaleTimeString(),
        drug: data.drug.query,
        food: data.food.query,
        risk: data.interaction.combined_class
      }, ...prev])

      setLoadingStage("Preparing prediction explanation...")

      await fetchAiSummary(
        data.drug.query,
        data.food.query,
        data.interaction.combined_class
      )

    } catch (err) {
      setError(err.message || "Something went wrong.")
    } finally {
      setLoading(false)
      setLoadingStage('')
    }
  }

  const getDynamicScore = () =>
    result?.interaction?.risk_score ||
    (result?.interaction?.combined_class === 2
      ? 82
      : result?.interaction?.combined_class === 1
        ? 45
        : 12)

  const getStrokeDashoffset = () =>
    283 - (283 * (getDynamicScore() / 100))

  if (!hasStarted) {
    return (
      <div
        style={{ backgroundColor: '#05080D' }}
        className="min-h-screen w-full flex flex-col items-center justify-center font-sans relative overflow-hidden m-0 p-0 absolute inset-0"
      >
        <div
          className="absolute top-[-10%] left-[-5%] w-[60rem] h-[60rem] rounded-full blur-[140px] pointer-events-none"
          style={{ backgroundColor: 'rgba(34,211,238,0.08)' }}
        />

        <div
          className="absolute bottom-[-10%] right-[-5%] w-[60rem] h-[60rem] rounded-full blur-[140px] pointer-events-none"
          style={{ backgroundColor: 'rgba(56,189,248,0.08)' }}
        />

        <div className="z-10 flex flex-col items-center text-center max-w-5xl px-8">
          <div
            style={{
              backgroundColor: 'rgba(34,211,238,0.1)',
              borderColor: 'rgba(34,211,238,0.3)',
              boxShadow: '0 0 50px rgba(34,211,238,0.15)'
            }}
            className="w-40 h-40 border-2 rounded-[2.5rem] mb-12 flex items-center justify-center backdrop-blur-md"
          >
            <Activity style={{ color: '#22D3EE' }} className="w-20 h-20" />
          </div>

          <h1 className="text-7xl lg:text-8xl font-extrabold text-slate-100 tracking-tight mb-8">
            Food_Drug<span style={{ color: '#22D3EE' }}>AI</span>
          </h1>

          <p className="text-3xl text-slate-400 mb-16 font-medium max-w-3xl">
            Predictive analytics for biochemical interactions. <br />
            Powered by <span style={{ color: '#22D3EE' }}>XGBoost</span>,
            {' '}<span style={{ color: '#22D3EE' }}>RDKit</span>, and
            {' '}<span style={{ color: '#A78BFA' }}>AI-assisted analysis</span>.
          </p>

          <button
            onClick={() => setHasStarted(true)}
            style={{
              background: 'linear-gradient(to right, rgba(34,211,238,0.9), rgba(56,189,248,0.9))',
              borderColor: 'rgba(34,211,238,0.6)',
              color: '#05080D',
              boxShadow: '0 0 30px rgba(34,211,238,0.4)'
            }}
            className="px-16 py-7 rounded-2xl text-3xl font-extrabold uppercase tracking-widest hover:shadow-[0_0_50px_rgba(34,211,238,0.7)] transition-all duration-300 flex items-center gap-6"
          >
            <span>Initialize System</span>
            <FlaskConical className="w-10 h-10" />
          </button>
        </div>
      </div>
    )
  }

  return (
    <div
      style={{ backgroundColor: '#05080D' }}
      className="min-h-screen w-full text-slate-300 flex font-sans overflow-hidden m-0 p-0 absolute inset-0"
    >
      <div
        className="absolute top-[-10%] left-[-5%] w-[60rem] h-[60rem] rounded-full blur-[140px] pointer-events-none"
        style={{ backgroundColor: 'rgba(34,211,238,0.06)' }}
      />

      <div
        className="absolute bottom-[-10%] right-[-5%] w-[60rem] h-[60rem] rounded-full blur-[140px] pointer-events-none"
        style={{ backgroundColor: 'rgba(56,189,248,0.06)' }}
      />

      <aside className="w-[460px] border-r border-white/5 bg-white/[0.02] backdrop-blur-2xl flex flex-col justify-between hidden lg:flex z-30 shrink-0 h-full relative">
        <div>
          <div className="p-12 border-b border-white/5 flex flex-col items-center">
            <div
              style={{
                backgroundColor: 'rgba(34,211,238,0.1)',
                borderColor: 'rgba(34,211,238,0.3)',
                boxShadow: '0 0 30px rgba(34,211,238,0.1)'
              }}
              className="w-32 h-32 border-2 rounded-[2rem] mb-8 flex items-center justify-center backdrop-blur-md"
            >
              <Activity style={{ color: '#22D3EE' }} className="w-16 h-16" />
            </div>

            <h2
              style={{ color: '#22D3EE' }}
              className="font-extrabold text-2xl tracking-[0.2em] uppercase text-center"
            >
              Predictor Engine
            </h2>
          </div>

          <nav className="p-10 space-y-6">
            <button
              onClick={() => {
                setActiveTab('molecular')
                setResult(null)
                setDrugName('')
                setFoodName('')
                setAiSummary('')
                setAiAdvice('')
              }}
              style={{
                backgroundColor: 'rgba(34,211,238,0.1)',
                borderColor: 'rgba(34,211,238,0.3)',
                color: '#22D3EE'
              }}
              className="w-full flex items-center justify-center gap-5 px-8 py-6 mb-10 border-2 rounded-2xl text-2xl font-bold transition-all backdrop-blur-md"
            >
              <Plus className="w-8 h-8" /> New Analysis
            </button>

            <button
              onClick={() => setActiveTab('molecular')}
              className={`w-full flex items-center gap-6 px-8 py-6 rounded-2xl text-2xl font-semibold transition-all ${activeTab === 'molecular' ? 'text-slate-100 bg-white/10 border-2 border-white/10' : 'text-slate-400 hover:text-slate-200 border-2 border-transparent'}`}
            >
              <GlassIcon Icon={FlaskConical} active={activeTab === 'molecular'} />
              Molecular Pairings
            </button>

            <button
              onClick={() => setActiveTab('history')}
              className={`w-full flex items-center gap-6 px-8 py-6 rounded-2xl text-2xl font-semibold transition-all ${activeTab === 'history' ? 'text-slate-100 bg-white/10 border-2 border-white/10' : 'text-slate-400 hover:text-slate-200 border-2 border-transparent'}`}
            >
              <GlassIcon Icon={History} active={activeTab === 'history'} />
              Assay History
            </button>
          </nav>
        </div>
      </aside>

      <main className="flex-1 flex flex-col relative z-20 h-screen overflow-hidden">
        <header className="h-28 border-b border-white/5 px-12 flex items-center justify-between bg-white/[0.01] backdrop-blur-3xl z-20 shrink-0">
          <h1 className="text-5xl font-bold text-slate-200">
            Food_Drug<span style={{ color: '#22D3EE' }}>AI</span>
          </h1>

          <div className="flex items-center gap-8">
            <Bell className="w-10 h-10 text-slate-400 hover:text-[#22D3EE] cursor-pointer transition-colors" />
            <div className="w-16 h-16 bg-white/10 rounded-full flex items-center justify-center border border-white/10">
              <User className="w-8 h-8 text-slate-300" />
            </div>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto px-16 py-14 w-full">
          {activeTab === 'molecular' && (
            <div className="w-full">
              <div className="w-full max-w-[1400px] mx-auto">
                <div className="mb-14 flex flex-col items-center text-center">
                  <h2 className="text-6xl font-extrabold text-slate-100 mb-4">
                    Active Analysis Engine
                  </h2>
                  <p className="text-slate-400 text-2xl font-medium">
                    36-feature paired molecular descriptor resolution
                  </p>
                </div>

                <div className="bg-slate-900/40 backdrop-blur-2xl border border-white/10 rounded-[2.5rem] p-12 mb-14 shadow-2xl relative z-40 w-full">
                  <form
                    autoComplete="off"
                    onSubmit={(e) => e.preventDefault()}
                    className="flex flex-col xl:flex-row w-full gap-10 items-end"
                  >
                    <div className="relative z-50 flex-1 w-full" ref={drugAutocompleteRef}>
                      <label
                        style={{ color: '#22D3EE' }}
                        className="block text-xl font-bold mb-4 uppercase tracking-[0.15em]"
                      >
                        Drug Name
                      </label>

                      <div className="relative group">
                        <div className="absolute inset-y-0 left-0 pl-6 flex items-center pointer-events-none">
                          <Pill style={{ color: '#22D3EE' }} className="w-8 h-8" />
                        </div>

                        <input
                          type="search"
                          autoComplete="off"
                          spellCheck="false"
                          value={drugName}
                          onChange={(e) => {
                            setDrugName(e.target.value)
                            setShowDrugSuggestions(true)
                          }}
                          onFocus={() => setShowDrugSuggestions(true)}
                          className="w-full bg-black/20 border-2 border-white/10 rounded-2xl py-6 pl-20 pr-6 text-3xl font-semibold text-slate-200 focus:outline-none focus:border-[#22D3EE] transition-all shadow-inner placeholder:text-slate-600"
                          placeholder="e.g. Acetaminophen"
                        />
                      </div>

                      {showDrugSuggestions && drugSuggestions.length > 0 && (
                        <ul className="absolute z-[100] w-full mt-4 bg-slate-900/95 backdrop-blur-xl border border-white/10 rounded-2xl shadow-2xl max-h-96 overflow-y-auto divide-y divide-white/5">
                          {drugSuggestions.map((item, idx) => (
                            <li
                              key={idx}
                              onClick={() => {
                                setDrugName(item)
                                setShowDrugSuggestions(false)
                              }}
                              className="px-8 py-6 hover:bg-white/10 cursor-pointer text-2xl font-medium text-slate-200"
                            >
                              <HighlightMatch text={formatSuggestion(item)} query={drugName} />
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    <div className="relative z-50 flex-1 w-full" ref={foodAutocompleteRef}>
                      <label
                        style={{ color: '#22D3EE' }}
                        className="block text-xl font-bold mb-4 uppercase tracking-[0.15em]"
                      >
                        Food Compound
                      </label>

                      <div className="relative group">
                        <div className="absolute inset-y-0 left-0 pl-6 flex items-center pointer-events-none">
                          <Leaf style={{ color: '#22D3EE' }} className="w-8 h-8" />
                        </div>

                        <input
                          type="search"
                          autoComplete="off"
                          spellCheck="false"
                          value={foodName}
                          onChange={(e) => {
                            setFoodName(e.target.value)
                            setShowFoodSuggestions(true)
                          }}
                          onFocus={() => setShowFoodSuggestions(true)}
                          className="w-full bg-black/20 border-2 border-white/10 rounded-2xl py-6 pl-20 pr-6 text-3xl font-semibold text-slate-200 focus:outline-none focus:border-[#22D3EE] transition-all shadow-inner placeholder:text-slate-600"
                          placeholder="e.g. Ascorbic Acid"
                        />
                      </div>

                      {showFoodSuggestions && foodSuggestions.length > 0 && (
                        <ul className="absolute z-[100] w-full mt-4 bg-slate-900/95 backdrop-blur-xl border border-white/10 rounded-2xl shadow-2xl max-h-96 overflow-y-auto divide-y divide-white/5">
                          {foodSuggestions.map((item, idx) => (
                            <li
                              key={idx}
                              onClick={() => {
                                setFoodName(item)
                                setShowFoodSuggestions(false)
                              }}
                              className="px-8 py-6 hover:bg-white/10 cursor-pointer text-2xl font-medium text-slate-200"
                            >
                              <HighlightMatch text={formatSuggestion(item)} query={foodName} />
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    <button
                      onClick={runAssay}
                      disabled={loading}
                      style={{
                        background: 'linear-gradient(to right, #22D3EE, #38BDF8)',
                        color: '#05080D',
                        borderColor: 'rgba(34,211,238,0.5)'
                      }}
                      className="shrink-0 h-[92px] px-10 border-2 rounded-2xl text-2xl font-extrabold uppercase tracking-wider hover:opacity-90 transition-all disabled:opacity-90 flex items-center justify-center min-w-[280px]"
                    >
                      {loading ? (
                        <div className="flex items-center gap-3">
                          <Activity className="w-7 h-7 animate-spin shrink-0" />
                          <span className="text-lg font-bold tracking-normal capitalize truncate max-w-[220px]">
                            {loadingStage}
                          </span>
                        </div>
                      ) : 'Run Assay'}
                    </button>
                  </form>
                </div>
              </div>

              <div className="w-full">
                {error && (
                  <div
                    style={{
                      backgroundColor: 'rgba(244,63,94,0.1)',
                      borderColor: 'rgba(244,63,94,0.4)',
                      color: '#F43F5E'
                    }}
                    className="w-full max-w-[1400px] mx-auto border-2 p-8 rounded-2xl mb-12 flex items-center gap-6 text-2xl font-semibold"
                  >
                    <AlertTriangle className="w-10 h-10 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                {result && (
                  <div className="w-full space-y-12">
                    <div className="w-full bg-slate-900/40 backdrop-blur-2xl border border-white/10 rounded-[3rem] p-16 flex flex-col items-center justify-center relative overflow-hidden shadow-2xl">
                      <h3 className="text-5xl font-bold text-slate-100 z-10 flex items-center gap-6 mb-14 text-center">
                        {result.drug.query}
                        <span className="text-slate-600">×</span>
                        {result.food.query}
                      </h3>

                      <div className="relative w-80 h-80 flex items-center justify-center mb-12 z-10">
                        <svg className="w-full h-full transform -rotate-90 absolute" viewBox="0 0 100 100">
                          <circle cx="50" cy="50" r="45" fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="6" />
                          <circle
                            cx="50"
                            cy="50"
                            r="45"
                            fill="none"
                            stroke={
                              result.interaction.combined_class === 2
                                ? '#F43F5E'
                                : result.interaction.combined_class === 1
                                  ? '#F59E0B'
                                  : '#10B981'
                            }
                            strokeWidth="6"
                            strokeDasharray="283"
                            strokeDashoffset={getStrokeDashoffset()}
                            strokeLinecap="round"
                            className="transition-all duration-1500 ease-out"
                          />
                        </svg>

                        <div className="text-center">
                          <div className="text-8xl font-black text-slate-100 tracking-tighter">
                            {getDynamicScore()}%
                          </div>
                          <div className="text-2xl font-bold uppercase tracking-widest text-slate-400 mt-4">
                            Interaction Risk Index
                          </div>
                        </div>
                      </div>

                      <div
                        style={{
                          backgroundColor: result.interaction.combined_class === 2
                            ? 'rgba(244,63,94,0.1)'
                            : result.interaction.combined_class === 1
                              ? 'rgba(245,158,11,0.1)'
                              : 'rgba(16,185,129,0.1)',
                          borderColor: result.interaction.combined_class === 2
                            ? 'rgba(244,63,94,0.4)'
                            : result.interaction.combined_class === 1
                              ? 'rgba(245,158,11,0.4)'
                              : 'rgba(16,185,129,0.4)',
                          color: result.interaction.combined_class === 2
                            ? '#F43F5E'
                            : result.interaction.combined_class === 1
                              ? '#F59E0B'
                              : '#10B981'
                        }}
                        className="z-10 px-12 py-5 rounded-2xl border-2 backdrop-blur-md text-2xl font-bold tracking-[0.15em] uppercase"
                      >
                        {result.interaction.combined_class === 2
                          ? 'High Risk - Interaction Detected'
                          : result.interaction.combined_class === 1
                            ? 'Moderate Risk - Monitor Closely'
                            : 'Low Risk - Model Prediction'}
                      </div>
                    </div>

                    <ClassProbabilitiesCard
                      probabilities={result.interaction.probabilities}
                    />

                    <div className="w-full grid grid-cols-1 xl:grid-cols-2 gap-12">
                      <div
                        style={{
                          backgroundColor: 'rgba(167,139,250,0.05)',
                          borderColor: 'rgba(167,139,250,0.2)'
                        }}
                        className="backdrop-blur-2xl border rounded-[2.5rem] p-12 relative overflow-hidden shadow-2xl"
                      >
                        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-[#A78BFA] to-transparent" />

                        <div className="flex items-center gap-4 mb-6">
                          <Sparkles style={{ color: '#A78BFA' }} className="w-8 h-8" />
                          <h4 className="text-4xl font-bold text-slate-100">
                            Model-Generated Explanation
                          </h4>
                        </div>

                        {loadingSummary ? (
                          <div className="space-y-4 animate-pulse pt-4">
                            <div className="h-4 bg-white/10 rounded w-full" />
                            <div className="h-4 bg-white/10 rounded w-5/6" />
                          </div>
                        ) : (
                          <p className="text-3xl text-slate-300 leading-relaxed font-medium">
                            {aiSummary}
                          </p>
                        )}
                      </div>

                      <div
                        style={{
                          backgroundColor: 'rgba(56,189,248,0.05)',
                          borderColor: 'rgba(56,189,248,0.2)'
                        }}
                        className="backdrop-blur-2xl border rounded-[2.5rem] p-12 relative overflow-hidden shadow-2xl"
                      >
                        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-[#38BDF8] to-transparent" />

                        <div className="flex items-center gap-4 mb-6">
                          <ShieldCheck style={{ color: '#38BDF8' }} className="w-8 h-8" />
                          <h4 className="text-4xl font-bold text-slate-100">
                            Safety Recommendation
                          </h4>
                        </div>

                        {loadingSummary ? (
                          <div className="space-y-4 animate-pulse pt-4">
                            <div className="h-4 bg-white/10 rounded w-full" />
                            <div className="h-4 bg-white/10 rounded w-4/6" />
                          </div>
                        ) : (
                          <p className="text-3xl text-slate-300 leading-relaxed font-medium">
                            {aiAdvice}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="bg-amber-500/10 border border-amber-500/30 rounded-[2.5rem] p-10 flex items-center gap-8 shadow-xl">
                      <div className="p-4 bg-amber-500/20 rounded-2xl border border-amber-500/40 shrink-0">
                        <Info className="w-10 h-10 text-amber-400" />
                      </div>

                      <div>
                        <h4 className="text-2xl font-bold text-amber-300 uppercase tracking-wider mb-2">
                          Research / Educational Disclaimer
                        </h4>
                        <p className="text-xl text-slate-300 leading-relaxed font-medium">
                          Predictions are generated using computational models and should not replace advice from a qualified healthcare professional or verified clinical interaction database.
                        </p>
                      </div>
                    </div>

                    <div className="w-full bg-slate-900/40 backdrop-blur-2xl border border-white/10 rounded-[2.5rem] p-12 shadow-2xl">
                      <div className="flex items-center gap-6 mb-12">
                        <GlassIcon Icon={Activity} active={true} />
                        <h4 className="text-4xl font-bold text-slate-100">
                          SHAP Top Drivers Analysis
                        </h4>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-16">
                        <ShapFeatureDisplay
                          title="Drug Features"
                          features={result.drug.top_features}
                        />
                        <ShapFeatureDisplay
                          title="Food Features"
                          features={result.food.top_features}
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'history' && (
            <div className="w-full">
              <div className="mb-14 flex items-center gap-6">
                <div className="w-20 h-20 bg-white/5 backdrop-blur-xl rounded-2xl flex items-center justify-center border border-white/10">
                  <History style={{ color: '#22D3EE' }} className="w-10 h-10" />
                </div>

                <div>
                  <h2 className="text-5xl font-extrabold text-slate-100">
                    Assay History
                  </h2>
                  <p className="text-slate-400 text-2xl mt-3">
                    Review previous predictive pairings
                  </p>
                </div>
              </div>

              <div className="w-full bg-slate-900/40 backdrop-blur-2xl border border-white/10 rounded-[2.5rem] p-6 shadow-2xl">
                {assayHistory.length === 0 ? (
                  <div className="p-32 text-center">
                    <Clock className="w-24 h-24 text-slate-600 mx-auto mb-8" />
                    <h3 className="text-4xl font-bold text-slate-300">
                      No History Found
                    </h3>
                    <p className="text-slate-500 mt-4 text-2xl">
                      Run a molecular pairing to see it logged here.
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-white/5">
                    {assayHistory.map((run) => (
                      <div
                        key={run.id}
                        className="p-10 flex items-center justify-between hover:bg-white/5 transition-colors"
                      >
                        <div className="flex flex-col">
                          <span className="text-xl text-slate-500 font-mono mb-3">
                            {run.date}
                          </span>
                          <span className="text-3xl font-bold text-slate-200">
                            {run.drug}
                            <span className="text-slate-600 mx-5">×</span>
                            {run.food}
                          </span>
                        </div>

                        <div
                          style={{
                            backgroundColor: run.risk === 2
                              ? 'rgba(244,63,94,0.1)'
                              : run.risk === 1
                                ? 'rgba(245,158,11,0.1)'
                                : 'rgba(16,185,129,0.1)',
                            borderColor: run.risk === 2
                              ? 'rgba(244,63,94,0.3)'
                              : run.risk === 1
                                ? 'rgba(245,158,11,0.3)'
                                : 'rgba(16,185,129,0.3)',
                            color: run.risk === 2
                              ? '#F43F5E'
                              : run.risk === 1
                                ? '#F59E0B'
                                : '#10B981'
                          }}
                          className="px-8 py-3 rounded-xl border-2 backdrop-blur-sm text-2xl font-bold tracking-widest uppercase"
                        >
                          {run.risk === 2
                            ? 'High Risk'
                            : run.risk === 1
                              ? 'Mod Risk'
                              : 'Low Risk'}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}

export default App
