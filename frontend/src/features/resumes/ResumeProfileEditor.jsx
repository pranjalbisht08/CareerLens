import { useEffect, useState } from 'react'
import { Plus, Save, Trash2 } from 'lucide-react'
import Button from '../../components/Button.jsx'
import { api } from '../../lib/api.js'
import { getApiError } from '../../lib/apiErrors.js'

const CATEGORY_LABELS = {
  languages: 'Languages',
  frontend: 'Frontend',
  backend: 'Backend',
  databases: 'Databases',
  cs_fundamentals: 'CS fundamentals',
  tools: 'Tools and platforms',
  ai_ml: 'AI and machine learning',
  other: 'Other listed skills',
}

const emptyProfile = () => ({
  personal_info: { full_name: '', email: '', phone: '' },
  professional_summary: '',
  skills: [],
  skill_categories: Object.fromEntries(Object.keys(CATEGORY_LABELS).map((key) => [key, []])),
  education: [],
  experience: [],
  projects: [],
  certifications: [],
  technical_activities: [],
  hackathons: [],
  extraction_warnings: [],
  unassigned_content: [],
})

function normalizeEntries(entries, fields) {
  return Array.isArray(entries) ? entries.map((value) => {
    const entry = value || {}
    return Object.fromEntries([
    ...Object.entries(entry),
    ...fields.map((field) => [field, entry[field] ?? '']),
    ])
  }) : []
}

function normalizeProfile(profile = {}) {
  const defaults = emptyProfile()
  const skillCategories = { ...defaults.skill_categories, ...profile.skill_categories }
  if (!Object.values(skillCategories).some((items) => Array.isArray(items) && items.length) && profile.skills?.length) {
    skillCategories.other = profile.skills
  }
  return {
    ...defaults,
    ...profile,
    personal_info: Object.fromEntries(Object.keys(defaults.personal_info).map((key) => [key, profile.personal_info?.[key] ?? ''])),
    professional_summary: profile.professional_summary ?? '',
    skill_categories: Object.fromEntries(Object.keys(CATEGORY_LABELS).map((key) => [key, Array.isArray(skillCategories[key]) ? skillCategories[key].map((item) => item ?? '') : []])),
    skills: Array.isArray(profile.skills) ? profile.skills.map((item) => item ?? '') : [],
    education: Array.isArray(profile.education) ? profile.education.map((value) => {
      const entry = value || {}
      return ({
      ...entry,
      institution: entry.institution ?? '', specialization: entry.specialization ?? '', dates: entry.dates ?? '', year: entry.year ?? '',
      grade: entry.grade ?? '', percentage: entry.percentage ?? '', cgpa: entry.cgpa ?? '', board: entry.board ?? '', status: entry.status ?? '',
      qualification: entry.qualification || entry.degree || '',
      degree: entry.degree || entry.qualification || '',
      })
    }) : [],
    experience: normalizeEntries(profile.experience, ['title', 'organization', 'duration', 'description', 'location', 'work_arrangement']),
    projects: Array.isArray(profile.projects) ? profile.projects.map((entry) => ({ ...entry, name: entry.name ?? '', description: entry.description ?? '', technologies: Array.isArray(entry.technologies) ? entry.technologies : [] })) : [],
    certifications: normalizeEntries(profile.certifications, ['name', 'issuer', 'dates']),
    technical_activities: Array.isArray(profile.technical_activities) ? profile.technical_activities.map((value) => value ?? '') : [],
    hackathons: normalizeEntries(profile.hackathons, ['name', 'achievement', 'dates', 'description']),
    extraction_warnings: Array.isArray(profile.extraction_warnings) ? profile.extraction_warnings : [],
    unassigned_content: Array.isArray(profile.unassigned_content) ? profile.unassigned_content : [],
  }
}

function Field({ label, value = '', onChange, multiline = false, rows = 3, type = 'text', placeholder = '', maxLength }) {
  const shared = 'mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-50'
  return <label className="block text-sm font-medium text-slate-700">{label}
    {multiline
      ? <textarea rows={rows} maxLength={maxLength} value={value} onChange={onChange} placeholder={placeholder} className={`${shared} resize-y`} />
      : <input type={type} maxLength={maxLength} value={value} onChange={onChange} placeholder={placeholder} className={shared} />}
  </label>
}

