import { useState, useRef } from 'react'
import { Upload, Download, FileSpreadsheet, Loader2, Play, X } from 'lucide-react'
import { evaluateBatch, evaluateBatchDownload, downloadTemplate } from '../utils/api'
import ResultsTable from './ResultsTable'

export default function BatchEvaluation({ config }) {
  const [file, setFile] = useState(null)
  const [results, setResults] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const fileInputRef = useRef(null)

  const handleFileSelect = (e) => {
    const selected = e.target.files[0]
    if (selected && (selected.name.endsWith('.xlsx') || selected.name.endsWith('.xls'))) {
      setFile(selected)
      setError(null)
    } else {
      setError('Please select a valid .xlsx file')
    }
  }

  const handleDrop = (e) => {
    e.preventDefault()
    const dropped = e.dataTransfer.files[0]
    if (dropped && (dropped.name.endsWith('.xlsx') || dropped.name.endsWith('.xls'))) {
      setFile(dropped)
      setError(null)
    } else {
      setError('Please drop a valid .xlsx file')
    }
  }

  const handleEvaluate = async () => {
    if (!file) return
    setLoading(true)
    setError(null)
    setResults(null)

    try {
      const data = await evaluateBatch(file, config)
      setResults(data)
    } catch (err) {
      setError(err.response?.data?.detail || err.message || 'Batch evaluation failed')
    } finally {
      setLoading(false)
    }
  }

  const handleDownloadResults = async () => {
    if (!file) return
    setLoading(true)
    setError(null)

    try {
      await evaluateBatchDownload(file, config)
    } catch (err) {
      setError(err.response?.data?.detail || err.message || 'Download failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-3">
        <button onClick={downloadTemplate} className="btn-secondary flex items-center gap-2">
          <Download className="h-4 w-4" />
          Download Template
        </button>
      </div>

      <div
        onDrop={handleDrop}
        onDragOver={(e) => e.preventDefault()}
        onClick={() => fileInputRef.current?.click()}
        className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all ${
          file ? 'border-primary-400 bg-primary-50' : 'border-gray-300 hover:border-primary-400 hover:bg-gray-50'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".xlsx,.xls"
          onChange={handleFileSelect}
          className="hidden"
        />
        {file ? (
          <div className="flex items-center justify-center gap-3">
            <FileSpreadsheet className="h-8 w-8 text-primary-600" />
            <div className="text-left">
              <p className="font-medium text-gray-900">{file.name}</p>
              <p className="text-sm text-gray-500">
                {(file.size / 1024).toFixed(1)} KB
              </p>
            </div>
            <button
              onClick={(e) => { e.stopPropagation(); setFile(null); setResults(null) }}
              className="p-1 rounded-full hover:bg-gray-200"
            >
              <X className="h-4 w-4 text-gray-500" />
            </button>
          </div>
        ) : (
          <div>
            <Upload className="h-10 w-10 text-gray-400 mx-auto mb-3" />
            <p className="font-medium text-gray-700">Drop your Excel file here or click to browse</p>
            <p className="text-sm text-gray-500 mt-1">Supports .xlsx files with required columns: prompt, expected_answer, model_response</p>
          </div>
        )}
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {file && (
        <div className="flex gap-3">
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
                Run Batch Evaluation
              </>
            )}
          </button>
          <button
            onClick={handleDownloadResults}
            disabled={loading}
            className="btn-secondary flex items-center gap-2"
          >
            <Download className="h-4 w-4" />
            Evaluate & Download Excel
          </button>
        </div>
      )}

      {results && <ResultsTable results={results} />}
    </div>
  )
}
