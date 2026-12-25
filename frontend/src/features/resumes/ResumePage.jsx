import { useEffect, useState } from 'react'
import { ArrowLeft, FileText, RefreshCw, Trash2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import Brand from '../../components/Brand.jsx'
import Button from '../../components/Button.jsx'
import { api } from '../../lib/api.js'
import { getApiError } from '../../lib/apiErrors.js'
import ResumeProfileEditor from './ResumeProfileEditor.jsx'
import ResumeUpload, { formatFileSize } from './ResumeUpload.jsx'

const statusStyles = {
  review_required: 'bg-blue-50 text-blue-700',
  ready: 'bg-emerald-50 text-emerald-700',
  needs_ocr: 'bg-amber-50 text-amber-800',
  failed: 'bg-rose-50 text-rose-700',
}

function formatDate(value) {
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(new Date(value))
}

function StatusBadge({ status }) {
  const label = { review_required: 'Review needed', ready: 'Ready', needs_ocr: 'OCR needed', failed: 'Needs attention' }[status] || status
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${statusStyles[status] || 'bg-slate-100 text-slate-600'}`}>{label}</span>
}

function ResumeCard({ resume, selected, onSelect, onDelete }) {
  return <article className={`rounded-2xl border bg-white p-4 transition ${selected ? 'border-blue-300 ring-4 ring-blue-50' : 'border-slate-200 hover:border-slate-300'}`}>
    <button type="button" onClick={onSelect} className="w-full text-left focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-100">
      <div className="flex items-start gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-slate-100 text-slate-600"><FileText size={18} /></span><span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold text-slate-900">{resume.original_filename}</span><span className="mt-1 block text-xs text-slate-500">{formatDate(resume.uploaded_at)} · {formatFileSize(resume.file_size)}</span></span></div>
      <span className="mt-3 block"><StatusBadge status={resume.status} /></span>
    </button>
    <div className="mt-3 flex justify-end border-t border-slate-100 pt-2"><button type="button" onClick={onDelete} aria-label={`Delete ${resume.original_filename}`} className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-medium text-slate-500 hover:bg-rose-50 hover:text-rose-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-rose-100"><Trash2 size={14} />Delete</button></div>
  </article>
}

export default function ResumePage() {
  const [resumes, setResumes] = useState([])
  const [selected, setSelected] = useState(null)
  const [loading, setLoading] = useState(true)
  const [loadingSelected, setLoadingSelected] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    let active = true
    api.get('/resumes/').then(({ data }) => {
      if (active) setResumes(data)
    }).catch((requestError) => {
      if (active) setError(getApiError(requestError, 'Your resumes could not be loaded.'))
    }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  async function selectResume(id) {
    setLoadingSelected(true)
    setError('')
    setNotice('')
    try {
      const { data } = await api.get(`/resumes/${id}/`)
      setSelected(data)
    } catch (requestError) {
      setError(getApiError(requestError, 'This resume could not be opened.'))
    } finally {
      setLoadingSelected(false)
    }
  }

  function handleUploaded(resume) {
    setResumes((current) => [resume, ...current])
    setSelected(resume)
    setError('')
    setNotice('Resume uploaded. Review the extracted information and save any corrections.')
  }

  async function deleteResume(resume) {
    if (!window.confirm(`Delete “${resume.original_filename}”? This permanently removes the uploaded PDF and its profile.`)) return
    setError('')
    setNotice('')
    try {
      await api.delete(`/resumes/${resume.id}/`)
      setResumes((current) => current.filter((item) => item.id !== resume.id))
      if (selected?.id === resume.id) setSelected(null)
      setNotice('Resume deleted.')
    } catch (requestError) {
      setError(getApiError(requestError, 'This resume could not be deleted.'))
    }
  }

  function handleSaved(updated) {
    setSelected(updated)
    setResumes((current) => current.map((resume) => resume.id === updated.id ? updated : resume))
  }

  return <main className="min-h-screen bg-slate-50">
    <header className="border-b border-slate-200 bg-white"><div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 sm:px-8"><Brand /><Link to="/dashboard" className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-100"><ArrowLeft size={16} />Dashboard</Link></div></header>
    <div className="mx-auto max-w-7xl px-5 py-8 sm:px-8 lg:py-10">
      <div className="mb-7"><p className="text-sm font-semibold text-blue-600">YOUR CAREER PROFILE</p><h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950">Resume intelligence</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">Upload a PDF to extract skills and resume sections. Review every suggestion and save your own corrections.</p></div>
      <ResumeUpload onUploaded={handleUploaded} />
      {error && <p role="alert" className="mt-5 rounded-xl border border-rose-100 bg-rose-50 px-4 py-3 text-sm text-rose-800">{error}</p>}
      {notice && <p role="status" className="mt-5 rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</p>}

      <div className="mt-8 grid items-start gap-6 lg:grid-cols-[340px_minmax(0,1fr)]">
        <section aria-labelledby="resume-list-heading"><div className="mb-3 flex items-center justify-between"><h2 id="resume-list-heading" className="font-semibold text-slate-900">Your resumes</h2>{!loading && <span className="text-xs text-slate-400">{resumes.length} saved</span>}</div>
          {loading ? <div className="rounded-2xl border border-slate-200 bg-white p-5 text-sm text-slate-500">Loading your resumes…</div>
            : resumes.length === 0 ? <div className="rounded-2xl border border-slate-200 bg-white p-6"><span className="grid h-11 w-11 place-items-center rounded-xl bg-slate-100 text-slate-500"><FileText size={19} /></span><h3 className="mt-4 font-semibold text-slate-900">No resumes yet</h3><p className="mt-1 text-sm leading-6 text-slate-500">Choose a PDF above to create your first editable career profile.</p></div>
              : <div className="space-y-3">{resumes.map((resume) => <ResumeCard key={resume.id} resume={resume} selected={selected?.id === resume.id} onSelect={() => selectResume(resume.id)} onDelete={() => deleteResume(resume)} />)}</div>}
        </section>

        <section aria-label="Selected resume profile" className="min-w-0">
          {loadingSelected ? <div className="rounded-2xl border border-slate-200 bg-white p-8 text-sm text-slate-500"><RefreshCw size={16} className="mr-2 inline animate-spin" />Loading resume profile…</div>
            : selected ? <div><div className="mb-4 flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between"><div className="min-w-0"><h2 className="truncate font-semibold text-slate-900">{selected.original_filename}</h2><div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500"><span>Uploaded {formatDate(selected.uploaded_at)}</span><span>·</span><StatusBadge status={selected.status} /></div></div><Button variant="secondary" className="shrink-0" onClick={() => deleteResume(selected)}><Trash2 size={15} className="mr-2" />Delete resume</Button></div>
              {selected.status_message && <p className={`mb-4 rounded-xl px-4 py-3 text-sm leading-6 ${selected.status === 'needs_ocr' ? 'bg-amber-50 text-amber-900' : selected.status === 'failed' ? 'bg-rose-50 text-rose-800' : 'bg-slate-100 text-slate-700'}`}>{selected.status_message}</p>}
              <ResumeProfileEditor key={selected.id} resume={selected} onSaved={handleSaved} />
            </div>
              : <div className="hidden min-h-56 rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center lg:grid lg:place-items-center"><div><h2 className="font-semibold text-slate-900">Select a resume to review</h2><p className="mt-2 text-sm text-slate-500">Your extracted details and editable profile will appear here.</p></div></div>}
        </section>
      </div>
    </div>
  </main>
}
