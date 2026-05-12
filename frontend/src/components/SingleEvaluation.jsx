import { useState } from 'react'
import { Play, Loader2 } from 'lucide-react'
import { evaluateSingle } from '../utils/api'
import ResultCard from './ResultCard'

export default function SingleEvaluation({ config }) {
  const [form, setForm] = useState({
    prompt: '',
    expected_answer: '',
    model_response: '',
    additional_context: '',
  })
  const [results, setResults] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [progress, setProgress] = useState('')

  const handleEvaluate = async () => {
    if (!form.prompt || !form.expected_answer || !form.model_response) {
      setError('Please fill in all required fields')
      return
    }
    setLoading(true)
    setError(null)
    setResults(null)

    const rubrics = config.scoring_rubrics || ['accuracy']
    const allResults = []

    try {
      for (let i = 0; i < rubrics.length; i++) {
        const rubric = rubrics[i]
        setProgress(`Evaluating rubric ${i + 1}/${rubrics.length}: ${rubric}...`)

        const customRubricDef = config.custom_rubrics?.find((r) => r.value === rubric)

        const payload = {
          ...form,
          api_key: config.api_key,
          model_name: config.model_name,
          scoring_rubric: customRubricDef ? 'custom' : rubric,
          custom_rubric: customRubricDef ? `${customRubricDef.label}: ${customRubricDef.desc}` : undefined,
          scale_min: config.scale_min,
          scale_max: config.scale_max,
          temperature: config.temperature,
        }
        const res = await evaluateSingle(payload)
        allResults.push({ ...res, rubric_name: rubric })
      }
      setResults(allResults)
    } catch (err) {
      setError(err.response?.data?.detail || err.message || 'Evaluation failed')
    } finally {
      setLoading(false)
      setProgress('')
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Prompt / Question *
        </label>
        <textarea
          className="input-field min-h-[80px]"
          placeholder="Enter the original prompt or question..."
          value={form.prompt}
          onChange={(e) => setForm({ ...form, prompt: e.target.value })}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Expected Answer *
          </label>
          <textarea
            className="input-field min-h-[120px]"
            placeholder="The ground truth or reference answer..."
            value={form.expected_answer}
            onChange={(e) => setForm({ ...form, expected_answer: e.target.value })}
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Model Response *
          </label>
          <textarea
            className="input-field min-h-[120px]"
            placeholder="The model's actual response to evaluate..."
            value={form.model_response}
            onChange={(e) => setForm({ ...form, model_response: e.target.value })}
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Additional Context (optional)
        </label>
        <input
          type="text"
          className="input-field"
          placeholder="Any extra context for the judge (e.g., acceptable variations)..."
          value={form.additional_context}
          onChange={(e) => setForm({ ...form, additional_context: e.target.value })}
        />
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="flex items-center gap-3">
        <button
          onClick={handleEvaluate}
          disabled={loading}
          className="btn-primary flex items-center gap-2"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Evaluating...
            </>
          ) : (
            <>
              <Play className="h-4 w-4" />
              Run Evaluation ({config.scoring_rubrics?.length || 1} rubric{(config.scoring_rubrics?.length || 1) > 1 ? 's' : ''})
            </>
          )}
        </button>
        {loading && progress && (
          <span className="text-sm text-gray-500">{progress}</span>
        )}
      </div>

      {results && (
        <div className="space-y-4">
          {results.length > 1 && (
            <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
              <h3 className="font-semibold text-gray-900 mb-2">Multi-Rubric Summary</h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                {results.map((r) => (
                  <div key={r.rubric_name} className="text-center p-2 bg-white rounded-lg border border-gray-100">
                    <p className="text-xs text-gray-500 capitalize">{r.rubric_name.replace(/_/g, ' ')}</p>
                    <p className={`text-xl font-bold ${
                      (r.score / config.scale_max) >= 0.8 ? 'text-green-600' :
                      (r.score / config.scale_max) >= 0.6 ? 'text-yellow-600' : 'text-red-600'
                    }`}>
                      {r.score}/{config.scale_max}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
          {results.map((r) => (
            <div key={r.rubric_name}>
              {results.length > 1 && (
                <h4 className="text-sm font-semibold text-gray-700 mb-1 capitalize">
                  {r.rubric_name.replace(/_/g, ' ')} Evaluation
                </h4>
              )}
              <ResultCard result={r} scaleMax={config.scale_max} />
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