function ProfileSection({ title, description, onAdd, children, empty }) {
  return <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
    <div className="flex items-start justify-between gap-3"><div><h3 className="font-semibold text-slate-900">{title}</h3><p className="mt-1 text-sm text-slate-500">{description}</p></div>
      {onAdd && <button type="button" onClick={onAdd} className="inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-100"><Plus size={16} />Add</button>}
    </div>
    {children ? <div className="mt-5 space-y-4">{children}</div> : <p className="mt-5 rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-500">{empty || 'Nothing has been extracted yet. You can add it here.'}</p>}
  </section>
}

function EntryCard({ title, index, onRemove, reviewRequired, children }) {
  return <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4">
    <div className="mb-4 flex items-center justify-between"><div className="flex items-center gap-2"><p className="text-xs font-semibold uppercase tracking-wide text-slate-400">{title} {index + 1}</p>{reviewRequired && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">Review fields</span>}</div>
      <button type="button" aria-label={`Remove ${title.toLowerCase()} ${index + 1}`} onClick={onRemove} className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-rose-100"><Trash2 size={15} /></button>
    </div>
    {children}
  </div>
}

function splitList(value) {
  return value.split(/[,;\n]/).map((item) => item.trim()).filter(Boolean)
}

const ENTRY_LIMITS = { education: 50, experience: 50, projects: 50, certifications: 50, technical_activities: 100, hackathons: 50, unassigned_content: 200 }

function hasContent(value) {
  if (typeof value === 'string') return value.trim().length > 0
  if (Array.isArray(value)) return value.some(hasContent)
  if (value && typeof value === 'object') return Object.entries(value).some(([key, item]) => key !== 'review_required' && hasContent(item))
  return value != null && typeof value !== 'boolean'
}

function cleanProfileForSave(profile) {
  const cleaned = { ...profile }
  for (const field of ['skills', 'technical_activities', 'extraction_warnings', 'unassigned_content']) {
    cleaned[field] = (profile[field] || []).filter(hasContent)
  }
  cleaned.skill_categories = Object.fromEntries(Object.entries(profile.skill_categories).map(([category, skills]) => [category, skills.filter(hasContent)]))
  for (const field of ['education', 'experience', 'certifications', 'hackathons']) {
    cleaned[field] = (profile[field] || []).filter(hasContent)
  }
  cleaned.projects = (profile.projects || []).map((project) => ({
    ...project,
    technologies: (project.technologies || []).filter(hasContent),
  })).filter(hasContent)
  return cleaned
}

export default function ResumeProfileEditor({ resume, onSaved }) {
  const [profile, setProfile] = useState(() => normalizeProfile(resume.profile_data))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    setProfile(normalizeProfile(resume.profile_data))
    setError('')
    setSuccess('')
  }, [resume.id])

  function updateProfile(field, value) {
    setProfile((current) => ({ ...current, [field]: value }))
    setSuccess('')
  }

  function updatePersonal(field, value) {
    setProfile((current) => ({ ...current, personal_info: { ...current.personal_info, [field]: value } }))
    setSuccess('')
  }

  function updateEntry(section, index, field, value) {
    setProfile((current) => ({
      ...current,
      [section]: current[section].map((entry, entryIndex) => entryIndex === index ? { ...entry, [field]: value } : entry),
    }))
    setSuccess('')
  }

  function updateListEntry(section, index, value) {
    setProfile((current) => ({ ...current, [section]: current[section].map((item, i) => i === index ? value : item) }))
    setSuccess('')
  }

  function addEntry(section, entry) {
    if ((profile[section]?.length || 0) >= (ENTRY_LIMITS[section] || 50)) {
      setError(`${section.replaceAll('_', ' ')}: the limit of ${ENTRY_LIMITS[section] || 50} entries has been reached.`)
      return
    }
    setProfile((current) => ({ ...current, [section]: [...current[section], entry] }))
    setError('')
    setSuccess('')
  }

  function removeEntry(section, index) {
    setProfile((current) => ({ ...current, [section]: current[section].filter((_, entryIndex) => entryIndex !== index) }))
    setSuccess('')
  }

  function updateSkills(category, value) {
    setProfile((current) => {
      const skillCategories = { ...current.skill_categories, [category]: splitList(value) }
      const skills = [...new Set(Object.values(skillCategories).flat().map((skill) => skill.trim()).filter(Boolean))]
      return { ...current, skill_categories: skillCategories, skills }
    })
    setSuccess('')
  }

  async function handleSave(event) {
    event.preventDefault()
    const profileToSave = cleanProfileForSave(profile)
    const invalidCategory = Object.entries(profileToSave.skill_categories).find(([, items]) => items.length > 100 || items.some((skill) => skill.length > 80))
    if (invalidCategory) {
      setError(`${CATEGORY_LABELS[invalidCategory[0]] || invalidCategory[0]}: use at most 100 skills, with no skill longer than 80 characters.`)
      return
    }
    const invalidProject = profileToSave.projects.findIndex((project) => project.technologies?.length > 50 || project.technologies?.some((technology) => technology.length > 80))
    if (invalidProject >= 0) {
      setError(`Project ${invalidProject + 1} › Technologies: use at most 50 technologies, with no item longer than 80 characters.`)
      return
    }
    setSaving(true)
    setError('')
    setSuccess('')
    try {
      const { data } = await api.patch(`/resumes/${resume.id}/profile/`, { profile_data: profileToSave })
      setProfile(normalizeProfile(data.profile_data))
      onSaved(data)
      setSuccess('Your changes have been saved.')
    } catch (requestError) {
      setError(getApiError(requestError, 'Your changes could not be saved.'))
    } finally {
      setSaving(false)
    }
  }

  return <form onSubmit={handleSave} className="space-y-4">
    <div className="rounded-xl border border-blue-100 bg-blue-50/70 px-4 py-3 text-sm leading-6 text-blue-900">
      Review and correct these suggestions before using them. The original extracted text stays private and is not shown here.
    </div>

    {profile.extraction_warnings.length > 0 && <div role="status" className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
      <p className="font-semibold">Some details need review</p><ul className="mt-1 list-disc space-y-1 pl-5">{profile.extraction_warnings.map((warning, index) => <li key={`warning-${index}`}>{warning}</li>)}</ul>
    </div>}

    <ProfileSection title="Personal and contact information" description="Only details found in the resume are prefilled.">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Full name" maxLength={150} value={profile.personal_info.full_name} onChange={(event) => updatePersonal('full_name', event.target.value)} placeholder="Add your name" />
        <Field label="Email" type="email" maxLength={254} value={profile.personal_info.email} onChange={(event) => updatePersonal('email', event.target.value)} placeholder="name@example.com" />
        <Field label="Phone" maxLength={40} value={profile.personal_info.phone} onChange={(event) => updatePersonal('phone', event.target.value)} placeholder="Add a phone number" />
      </div>
    </ProfileSection>

    <ProfileSection title="Professional summary" description="Edit the summary extracted from your resume.">
      <Field label="Summary" multiline rows={5} maxLength={4000} value={profile.professional_summary} onChange={(event) => updateProfile('professional_summary', event.target.value)} placeholder="Add a professional summary" />
    </ProfileSection>

    <ProfileSection title="Technical skills" description="Skills listed in the resume are grouped by category. Unknown listed terms are retained for your review.">
      <div className="grid gap-4 sm:grid-cols-2">{Object.entries(CATEGORY_LABELS).map(([key, label]) => <Field key={key} label={label} multiline rows={3} maxLength={8199} value={profile.skill_categories[key].join(', ')} onChange={(event) => updateSkills(key, event.target.value)} placeholder="Add skills" />)}</div>
    </ProfileSection>

    <ProfileSection title="Education" description="Qualifications, specialization, dates, and results." onAdd={() => addEntry('education', { institution: '', degree: '', qualification: '', specialization: '', dates: '', year: '', grade: '', percentage: '', cgpa: '', board: '', status: '', review_required: true })} empty="No education was identified. Add an entry if you want it included.">
      {profile.education.map((entry, index) => <EntryCard key={`education-${index}`} title="Education" index={index} reviewRequired={entry.review_required} onRemove={() => removeEntry('education', index)}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Institution" maxLength={250} value={entry.institution} onChange={(event) => updateEntry('education', index, 'institution', event.target.value)} />
          <Field label="Qualification" multiline maxLength={250} value={entry.qualification} onChange={(event) => { updateEntry('education', index, 'qualification', event.target.value); updateEntry('education', index, 'degree', event.target.value) }} />
          <Field label="Specialization" maxLength={250} value={entry.specialization} onChange={(event) => updateEntry('education', index, 'specialization', event.target.value)} />
          <Field label="Board" maxLength={80} value={entry.board} onChange={(event) => updateEntry('education', index, 'board', event.target.value)} />
          <Field label="Dates" maxLength={100} value={entry.dates} onChange={(event) => updateEntry('education', index, 'dates', event.target.value)} />
          <Field label="Graduation or passing year" maxLength={40} value={entry.year} onChange={(event) => updateEntry('education', index, 'year', event.target.value)} />
          <Field label="Grade" maxLength={80} value={entry.grade} onChange={(event) => updateEntry('education', index, 'grade', event.target.value)} />
          <Field label="Percentage" maxLength={30} value={entry.percentage} onChange={(event) => updateEntry('education', index, 'percentage', event.target.value)} />
          <Field label="CGPA or GPA" maxLength={40} value={entry.cgpa} onChange={(event) => updateEntry('education', index, 'cgpa', event.target.value)} />
          <Field label="Expected or completed" maxLength={40} value={entry.status} onChange={(event) => updateEntry('education', index, 'status', event.target.value)} />
        </div>
      </EntryCard>)}
    </ProfileSection>

    <ProfileSection title="Experience" description="Employment, internships, training, campus roles, and volunteering." onAdd={() => addEntry('experience', { title: '', organization: '', duration: '', location: '', work_arrangement: '', description: '', review_required: true })} empty="No experience was identified. You can add it manually.">
      {profile.experience.map((entry, index) => <EntryCard key={`experience-${index}`} title="Experience" index={index} reviewRequired={entry.review_required} onRemove={() => removeEntry('experience', index)}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Role or title" maxLength={250} value={entry.title} onChange={(event) => updateEntry('experience', index, 'title', event.target.value)} />
          <Field label="Organization" maxLength={250} value={entry.organization} onChange={(event) => updateEntry('experience', index, 'organization', event.target.value)} />
          <Field label="Dates" maxLength={100} value={entry.duration} onChange={(event) => updateEntry('experience', index, 'duration', event.target.value)} />
          <Field label="Location" maxLength={160} value={entry.location} onChange={(event) => updateEntry('experience', index, 'location', event.target.value)} />
          <Field label="Work arrangement" maxLength={40} value={entry.work_arrangement} onChange={(event) => updateEntry('experience', index, 'work_arrangement', event.target.value)} />
          <div className="sm:col-span-2"><Field label="Description" multiline rows={5} maxLength={4000} value={entry.description} onChange={(event) => updateEntry('experience', index, 'description', event.target.value)} /></div>
        </div>
      </EntryCard>)}
    </ProfileSection>

    <ProfileSection title="Projects" description="Project names, technologies, and descriptions." onAdd={() => addEntry('projects', { name: '', technologies: [], description: '', review_required: true })} empty="No projects were identified. You can add them manually.">
      {profile.projects.map((entry, index) => <EntryCard key={`project-${index}`} title="Project" index={index} reviewRequired={entry.review_required} onRemove={() => removeEntry('projects', index)}>
        <div className="grid gap-4"><Field label="Project name" maxLength={250} value={entry.name} onChange={(event) => updateEntry('projects', index, 'name', event.target.value)} /><Field label="Technologies" multiline rows={2} maxLength={4099} value={(entry.technologies || []).join(', ')} onChange={(event) => updateEntry('projects', index, 'technologies', splitList(event.target.value))} placeholder="React, Django, PostgreSQL" /><Field label="Description" multiline rows={5} maxLength={4000} value={entry.description} onChange={(event) => updateEntry('projects', index, 'description', event.target.value)} /></div>
      </EntryCard>)}
    </ProfileSection>

    <ProfileSection title="Technical activities and coding" description="Coding activities and technical contributions." onAdd={() => addEntry('technical_activities', '')} empty="No technical activities were identified.">
      {profile.technical_activities.map((activity, index) => <EntryCard key={`activity-${index}`} title="Activity" index={index} onRemove={() => removeEntry('technical_activities', index)}><Field label="Activity details" multiline rows={3} maxLength={1000} value={activity} onChange={(event) => updateListEntry('technical_activities', index, event.target.value)} /></EntryCard>)}
    </ProfileSection>

    <ProfileSection title="Hackathons and competitions" description="Events, results, and project details." onAdd={() => addEntry('hackathons', { name: '', achievement: '', dates: '', description: '', review_required: true })} empty="No competitions were identified.">
      {profile.hackathons.map((entry, index) => <EntryCard key={`hackathon-${index}`} title="Competition" index={index} reviewRequired={entry.review_required} onRemove={() => removeEntry('hackathons', index)}><div className="grid gap-4 sm:grid-cols-2"><Field label="Event" maxLength={250} value={entry.name} onChange={(event) => updateEntry('hackathons', index, 'name', event.target.value)} /><Field label="Achievement" maxLength={250} value={entry.achievement} onChange={(event) => updateEntry('hackathons', index, 'achievement', event.target.value)} /><Field label="Dates" maxLength={100} value={entry.dates} onChange={(event) => updateEntry('hackathons', index, 'dates', event.target.value)} /><div className="sm:col-span-2"><Field label="Description" multiline maxLength={4000} value={entry.description} onChange={(event) => updateEntry('hackathons', index, 'description', event.target.value)} /></div></div></EntryCard>)}
    </ProfileSection>

    <ProfileSection title="Certifications" description="Certification names, issuer, and dates." onAdd={() => addEntry('certifications', { name: '', issuer: '', dates: '' })} empty="No certifications were identified. You can add them manually.">
      {profile.certifications.map((entry, index) => <EntryCard key={`certification-${index}`} title="Certification" index={index} onRemove={() => removeEntry('certifications', index)}><div className="grid gap-4 sm:grid-cols-2"><Field label="Certification" maxLength={250} value={entry.name} onChange={(event) => updateEntry('certifications', index, 'name', event.target.value)} /><Field label="Issuer" maxLength={250} value={entry.issuer} onChange={(event) => updateEntry('certifications', index, 'issuer', event.target.value)} /><Field label="Dates" maxLength={100} value={entry.dates} onChange={(event) => updateEntry('certifications', index, 'dates', event.target.value)} /></div></EntryCard>)}
    </ProfileSection>

    <ProfileSection title="Unassigned resume content" description="Text that could not be placed confidently is preserved here for review." onAdd={() => addEntry('unassigned_content', '')} empty="No unassigned content was retained.">
      {profile.unassigned_content.map((content, index) => <EntryCard key={`unassigned-${index}`} title="Unassigned text" index={index} onRemove={() => removeEntry('unassigned_content', index)}><Field label="Content" multiline rows={3} maxLength={2000} value={content} onChange={(event) => updateListEntry('unassigned_content', index, event.target.value)} /></EntryCard>)}
    </ProfileSection>

    {error && <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-800">{error}</p>}
    {success && <p role="status" className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{success}</p>}
    <div className="sticky bottom-3 flex justify-end rounded-2xl border border-slate-200 bg-white/95 p-3 shadow-lg backdrop-blur"><Button type="submit" disabled={saving}><Save size={16} className="mr-2" />{saving ? 'Saving...' : 'Save profile'}</Button></div>
  </form>
}
