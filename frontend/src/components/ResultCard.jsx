import { CheckCircle, XCircle, AlertCircle } from 'lucide-react'

export default function ResultCard({ result, scaleMax = 5 }) {
  const score = result.score
  const percentage = score ? (score / scaleMax) * 100 : 0

  const getScoreColor = () => {
    if (percentage >= 80) return 'text-green-600 bg-green-50 border-green-200'
    if (percentage >= 60) return 'text-yellow-600 bg-yellow-50 border-yellow-200'
    return 'text-red-600 bg-red-50 border-red-200'
  }

  const getBarColor = () => {
    if (percentage >= 80) return 'bg-green-500'
    if (percentage >= 60) return 'bg-yellow-500'
    return 'bg-red-500'
  }

  return (
    <div className="card mt-4 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-gray-900">Evaluation Result</h3>
        <div className={`px-4 py-2 rounded-lg border font-bold text-lg ${getScoreColor()}`}>
          {score ?? 'N/A'} / {scaleMax}
        </div>
      </div>

      <div className="w-full bg-gray-200 rounded-full h-3">
        <div
          className={`h-3 rounded-full transition-all duration-500 ${getBarColor()}`}
          style={{ width: `${percentage}%` }}
        />
      </div>

      <div>
        <h4 className="text-sm font-medium text-gray-700 mb-1">Reasoning</h4>
        <p className="text-sm text-gray-600 bg-gray-50 p-3 rounded-lg">{result.reasoning}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {result.strengths?.length > 0 && (
          <div>
            <h4 className="text-sm font-medium text-green-700 mb-2 flex items-center gap-1">
              <CheckCircle className="h-4 w-4" /> Strengths
            </h4>
            <ul className="space-y-1">
              {result.strengths.map((s, i) => (
                <li key={i} className="text-sm text-gray-600 flex items-start gap-2">
                  <span className="text-green-500 mt-1">+</span> {s}
                </li>
              ))}
            </ul>
          </div>
        )}

        {result.weaknesses?.length > 0 && (
          <div>
            <h4 className="text-sm font-medium text-red-700 mb-2 flex items-center gap-1">
              <XCircle className="h-4 w-4" /> Weaknesses
            </h4>
            <ul className="space-y-1">
              {result.weaknesses.map((w, i) => (
                <li key={i} className="text-sm text-gray-600 flex items-start gap-2">
                  <span className="text-red-500 mt-1">-</span> {w}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {result.status === 'error' && (
        <div className="flex items-center gap-2 text-sm text-amber-700 bg-amber-50 p-3 rounded-lg">
          <AlertCircle className="h-4 w-4" />
          {result.error || 'An error occurred during evaluation'}
        </div>
      )}
    </div>
  )
}
