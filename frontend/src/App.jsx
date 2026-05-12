import { useState } from 'react'
import { FileText, Zap } from 'lucide-react'
import Header from './components/Header'
import ConfigPanel from './components/ConfigPanel'
import SingleEvaluation from './components/SingleEvaluation'
import BatchEvaluation from './components/BatchEvaluation'
import { useCookieStorage } from './hooks/useCookieStorage'

export default function App() {
  const { config, saveConfig, clearConfig, hasConfig } = useCookieStorage()
  const [activeTab, setActiveTab] = useState('batch')

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div className="text-center mb-8">
          <h2 className="text-3xl font-bold text-gray-900">
            Evaluate LLM Responses with AI
          </h2>
          <p className="text-gray-600 mt-2 max-w-2xl mx-auto">
            Upload test cases via Excel, configure evaluation criteria, and get detailed
            scoring powered by Google Vertex AI Gemini models.
          </p>
        </div>

        <ConfigPanel
          config={config}
          onSave={saveConfig}
          onClear={clearConfig}
          hasConfig={hasConfig}
        />

        {hasConfig ? (
          <>
            <div className="flex border-b border-gray-200">
              <button
                onClick={() => setActiveTab('batch')}
                className={`flex items-center gap-2 px-4 py-3 font-medium text-sm border-b-2 transition-colors ${
                  activeTab === 'batch'
                    ? 'border-primary-600 text-primary-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                <FileText className="h-4 w-4" />
                Batch Evaluation (Excel)
              </button>
              <button
                onClick={() => setActiveTab('single')}
                className={`flex items-center gap-2 px-4 py-3 font-medium text-sm border-b-2 transition-colors ${
                  activeTab === 'single'
                    ? 'border-primary-600 text-primary-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                <Zap className="h-4 w-4" />
                Single Evaluation
              </button>
            </div>

            <div className="card">
              {activeTab === 'batch' ? (
                <BatchEvaluation config={config} />
              ) : (
                <SingleEvaluation config={config} />
              )}
            </div>
          </>
        ) : (
          <div className="card text-center py-12">
            <div className="max-w-md mx-auto">
              <div className="bg-primary-100 rounded-full p-4 w-16 h-16 mx-auto mb-4 flex items-center justify-center">
                <Zap className="h-8 w-8 text-primary-600" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900">Configure to Get Started</h3>
              <p className="text-gray-500 mt-2">
                Enter your GCP Project ID and select your evaluation preferences above to begin judging LLM responses.
              </p>
            </div>
          </div>
        )}

        <footer className="text-center py-6 text-sm text-gray-400">
          Built with Vertex AI + FastAPI + React | LLM Judge v1.0.0
        </footer>
      </main>
    </div>
  )
}
