import { useEffect, useMemo, useState } from 'react'
import { Activity, ArrowRight, BriefcaseBusiness, Check, ChevronRight, FileText, Plus, RefreshCw, Save, Trash2, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import Button from '../../components/Button.jsx'
import Brand from '../../components/Brand.jsx'
import { api } from '../../lib/api.js'
import { getApiError } from '../../lib/apiErrors.js'

const emptyJob = { title: '', company: '', posting_url: '', description: '' }
const listText = (items = []) => items.join('\n')
const parseList = (text) => [...new Set(text.split(/[\n,;]+/).map((value) => value.trim()).filter(Boolean))]

function TextField({ label, value, onChange, multiline = false, rows = 4, required = false, type = 'text', placeholder = '' }) {
  const common = 'mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-50'
  return <label className="block text-sm font-medium text-slate-700">{label}{required && <span className="text-rose-600"> *</span>}{multiline
    ? <textarea required={required} rows={rows} value={value} onChange={onChange} placeholder={placeholder} className={`${common} resize-y`} />
    : <input required={required} type={type} value={value} onChange={onChange} placeholder={placeholder} className={common} />}</label>
}

function ErrorMessage({ children }) {
  return children ? <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-800">{children}</p> : null
}

function ScoreCard({ match }) {
  const score = match.overall_score
  return <section aria-labelledby="report-title" className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-7">
    <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
      <div className="grid h-36 w-36 shrink-0 place-items-center rounded-full" style={{ background: score == null ? '#e2e8f0' : `conic-gradient(#2563eb ${score}%, #e2e8f0 0)` }} role="img" aria-label={score == null ? 'No compatibility score available' : `Compatibility score ${score}%`}>
        <div className="grid h-28 w-28 place-items-center rounded-full bg-white text-center"><div>{score == null ? <span className="text-sm font-semibold text-slate-500">Unavailable</span> : <><strong className="block text-3xl text-slate-950">{Math.round(score)}%</strong><span className="text-xs text-slate-500">compatibility</span></>}</div></div>
      </div>
      <div className="min-w-0 flex-1"><p className="text-xs font-semibold uppercase tracking-wide text-blue-700">{match.result_type === 'complete' ? 'Compatibility report' : match.result_type === 'partial' ? 'Partial assessment' : 'Assessment unavailable'}</p><h2 id="report-title" className="mt-1 text-xl font-semibold text-slate-950">{match.job_title} <span className="font-normal text-slate-500">at {match.company}</span></h2><p className="mt-2 text-sm leading-6 text-slate-600">This score compares the reviewed resume profile with the saved job requirements. It is not a hiring probability.</p><p className="mt-2 text-xs text-slate-400">Algorithm {match.algorithm_version} · {match.embedding_model}</p></div>
    </div>
    <div className="mt-7 grid gap-3 sm:grid-cols-3">{[
      ['Required skills', match.required_skills_score], ['Preferred skills', match.preferred_skills_score], ['Semantic similarity', match.semantic_score],
    ].map(([label, value]) => <div key={label} className="rounded-xl bg-slate-50 p-4"><p className="text-xs font-medium text-slate-500">{label}</p><p className="mt-1 text-lg font-semibold text-slate-900">{value == null ? 'Not scored' : `${Math.round(value)}%`}</p></div>)}</div>
    <div className="mt-6 grid gap-4 md:grid-cols-2">{[
      ['Matched required skills', match.matched_required_skills, 'emerald'], ['Missing required skills', match.missing_required_skills, 'amber'],
      ['Matched preferred skills', match.matched_preferred_skills, 'emerald'], ['Missing preferred skills', match.missing_preferred_skills, 'amber'],
      ['Unclassified requirements', match.unclassified_requirements, 'slate'],
    ].map(([label, skills, tone]) => <div key={label} className="rounded-xl border border-slate-100 p-4"><h3 className="text-sm font-semibold text-slate-800">{label}</h3>{skills?.length ? <ul className="mt-3 flex flex-wrap gap-2">{skills.map((skill) => <li key={skill} className={`rounded-full px-2.5 py-1 text-xs font-medium ${tone === 'emerald' ? 'bg-emerald-50 text-emerald-800' : tone === 'amber' ? 'bg-amber-50 text-amber-900' : 'bg-slate-100 text-slate-700'}`}>{skill}</li>)}</ul> : <p className="mt-2 text-sm text-slate-400">None identified</p>}</div>)}</div>
    <div className="mt-5 rounded-xl bg-blue-50/70 p-4"><h3 className="text-sm font-semibold text-slate-800">How to read this result</h3><ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-6 text-slate-600">{match.explanation.map((item, index) => <li key={index}>{item}</li>)}</ul></div>
    {!!match.warnings?.length && <div className="mt-4 rounded-xl bg-amber-50 p-4"><h3 className="text-sm font-semibold text-amber-950">Review notes</h3><ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-amber-900">{match.warnings.map((item, index) => <li key={index}>{item}</li>)}</ul></div>}
  </section>
}

export default function RoleMatchesPage() {
  const [jobs, setJobs] = useState([])
  const [resumes, setResumes] = useState([])
  const [history, setHistory] = useState([])
  const [jobForm, setJobForm] = useState(emptyJob)
  const [selectedJobId, setSelectedJobId] = useState('')
  const [selectedResumeId, setSelectedResumeId] = useState('')
  const [requiredText, setRequiredText] = useState('')
  const [preferredText, setPreferredText] = useState('')
  const [unclassifiedText, setUnclassifiedText] = useState('')
  const [activeMatch, setActiveMatch] = useState(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [extracting, setExtracting] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const selectedJob = useMemo(() => jobs.find((job) => String(job.id) === String(selectedJobId)), [jobs, selectedJobId])

  async function loadWorkspace() {
    setLoading(true)
    setError('')
    try {
      const [jobResponse, resumeResponse, matchResponse] = await Promise.all([api.get('/jobs/'), api.get('/resumes/'), api.get('/matches/')])
      const nextJobs = jobResponse.data.results || jobResponse.data
      const nextResumes = resumeResponse.data.results || resumeResponse.data
      const nextMatches = matchResponse.data.results || matchResponse.data
      setJobs(nextJobs)
      setResumes(nextResumes)
      setHistory(nextMatches)
      setSelectedJobId((current) => current || (nextJobs[0] ? String(nextJobs[0].id) : ''))
      setSelectedResumeId((current) => current || (nextResumes.find((resume) => resume.status === 'ready')?.id || nextResumes[0]?.id || ''))
    } catch (apiError) {
      setError(getApiError(apiError, 'Could not load your role matching workspace.'))
    } finally { setLoading(false) }
  }

  useEffect(() => { loadWorkspace() }, [])

  useEffect(() => {
    if (!selectedJob) return
    setRequiredText(listText(selectedJob.required_skills))
    setPreferredText(listText(selectedJob.preferred_skills))
    setUnclassifiedText(listText(selectedJob.unclassified_skills))
  }, [selectedJobId, selectedJob])

  async function createJob(event) {
    event.preventDefault()
    setBusy(true); setError(''); setNotice('')
    try {
      const { data } = await api.post('/jobs/', jobForm)
      const nextJobs = [data, ...jobs]
      setJobs(nextJobs); setSelectedJobId(String(data.id)); setJobForm(emptyJob)
      setNotice('Job description saved. Review the extracted skills before analyzing.')
    } catch (apiError) { setError(getApiError(apiError, 'Could not save the job description.')) }
    finally { setBusy(false) }
  }

  async function saveRequirements() {
    if (!selectedJob) return
    setBusy(true); setError(''); setNotice('')
    try {
      const { data } = await api.patch(`/jobs/${selectedJob.id}/`, {
        required_skills: parseList(requiredText), preferred_skills: parseList(preferredText), unclassified_skills: parseList(unclassifiedText),
      })
      setJobs((current) => current.map((job) => job.id === data.id ? data : job))
      setNotice('Reviewed requirements saved.')
    } catch (apiError) { setError(getApiError(apiError, 'Could not save the reviewed requirements.')) }
    finally { setBusy(false) }
  }

  async function extractRequirements() {
    if (!selectedJob) return
    setExtracting(true); setError(''); setNotice('')
    try {
      const { data } = await api.post(`/jobs/${selectedJob.id}/extract-requirements/`)
      setJobs((current) => current.map((job) => job.id === data.id ? data : job))
      setNotice('Requirements were extracted again. Review them before matching.')
    } catch (apiError) { setError(getApiError(apiError, 'Could not extract job requirements.')) }
    finally { setExtracting(false) }
  }

  async function deleteJob() {
    if (!selectedJob) return
    setBusy(true); setError('')
    try {
      await api.delete(`/jobs/${selectedJob.id}/`)
      const next = jobs.filter((job) => job.id !== selectedJob.id)
      setJobs(next); setSelectedJobId(next[0] ? String(next[0].id) : ''); setActiveMatch(null)
      setNotice('Saved job description deleted.')
      const matches = await api.get('/matches/')
      setHistory(matches.data.results || matches.data)
    } catch (apiError) { setError(getApiError(apiError, 'Could not delete the job description.')) }
    finally { setBusy(false) }
  }

  async function analyze() {
    if (!selectedJob || !selectedResumeId) return
    setBusy(true); setError(''); setNotice(''); setActiveMatch(null)
    try {
      const { data } = await api.post('/matches/', { job_id: selectedJob.id, resume_id: selectedResumeId }, { timeout: 180000 })
      setActiveMatch(data); setHistory((current) => [data, ...current])
    } catch (apiError) { setError(getApiError(apiError, 'Could not analyze this resume and role.')) }
    finally { setBusy(false) }
  }

  async function openHistory(matchId) {
    setError('')
    try { const { data } = await api.get(`/matches/${matchId}/`); setActiveMatch(data) }
    catch (apiError) { setError(getApiError(apiError, 'Could not load that match report.')) }
  }

  async function deleteHistory(matchId) {
    try {
      await api.delete(`/matches/${matchId}/`)
      setHistory((current) => current.filter((item) => item.id !== matchId))
      if (activeMatch?.id === matchId) setActiveMatch(null)
    } catch (apiError) { setError(getApiError(apiError, 'Could not delete that match.')) }
  }

  return <div className="min-h-screen bg-slate-50 lg:grid lg:grid-cols-[250px_1fr]">
    <aside className="hidden border-r border-slate-200 bg-white px-5 py-6 lg:flex lg:flex-col"><Brand /><nav className="mt-12 space-y-1"><Link to="/dashboard" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-slate-500"><Activity size={17} />Dashboard</Link><Link to="/resumes" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-slate-500"><FileText size={17} />My resumes</Link><Link to="/matches" aria-current="page" className="flex items-center gap-3 rounded-xl bg-blue-50 px-3 py-2.5 text-sm font-semibold text-blue-700"><BriefcaseBusiness size={17} />Role matches</Link></nav></aside>
    <main className="mx-auto w-full max-w-6xl px-5 py-7 sm:px-8 lg:px-10 lg:py-10">
      <header className="mb-7"><p className="text-sm font-medium text-blue-700">Career intelligence</p><h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-950">Role matches</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">Compare a reviewed resume profile with a job description. Check the extracted requirements first so the report reflects what the role actually asks for.</p></header>
      <ErrorMessage>{error}</ErrorMessage>{notice && <p role="status" className="mb-4 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</p>}
      {loading ? <div className="rounded-2xl border border-slate-200 bg-white p-8 text-sm text-slate-500">Loading your saved roles and resumes…</div> : <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-6">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6"><div className="mb-5 flex items-start gap-3"><span className="rounded-xl bg-blue-50 p-2.5 text-blue-700"><Plus size={18} /></span><div><h2 className="font-semibold text-slate-900">Add a job description</h2><p className="mt-1 text-sm text-slate-500">Paste a description and CareerLens will identify skills for you to review.</p></div></div>
            <form className="space-y-4" onSubmit={createJob}><div className="grid gap-4 sm:grid-cols-2"><TextField label="Job title" required value={jobForm.title} onChange={(e) => setJobForm({ ...jobForm, title: e.target.value })} placeholder="e.g. Backend Developer" /><TextField label="Company" required value={jobForm.company} onChange={(e) => setJobForm({ ...jobForm, company: e.target.value })} placeholder="Company name" /></div><TextField label="Job posting URL (optional)" type="url" value={jobForm.posting_url} onChange={(e) => setJobForm({ ...jobForm, posting_url: e.target.value })} placeholder="https://example.com/role" /><TextField label="Description" required multiline rows={8} value={jobForm.description} onChange={(e) => setJobForm({ ...jobForm, description: e.target.value })} placeholder="Paste the job responsibilities and qualifications…" /><Button type="submit" disabled={busy}><Plus size={16} className="mr-2" />Save job description</Button></form>
          </section>

          {selectedJob && <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-wide text-blue-700">Review before matching</p><h2 className="mt-1 text-lg font-semibold text-slate-900">{selectedJob.title} <span className="font-normal text-slate-500">· {selectedJob.company}</span></h2><p className="mt-1 text-xs text-slate-400">Edit lists with one skill per line. Unknown items remain reviewable.</p></div><div className="flex gap-2"><Button variant="secondary" disabled={extracting || busy} onClick={extractRequirements}><RefreshCw size={15} className={`mr-2 ${extracting ? 'animate-spin' : ''}`} />Re-extract</Button><button type="button" aria-label="Delete saved job" onClick={deleteJob} className="grid h-10 w-10 place-items-center rounded-xl text-slate-400 hover:bg-rose-50 hover:text-rose-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-rose-100"><Trash2 size={17} /></button></div></div>
            <div className="mt-5 grid gap-4 md:grid-cols-3"><TextField label="Required skills" multiline rows={6} value={requiredText} onChange={(e) => setRequiredText(e.target.value)} placeholder="Python&#10;Django" /><TextField label="Preferred skills" multiline rows={6} value={preferredText} onChange={(e) => setPreferredText(e.target.value)} placeholder="Docker&#10;AWS" /><TextField label="Unclassified skills" multiline rows={6} value={unclassifiedText} onChange={(e) => setUnclassifiedText(e.target.value)} placeholder="Review ambiguous items" /></div>
            {!!selectedJob.extraction_warnings?.length && <div className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900"><p className="font-semibold">Extraction notes</p><ul className="mt-1 list-disc pl-5">{selectedJob.extraction_warnings.map((warning) => <li key={warning}>{warning}</li>)}</ul></div>}
            <div className="mt-5 flex flex-wrap items-end justify-between gap-4"><div className="w-full max-w-sm"><label className="block text-sm font-medium text-slate-700" htmlFor="resume-select">Resume profile</label><select id="resume-select" value={selectedResumeId} onChange={(e) => setSelectedResumeId(e.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-50">{resumes.map((resume) => <option key={resume.id} value={resume.id}>{resume.original_filename}{resume.status !== 'ready' ? ` · ${resume.status.replaceAll('_', ' ')}` : ''}</option>)}</select>{!resumes.length && <p className="mt-1 text-xs text-amber-800">Upload a resume before analyzing.</p>}{resumes.length > 0 && resumes.find((resume) => String(resume.id) === String(selectedResumeId))?.status !== 'ready' && <p className="mt-1 text-xs text-amber-800">Review and save this resume profile before matching.</p>}{!selectedJob.requirements_reviewed && <p className="mt-1 text-xs text-amber-800">Save the reviewed job requirements before matching.</p>}</div><div className="flex gap-2"><Button variant="secondary" disabled={busy} onClick={saveRequirements}><Save size={15} className="mr-2" />Save requirements</Button><Button disabled={busy || !resumes.length || !selectedResumeId || !selectedJob.requirements_reviewed || resumes.find((resume) => String(resume.id) === String(selectedResumeId))?.status !== 'ready'} onClick={analyze}>{busy ? 'Analyzing…' : 'Analyze compatibility'}<ArrowRight size={16} className="ml-2" /></Button></div></div>
          </section>}
          {activeMatch && <ScoreCard match={activeMatch} />}
        </div>

        <aside className="space-y-6"><section className="rounded-2xl border border-slate-200 bg-white p-5"><div className="flex items-center justify-between"><div><h2 className="font-semibold text-slate-900">Saved roles</h2><p className="mt-1 text-xs text-slate-500">{jobs.length} job descriptions</p></div><BriefcaseBusiness size={18} className="text-blue-600" /></div>{jobs.length ? <ul className="mt-4 space-y-2">{jobs.map((job) => <li key={job.id}><button type="button" aria-pressed={String(job.id) === selectedJobId} onClick={() => { setSelectedJobId(String(job.id)); setActiveMatch(null) }} className={`flex w-full items-center justify-between gap-3 rounded-xl border px-3 py-3 text-left ${String(job.id) === selectedJobId ? 'border-blue-200 bg-blue-50' : 'border-slate-100 hover:bg-slate-50'}`}><span className="min-w-0"><span className="block truncate text-sm font-semibold text-slate-800">{job.title}</span><span className="mt-0.5 block truncate text-xs text-slate-500">{job.company}</span></span><ChevronRight size={16} className="shrink-0 text-slate-400" /></button></li>)}</ul> : <p className="mt-4 rounded-xl bg-slate-50 p-4 text-sm text-slate-500">Save a job description to begin.</p>}</section>
          <section className="rounded-2xl border border-slate-200 bg-white p-5"><div className="flex items-center justify-between"><div><h2 className="font-semibold text-slate-900">Match history</h2><p className="mt-1 text-xs text-slate-500">Saved analyses</p></div><Activity size={18} className="text-blue-600" /></div>{history.length ? <ul className="mt-4 space-y-2">{history.map((item) => <li key={item.id} className="flex items-center gap-1"><button type="button" onClick={() => openHistory(item.id)} className="min-w-0 flex-1 rounded-xl px-3 py-2.5 text-left hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-100"><span className="block truncate text-sm font-medium text-slate-800">{item.job_title}</span><span className="mt-0.5 block text-xs text-slate-500">{item.overall_score == null ? 'No score available' : `${Math.round(item.overall_score)}% · `}{new Date(item.created_at).toLocaleDateString()}</span></button><button type="button" aria-label={`Delete match for ${item.job_title}`} onClick={() => deleteHistory(item.id)} className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-700"><X size={15} /></button></li>)}</ul> : <p className="mt-4 rounded-xl bg-slate-50 p-4 text-sm text-slate-500">Your completed analyses will appear here.</p>}</section>
          <div className="rounded-2xl bg-[#132343] p-5 text-sm leading-6 text-blue-50"><div className="mb-2 flex items-center gap-2 font-semibold"><Check size={16} />A careful comparison</div><p className="text-blue-100/80">Missing skills mean the saved profile did not show evidence of them. They are not proof that you lack those skills.</p></div>
        </aside>
      </div>}
    </main>
  </div>
}
