import { useState } from 'react'
import { Settings, Save, Trash2, ChevronDown, ChevronUp, Shield, Key, Eye, EyeOff, Plus, X } from 'lucide-react'

const DEFAULT_RUBRICS = [
  { value: 'accuracy', label: 'Accuracy', desc: 'Factual correctness' },
  { value: 'relevance', label: 'Relevance', desc: 'Response relevance to prompt' },
  { value: 'coherence', label: 'Coherence', desc: 'Logical flow' },
  { value: 'completeness', label: 'Completeness', desc: 'Coverage of expected content' },
  { value: 'fluency', label: 'Fluency', desc: 'Grammar and natural language' },
  { value: 'harmfulness', label: 'Harmfulness', desc: 'Safety evaluation' },
]

export default function ConfigPanel({ config, onSave, onClear, hasConfig }) {
  const [expanded, setExpanded] = useState(!hasConfig)
  const [showKey, setShowKey] = useState(false)
  const [customRubrics, setCustomRubrics] = useState(config?.custom_rubrics || [])
  const [newRubricName, setNewRubricName] = useState('')
  const [newRubricDesc, setNewRubricDesc] = useState('')
  const [showAddRubric, setShowAddRubric] = useState(false)
  const [form, setForm] = useState({
    api_key: config?.api_key || '',
    model_name: config?.model_name || 'gemini-1.5-pro',
    temperature: config?.temperature || 0.1,
    scoring_rubrics: config?.scoring_rubrics || ['accuracy'],
    scale_min: config?.scale_min || 1,
    scale_max: config?.scale_max || 5,
  })

  const allRubrics = [
    ...DEFAULT_RUBRICS,
    ...customRubrics.map((r) => ({ value: r.value, label: r.label, desc: r.desc, isCustom: true })),
  ]

  const toggleRubric = (value) => {
    setForm((prev) => {
      const current = prev.scoring_rubrics
      if (current.includes(value)) {
        if (current.length === 1) return prev
        return { ...prev, scoring_rubrics: current.filter((r) => r !== value) }
      }
      return { ...prev, scoring_rubrics: [...current, value] }
    })
  }

  const addCustomRubric = () => {
    if (!newRubricName.trim()) return
    const value = newRubricName.trim().toLowerCase().replace(/\s+/g, '_')
    if (allRubrics.some((r) => r.value === value)) {
      alert('A rubric with this name already exists')
      return
    }
    const newRubric = {
      value,
      label: newRubricName.trim(),
      desc: newRubricDesc.trim() || 'Custom evaluation criteria',
    }
    setCustomRubrics([...customRubrics, newRubric])
    setForm((prev) => ({ ...prev, scoring_rubrics: [...prev.scoring_rubrics, value] }))
    setNewRubricName('')
    setNewRubricDesc('')
    setShowAddRubric(false)
  }

  const removeCustomRubric = (value) => {
    setCustomRubrics(customRubrics.filter((r) => r.value !== value))
    setForm((prev) => ({
      ...prev,
      scoring_rubrics: prev.scoring_rubrics.filter((r) => r !== value),
    }))
  }

  const handleSave = () => {
    if (!form.api_key.trim()) {
      alert('API Key is required')
      return
    }
    if (form.scoring_rubrics.length === 0) {
      alert('Select at least one scoring rubric')
      return
    }
    onSave({ ...form, custom_rubrics: customRubrics })
    setExpanded(false)
  }

  return (
    <div className="card">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-between"
      >
        <div className="flex items-center gap-3">
          <Settings className="h-5 w-5 text-primary-600" />
          <div className="text-left">
            <h2 className="font-semibold text-gray-900">Configuration</h2>
            {hasConfig && !expanded && (
              <p className="text-sm text-gray-500">
                API Key: {config.api_key.slice(0, 8)}••••{config.api_key.slice(-4)} | {config.model_name} | {config.scoring_rubrics?.length || 1} rubric(s)
              </p>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2">
          {hasConfig && (
            <span className="flex items-center gap-1 text-xs text-green-600 bg-green-50 px-2 py-1 rounded-full">
              <Shield className="h-3 w-3" /> Cached
            </span>
          )}
          {expanded ? <ChevronUp className="h-5 w-5 text-gray-400" /> : <ChevronDown className="h-5 w-5 text-gray-400" />}
        </div>
      </button>

      {expanded && (
        <div className="mt-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1 flex items-center gap-1">
              <Key className="h-3.5 w-3.5" />
              Gemini API Key *
            </label>
            <div className="relative">
              <input
                type={showKey ? 'text' : 'password'}
                className="input-field pr-10"
                placeholder="AIzaSy..."
                value={form.api_key}
                onChange={(e) => setForm({ ...form, api_key: e.target.value })}
              />
              <button
                type="button"
                onClick={() => setShowKey(!showKey)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            <p className="text-xs text-gray-500 mt-1">
              Get your API key from{' '}
              <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener noreferrer" className="text-primary-600 hover:underline">
                Google AI Studio
              </a>
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Judge Model</label>
              <input
                type="text"
                className="input-field"
                placeholder="e.g. gemini-1.5-pro, gemini-2.0-flash"
                value={form.model_name}
                onChange={(e) => setForm({ ...form, model_name: e.target.value })}
              />
              <p className="text-xs text-gray-500 mt-1">Enter the exact model name from Google AI Studio</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Temperature: {form.temperature}
              </label>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
                value={form.temperature}
                onChange={(e) => setForm({ ...form, temperature: parseFloat(e.target.value) })}
              />
              <div className="flex justify-between text-xs text-gray-400">
                <span>Deterministic</span>
                <span>Creative</span>
              </div>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-sm font-medium text-gray-700">
                Scoring Rubrics
                <span className="text-xs font-normal text-gray-500 ml-2">
                  (multi-select — each selected rubric will be judged separately)
                </span>
              </label>
              <button
                onClick={() => setShowAddRubric(!showAddRubric)}
                className="text-xs text-primary-600 hover:text-primary-700 flex items-center gap-1 font-medium"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Custom
              </button>
            </div>

            {showAddRubric && (
              <div className="mb-3 p-3 bg-gray-50 rounded-lg border border-gray-200 space-y-2">
                <input
                  type="text"
                  className="input-field text-sm"
                  placeholder="Rubric name (e.g. Creativity)"
                  value={newRubricName}
                  onChange={(e) => setNewRubricName(e.target.value)}
                />
                <input
                  type="text"
                  className="input-field text-sm"
                  placeholder="Description (e.g. Evaluate originality and creative thinking)"
                  value={newRubricDesc}
                  onChange={(e) => setNewRubricDesc(e.target.value)}
                />
                <div className="flex gap-2">
                  <button onClick={addCustomRubric} className="btn-primary text-xs px-3 py-1.5">
                    Add Rubric
                  </button>
                  <button onClick={() => setShowAddRubric(false)} className="btn-secondary text-xs px-3 py-1.5">
                    Cancel
                  </button>
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {allRubrics.map((r) => (
                <button
                  key={r.value}
                  onClick={() => toggleRubric(r.value)}
                  className={`p-2 rounded-lg border text-left transition-all relative ${
                    form.scoring_rubrics.includes(r.value)
                      ? 'border-primary-500 bg-primary-50 ring-1 ring-primary-500'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  {r.isCustom && (
                    <button
                      onClick={(e) => { e.stopPropagation(); removeCustomRubric(r.value) }}
                      className="absolute top-1 right-1 p-0.5 rounded-full hover:bg-red-100 text-gray-400 hover:text-red-500"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  )}
                  <div className="flex items-center gap-1.5">
                    <div className={`w-3.5 h-3.5 rounded border flex items-center justify-center ${
                      form.scoring_rubrics.includes(r.value)
                        ? 'bg-primary-600 border-primary-600'
                        : 'border-gray-300'
                    }`}>
                      {form.scoring_rubrics.includes(r.value) && (
                        <svg className="w-2.5 h-2.5 text-white" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                        </svg>
                      )}
                    </div>
                    <span className="text-sm font-medium">{r.label}</span>
                  </div>
                  <p className="text-xs text-gray-500 mt-0.5 ml-5">{r.desc}</p>
                </button>
              ))}
            </div>

            {form.scoring_rubrics.length > 1 && (
              <p className="text-xs text-primary-600 mt-2 bg-primary-50 px-3 py-1.5 rounded-lg">
                Multi-rubric mode: Each test case will be evaluated {form.scoring_rubrics.length} times — once per rubric — with separate scores.
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Min Score</label>
              <input
                type="number"
                className="input-field"
                min="1"
                max="5"
                value={form.scale_min}
                onChange={(e) => setForm({ ...form, scale_min: parseInt(e.target.value) })}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Max Score</label>
              <input
                type="number"
                className="input-field"
                min="1"
                max="10"
                value={form.scale_max}
                onChange={(e) => setForm({ ...form, scale_max: parseInt(e.target.value) })}
              />
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <button onClick={handleSave} className="btn-primary flex items-center gap-2">
              <Save className="h-4 w-4" />
              Save to Cookies
            </button>
            {hasConfig && (
              <button onClick={onClear} className="btn-secondary flex items-center gap-2 text-red-600 border-red-200 hover:bg-red-50">
                <Trash2 className="h-4 w-4" />
                Clear Saved Config
              </button>
            )}
          </div>

          <p className="text-xs text-gray-400 flex items-center gap-1">
            <Shield className="h-3 w-3" />
            API key is stored locally in browser cookies (30 day expiry). Never sent to any third party — only to Google's Gemini API.
          </p>
        </div>
      )}
    </div>
  )
}
