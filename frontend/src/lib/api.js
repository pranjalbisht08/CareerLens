import axios from 'axios'

const baseURL = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api/v1'
const ACCESS_KEY = 'careerlens.access'
const REFRESH_KEY = 'careerlens.refresh'

function readTokens() {
  return {
    access: window.sessionStorage.getItem(ACCESS_KEY),
    refresh: window.sessionStorage.getItem(REFRESH_KEY),
  }
}

export function saveTokens(tokens) {
  window.sessionStorage.setItem(ACCESS_KEY, tokens.access)
  window.sessionStorage.setItem(REFRESH_KEY, tokens.refresh)
}

export function clearTokens() {
  window.sessionStorage.removeItem(ACCESS_KEY)
  window.sessionStorage.removeItem(REFRESH_KEY)
}

export const api = axios.create({
  baseURL,
  timeout: 8000,
  headers: { Accept: 'application/json' },
})

api.interceptors.request.use((config) => {
  const { access } = readTokens()
  if (access) config.headers.Authorization = `Bearer ${access}`
  return config
})

let refreshInFlight
api.interceptors.response.use((response) => response, async (error) => {
  const original = error.config
  const url = original?.url || ''
  const isPublicAuthRequest = ['/auth/login/', '/auth/register/', '/auth/token/refresh/'].some((path) => url.includes(path))
  if (error.response?.status !== 401 || !original || original._retry || isPublicAuthRequest) {
    return Promise.reject(error)
  }

  const { refresh } = readTokens()
  if (!refresh) {
    clearTokens()
    window.dispatchEvent(new Event('careerlens:auth-expired'))
    return Promise.reject(error)
  }

  original._retry = true
  try {
    if (!refreshInFlight) {
      refreshInFlight = axios.post(`${baseURL}/auth/token/refresh/`, { refresh })
        .then(({ data }) => {
          saveTokens({ access: data.access, refresh: data.refresh || refresh })
          return data.access
        })
        .catch((refreshError) => {
          clearTokens()
          window.dispatchEvent(new Event('careerlens:auth-expired'))
          throw refreshError
        })
        .finally(() => { refreshInFlight = undefined })
    }
    const access = await refreshInFlight
    original.headers.Authorization = `Bearer ${access}`
    return api(original)
  } catch (refreshError) {
    return Promise.reject(refreshError)
  }
})
