export function getApiError(error, fallback = 'Something went wrong. Please try again.') {
  const data = error.response?.data
  if (!data) return 'Could not reach CareerLens. Check your connection and try again.'
  if (typeof data.detail === 'string') return data.detail
  const firstMessage = Object.values(data).flat().find((value) => typeof value === 'string')
  return firstMessage || fallback
}
