const FIELD_LABELS = {
  profile_data: '', personal_info: 'Personal information', full_name: 'Full name', email: 'Email', phone: 'Phone',
  professional_summary: 'Professional summary', skill_categories: 'Technical skills', skills: 'Skills',
  education: 'Education', experience: 'Experience', projects: 'Projects', certifications: 'Certifications',
  technical_activities: 'Technical activities', hackathons: 'Hackathons and competitions',
  unassigned_content: 'Unassigned resume content', institution: 'Institution', degree: 'Degree',
  qualification: 'Qualification', specialization: 'Specialization', dates: 'Dates', year: 'Year', grade: 'Grade',
  percentage: 'Percentage', cgpa: 'CGPA or GPA', board: 'Board', status: 'Status', title: 'Role or title',
  organization: 'Organization', duration: 'Duration', description: 'Description', location: 'Location',
  work_arrangement: 'Work arrangement', name: 'Name', technologies: 'Technologies', achievement: 'Achievement',
  issuer: 'Issuer', extraction_warnings: 'Extraction warnings', review_required: 'Review status', non_field_errors: 'Validation',
}

function validationMessages(value, path = []) {
  if (typeof value === 'string') return [{ path, message: value }]
  if (Array.isArray(value)) {
    if (value.every((item) => typeof item === 'string')) return value.map((message) => ({ path, message }))
    return value.flatMap((item, index) => validationMessages(item, [...path, String(index + 1)]))
  }
  if (value && typeof value === 'object') {
    return Object.entries(value).flatMap(([key, nested]) => validationMessages(nested, [...path, key]))
  }
  return []
}

function formatValidationPath(path) {
  const visible = path.filter((part) => part !== 'profile_data')
  const labels = []
  for (const part of visible) {
    if (/^\d+$/.test(part)) {
      if (labels.length) labels[labels.length - 1] += ` ${part}`
      continue
    }
    const label = FIELD_LABELS[part] ?? part.replaceAll('_', ' ').replace(/^\w/, (letter) => letter.toUpperCase())
    if (label) labels.push(label)
  }
  return labels.join(' › ')
}

export function getApiError(error, fallback = 'Something went wrong. Please try again.') {
  const data = error.response?.data
  if (!data) return 'Could not reach CareerLens. Check your connection and try again.'
  if (typeof data.detail === 'string') return data.detail
  const messages = validationMessages(data)
  if (!messages.length) return fallback
  return messages.slice(0, 3).map(({ path, message }) => {
    const field = formatValidationPath(path)
    return field ? `${field}: ${message}` : message
  }).join(' ')
}
