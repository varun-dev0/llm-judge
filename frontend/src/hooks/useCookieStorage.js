import { useState, useCallback } from 'react'
import Cookies from 'js-cookie'

const COOKIE_KEY = 'llm_judge_config'
const COOKIE_EXPIRY = 30 // days

export function useCookieStorage() {
  const [config, setConfigState] = useState(() => {
    const stored = Cookies.get(COOKIE_KEY)
    if (stored) {
      try {
        return JSON.parse(stored)
      } catch {
        return null
      }
    }
    return null
  })

  const saveConfig = useCallback((newConfig) => {
    const sanitized = {
      api_key: newConfig.api_key,
      model_name: newConfig.model_name,
      temperature: newConfig.temperature,
      scoring_rubrics: newConfig.scoring_rubrics,
      custom_rubrics: newConfig.custom_rubrics || [],
      scale_min: newConfig.scale_min,
      scale_max: newConfig.scale_max,
    }
    Cookies.set(COOKIE_KEY, JSON.stringify(sanitized), {
      expires: COOKIE_EXPIRY,
      sameSite: 'strict',
      secure: window.location.protocol === 'https:',
    })
    setConfigState(sanitized)
  }, [])

  const clearConfig = useCallback(() => {
    Cookies.remove(COOKIE_KEY)
    setConfigState(null)
  }, [])

  const hasConfig = config !== null && !!config.api_key

  return { config, saveConfig, clearConfig, hasConfig }
}
