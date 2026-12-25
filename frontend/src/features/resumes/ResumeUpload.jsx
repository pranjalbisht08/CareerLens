import { useRef, useState } from 'react'
import { FileUp } from 'lucide-react'
import Button from '../../components/Button.jsx'
import { api } from '../../lib/api.js'
import { getApiError } from '../../lib/apiErrors.js'

const MAX_FILE_SIZE = 5 * 1024 * 1024

export function formatFileSize(size) {
  if (size < 1024 * 1024) return `${Math.max(1, Math.round(size / 1024))} KB`
  return `${(size / (1024 * 1024)).toFixed(1)} MB`
}

export default function ResumeUpload({ onUploaded }) {
  const inputRef = useRef(null)
  const [file, setFile] = useState(null)
  const [error, setError] = useState('')
  const [progress, setProgress] = useState(0)
  const [uploading, setUploading] = useState(false)

  function selectFile(event) {
    const chosen = event.target.files?.[0] || null
    setError('')
    setFile(null)
    if (!chosen) return
    if (!chosen.name.toLowerCase().endsWith('.pdf')) {
      setError('Choose a PDF file with a .pdf extension.')
      event.target.value = ''
      return
    }
    if (chosen.size > MAX_FILE_SIZE) {
      setError('The file is larger than 5 MB. Choose a smaller PDF.')
      event.target.value = ''
      return
    }
    setFile(chosen)
  }

  async function handleUpload(event) {
    event.preventDefault()
    if (!file) return
    const body = new FormData()
    body.append('file', file)
    setUploading(true)
    setProgress(0)
    setError('')
    try {
      const { data } = await api.post('/resumes/', body, {
        onUploadProgress: (progressEvent) => {
          if (progressEvent.total) setProgress(Math.round((progressEvent.loaded / progressEvent.total) * 100))
        },
      })
      setFile(null)
      if (inputRef.current) inputRef.current.value = ''
      onUploaded(data)
    } catch (requestError) {
      setError(getApiError(requestError, 'The resume could not be uploaded.'))
    } finally {
      setUploading(false)
    }
  }

  return <form onSubmit={handleUpload} className="rounded-2xl border border-dashed border-blue-200 bg-blue-50/60 p-5 sm:p-6">
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white text-blue-600 shadow-sm"><FileUp size={19} /></span>
        <div><h2 className="font-semibold text-slate-900">Add a resume</h2><p className="mt-1 text-sm text-slate-500">PDF only · Up to 5 MB. Scanned PDFs may need OCR.</p>
          {file && <p className="mt-2 text-sm font-medium text-blue-700">{file.name} <span className="font-normal text-slate-500">· {formatFileSize(file.size)}</span></p>}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <input ref={inputRef} type="file" accept="application/pdf,.pdf" onChange={selectFile} aria-label="Choose a PDF resume" className="block w-full max-w-xs text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-white file:px-3 file:py-2 file:text-sm file:font-semibold file:text-slate-700 hover:file:bg-slate-100" />
        <Button type="submit" disabled={!file || uploading}>{uploading ? `Uploading${progress ? ` ${progress}%` : '…'}` : 'Upload PDF'}</Button>
      </div>
    </div>
    {uploading && <div className="mt-4 h-2 overflow-hidden rounded-full bg-white"><div className="h-full rounded-full bg-blue-600 transition-[width]" style={{ width: `${progress}%` }} /></div>}
    {error && <p role="alert" className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">{error}</p>}
  </form>
}
