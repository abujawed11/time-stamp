import { useState } from 'react'

export default function ExportPanel({ timestamps, surahNumber, reciter, onSavedToProject }) {
  const [copied, setCopied] = useState(false)
  const [saveStatus, setSaveStatus] = useState(null) // null | 'saving' | 'saved' | 'error'

  function serializeTs(ts) {
    const count = ts.count ?? 1
    const entry = { ayah: ts.ayah, time: ts.time }
    if (count > 1) entry.ayahEnd = ts.ayah + count - 1
    return entry
  }

  const jsonData = {
    surah: surahNumber,
    reciter: reciter || 'Unknown',
    timestamps: timestamps.map(serializeTs),
  }

  function downloadJSON() {
    const blob = new Blob([JSON.stringify(jsonData, null, 2)], { type: 'application/json' })
    download(blob, `surah_${surahNumber}_timestamps.json`)
  }

  function downloadCSV() {
    const hasMerged = timestamps.some(ts => (ts.count ?? 1) > 1)
    const header = hasMerged ? 'ayah,ayahEnd,time\n' : 'ayah,time\n'
    const rows = timestamps.map((ts) => {
      const count = ts.count ?? 1
      return hasMerged
        ? `${ts.ayah},${count > 1 ? ts.ayah + count - 1 : ''},${ts.time}`
        : `${ts.ayah},${ts.time}`
    }).join('\n')
    const blob = new Blob([header + rows], { type: 'text/csv' })
    download(blob, `surah_${surahNumber}_timestamps.csv`)
  }

  function downloadJS() {
    const code = `export const timestamps = ${JSON.stringify(timestamps.map(serializeTs), null, 2)}\n`
    const blob = new Blob([code], { type: 'text/javascript' })
    download(blob, `surah_${surahNumber}_timestamps.js`)
  }

  function copyJSON() {
    navigator.clipboard.writeText(JSON.stringify(jsonData, null, 2))
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  async function saveToQuranProject() {
    setSaveStatus('saving')
    try {
      const res = await fetch('/api/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ surahNumber, data: jsonData }),
      })
      if (!res.ok) throw new Error(await res.text())
      setSaveStatus('saved')
      onSavedToProject?.()
      setTimeout(() => setSaveStatus(null), 3000)
    } catch {
      setSaveStatus('error')
      setTimeout(() => setSaveStatus(null), 3000)
    }
  }

  function download(blob, filename) {
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="bg-gray-800 rounded-xl p-4 space-y-3">
      <h2 className="text-gray-200 font-semibold text-sm uppercase tracking-wide">Export</h2>
      <div className="flex flex-wrap gap-2">
        <button
          onClick={downloadJSON}
          disabled={timestamps.length === 0}
          className="flex items-center gap-1.5 bg-blue-700 hover:bg-blue-600 disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm px-3 py-2 rounded-lg transition"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          JSON
        </button>

        <button
          onClick={downloadCSV}
          disabled={timestamps.length === 0}
          className="flex items-center gap-1.5 bg-purple-700 hover:bg-purple-600 disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm px-3 py-2 rounded-lg transition"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          CSV
        </button>

        <button
          onClick={downloadJS}
          disabled={timestamps.length === 0}
          className="flex items-center gap-1.5 bg-yellow-700 hover:bg-yellow-600 disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm px-3 py-2 rounded-lg transition"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
          </svg>
          JS
        </button>

        <button
          onClick={saveToQuranProject}
          disabled={timestamps.length === 0}
          className={`flex items-center gap-1.5 text-white text-sm px-3 py-2 rounded-lg transition disabled:opacity-40 disabled:cursor-not-allowed ${
            saveStatus === 'saved' ? 'bg-emerald-700' :
            saveStatus === 'error' ? 'bg-red-700' :
            'bg-emerald-800 hover:bg-emerald-700'
          }`}
        >
          {saveStatus === 'saving' ? (
            <>
              <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"/>
              </svg>
              Saving...
            </>
          ) : saveStatus === 'saved' ? (
            <>
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
              Saved!
            </>
          ) : saveStatus === 'error' ? (
            <>
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
              Error
            </>
          ) : (
            <>
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4" />
              </svg>
              Save to Quran Project
            </>
          )}
        </button>

        <button
          onClick={copyJSON}
          disabled={timestamps.length === 0}
          className="flex items-center gap-1.5 bg-gray-700 hover:bg-gray-600 disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm px-3 py-2 rounded-lg transition ml-auto"
        >
          {copied ? (
            <>
              <svg className="w-4 h-4 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
              Copied!
            </>
          ) : (
            <>
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
              Copy JSON
            </>
          )}
        </button>
      </div>
    </div>
  )
}
