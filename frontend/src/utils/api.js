import axios from 'axios'

const API_BASE = '/api'

const api = axios.create({
  baseURL: API_BASE,
  timeout: 300000, // 5 min for multi-rubric batch evaluations
})

export async function getHealth() {
  const { data } = await api.get('/health')
  return data
}

export async function getRubrics() {
  const { data } = await api.get('/rubrics')
  return data.rubrics
}

export async function downloadTemplate() {
  const response = await api.get('/template', { responseType: 'blob' })
  const url = window.URL.createObjectURL(new Blob([response.data]))
  const link = document.createElement('a')
  link.href = url
  link.setAttribute('download', 'llm_judge_template.xlsx')
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.URL.revokeObjectURL(url)
}

export async function evaluateSingle(payload) {
  const { data } = await api.post('/evaluate/single', payload)
  return data
}

export async function evaluateBatch(file, config) {
  const formData = new FormData()
  formData.append('file', file)
  formData.append('api_key', config.api_key)
  formData.append('model_name', config.model_name || 'gemini-1.5-pro')
  formData.append('scoring_rubrics', JSON.stringify(config.scoring_rubrics || ['accuracy']))
  formData.append('custom_rubrics', JSON.stringify(config.custom_rubrics || []))
  formData.append('scale_min', String(config.scale_min || 1))
  formData.append('scale_max', String(config.scale_max || 5))
  formData.append('temperature', String(config.temperature || 0.1))

  const { data } = await api.post('/evaluate/batch', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
  return data
}

export async function evaluateBatchDownload(file, config) {
  const formData = new FormData()
  formData.append('file', file)
  formData.append('api_key', config.api_key)
  formData.append('model_name', config.model_name || 'gemini-1.5-pro')
  formData.append('scoring_rubrics', JSON.stringify(config.scoring_rubrics || ['accuracy']))
  formData.append('custom_rubrics', JSON.stringify(config.custom_rubrics || []))
  formData.append('scale_min', String(config.scale_min || 1))
  formData.append('scale_max', String(config.scale_max || 5))
  formData.append('temperature', String(config.temperature || 0.1))

  const response = await api.post('/evaluate/batch/download', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    responseType: 'blob',
  })

  const url = window.URL.createObjectURL(new Blob([response.data]))
  const link = document.createElement('a')
  link.href = url
  link.setAttribute('download', 'evaluation_results.xlsx')
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.URL.revokeObjectURL(url)
}
