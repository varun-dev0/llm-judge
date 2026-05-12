import { useState } from 'react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, Legend } from 'recharts'
import { TrendingUp, AlertTriangle, CheckCircle, Layers, ChevronDown, ChevronRight } from 'lucide-react'

const COLORS = ['#3b82f6', '#22c55e', '#eab308', '#ef4444', '#8b5cf6', '#f97316', '#06b6d4']

export default function ResultsTable({ results }) {
  const {
    results: evaluations,
    summary,
    total_cases,
    total_evaluations,
    successful,
    failed,
    average_score,
    rubrics_evaluated,
    rubric_summaries,
  } = results

  const isMultiRubric = rubrics_evaluated && rubrics_evaluated.length > 1

  const chartData = isMultiRubric
    ? rubrics_evaluated.map((rubric, idx) => ({
        name: rubric.replace(/_/g, ' '),
        score: rubric_summaries?.[rubric]?.average_score || 0,
        color: COLORS[idx % COLORS.length],
      }))
    : evaluations
        .filter((r) => r.status === 'success')
        .map((r) => ({
          name: `#${r.test_case_id}`,
          score: r.score,
        }))

  const getBarColor = (score) => {
    const max = Math.max(...chartData.map((d) => d.score), 5)
    const pct = (score / max) * 100
    if (pct >= 80) return '#22c55e'
    if (pct >= 60) return '#eab308'
    return '#ef4444'
  }

  return (
    <div className="space-y-6 mt-6">
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="card text-center">
          <p className="text-2xl font-bold text-primary-600">{total_cases}</p>
          <p className="text-sm text-gray-500">Test Cases</p>
        </div>
        <div className="card text-center">
          <p className="text-2xl font-bold text-green-600">{successful}</p>
          <p className="text-sm text-gray-500">Successful</p>
        </div>
        <div className="card text-center">
          <p className="text-2xl font-bold text-red-600">{failed}</p>
          <p className="text-sm text-gray-500">Failed</p>
        </div>
        <div className="card text-center">
          <p className="text-2xl font-bold text-amber-600">{average_score ?? 'N/A'}</p>
          <p className="text-sm text-gray-500">Avg Score</p>
        </div>
      </div>

      {isMultiRubric && rubric_summaries && (
        <div className="card">
          <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <Layers className="h-5 w-5 text-primary-600" />
            Per-Rubric Scores
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {rubrics_evaluated.map((rubric, idx) => {
              const s = rubric_summaries[rubric]
              return (
                <div key={rubric} className="p-3 bg-gray-50 rounded-lg border border-gray-100 text-center">
                  <div className="w-3 h-3 rounded-full mx-auto mb-1" style={{ backgroundColor: COLORS[idx % COLORS.length] }} />
                  <p className="text-xs text-gray-500 capitalize font-medium">{rubric.replace(/_/g, ' ')}</p>
                  <p className={`text-2xl font-bold ${
                    s?.average_score >= 4 ? 'text-green-600' :
                    s?.average_score >= 3 ? 'text-yellow-600' : 'text-red-600'
                  }`}>
                    {s?.average_score ?? 'N/A'}
                  </p>
                  <p className="text-xs text-gray-400">
                    min: {s?.min_score ?? '-'} / max: {s?.max_score ?? '-'}
                  </p>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {chartData.length > 0 && (
        <div className="card">
          <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-primary-600" />
            {isMultiRubric ? 'Average Score per Rubric' : 'Score Distribution'}
          </h3>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis domain={[0, 'auto']} />
              <Tooltip />
              <Bar dataKey="score" radius={[4, 4, 0, 0]}>
                {chartData.map((entry, index) => (
                  <Cell key={index} fill={isMultiRubric ? COLORS[index % COLORS.length] : getBarColor(entry.score)} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      <DetailedResults evaluations={evaluations} isMultiRubric={isMultiRubric} />
    </div>
  )
}

function DetailedResults({ evaluations, isMultiRubric }) {
  const [expandedRows, setExpandedRows] = useState(new Set())

  const toggleRow = (index) => {
    setExpandedRows((prev) => {
      const next = new Set(prev)
      if (next.has(index)) {
        next.delete(index)
      } else {
        next.add(index)
      }
      return next
    })
  }

  const expandAll = () => {
    setExpandedRows(new Set(evaluations.map((_, i) => i)))
  }

  const collapseAll = () => {
    setExpandedRows(new Set())
  }

  return (
    <div className="card">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold text-gray-900">Detailed Results</h3>
        <div className="flex gap-2">
          <button onClick={expandAll} className="text-xs text-primary-600 hover:text-primary-700 font-medium">
            Expand All
          </button>
          <span className="text-gray-300">|</span>
          <button onClick={collapseAll} className="text-xs text-gray-500 hover:text-gray-700 font-medium">
            Collapse All
          </button>
        </div>
      </div>

      <div className="space-y-2">
        {evaluations.map((r, i) => {
          const isExpanded = expandedRows.has(i)
          return (
            <div key={i} className="border border-gray-200 rounded-lg overflow-hidden">
              <button
                onClick={() => toggleRow(i)}
                className="w-full flex items-center gap-3 px-4 py-3 hover:bg-gray-50 transition-colors text-left"
              >
                {isExpanded
                  ? <ChevronDown className="h-4 w-4 text-gray-400 flex-shrink-0" />
                  : <ChevronRight className="h-4 w-4 text-gray-400 flex-shrink-0" />
                }
                <span className="font-mono text-sm text-gray-500 w-8">#{r.test_case_id}</span>
                {isMultiRubric && (
                  <span className="capitalize text-xs bg-gray-100 px-2 py-0.5 rounded-full text-gray-600">
                    {(r.rubric || '').replace(/_/g, ' ')}
                  </span>
                )}
                <span className={`font-bold text-sm ${
                  r.score >= 4 ? 'text-green-600' : r.score >= 3 ? 'text-yellow-600' : 'text-red-600'
                }`}>
                  {r.score ?? '-'}/5
                </span>
                {r.status === 'success' ? (
                  <span className="flex items-center gap-1 text-xs text-green-600">
                    <CheckCircle className="h-3 w-3" /> Pass
                  </span>
                ) : (
                  <span className="flex items-center gap-1 text-xs text-red-600">
                    <AlertTriangle className="h-3 w-3" /> Error
                  </span>
                )}
                <span className="text-sm text-gray-500 truncate ml-auto max-w-[40%]">
                  {r.reasoning}
                </span>
              </button>

              {isExpanded && (
                <div className="px-4 pb-4 pt-1 border-t border-gray-100 bg-gray-50 space-y-3">
                  <div>
                    <h4 className="text-xs font-semibold text-gray-500 uppercase mb-1">Reasoning</h4>
                    <p className="text-sm text-gray-700 leading-relaxed">{r.reasoning}</p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {r.strengths?.length > 0 && (
                      <div>
                        <h4 className="text-xs font-semibold text-green-700 uppercase mb-1">Strengths</h4>
                        <ul className="space-y-1">
                          {r.strengths.map((s, si) => (
                            <li key={si} className="text-sm text-gray-600 flex items-start gap-1.5">
                              <span className="text-green-500 font-bold">+</span> {s}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {r.weaknesses?.length > 0 && (
                      <div>
                        <h4 className="text-xs font-semibold text-red-700 uppercase mb-1">Weaknesses</h4>
                        <ul className="space-y-1">
                          {r.weaknesses.map((w, wi) => (
                            <li key={wi} className="text-sm text-gray-600 flex items-start gap-1.5">
                              <span className="text-red-500 font-bold">-</span> {w}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>

                  {r.error && (
                    <div className="text-sm text-red-600 bg-red-50 p-2 rounded">
                      Error: {r.error}
                    </div>
                  )}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
