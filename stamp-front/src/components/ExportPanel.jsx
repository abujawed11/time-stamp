import { useState, useRef } from 'react'

export default function ExportPanel({ timestamps, surahNumber, reciter, onSavedToProject, onImport }) {
  const [copied, setCopied] = useState(false)
  const [saveStatus, setSaveStatus] = useState(null) // null | 'saving' | 'saved' | 'error'
  const [importError, setImportError] = useState(null)
  const [showPaste, setShowPaste] = useState(false)
  const [pasteText, setPasteText] = useState('')
  const fileInputRef = useRef(null)

  function parseAndLoad(text) {
    const json = JSON.parse(text)
    if (!Array.isArray(json.timestamps)) throw new Error('Invalid format: missing timestamps array')
    return json.timestamps.map(ts => ({
      ayah: ts.ayah,
      time: ts.time,
      count: ts.ayahEnd ? ts.ayahEnd - ts.ayah + 1 : 1,
    }))
  }

  function handlePasteLoad() {
    try {
      const parsed = parseAndLoad(pasteText)
      onImport(parsed)
      setPasteText('')
      setShowPaste(false)
      setImportError(null)
    } catch (err) {
      setImportError(err.message)
      setTimeout(() => setImportError(null), 4000)
    }
  }

  function handleImport(e) {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (ev) => {
      try {
        const parsed = parseAndLoad(ev.target.result)
        onImport(parsed)
        setImportError(null)
      } catch (err) {
        setImportError(err.message)
        setTimeout(() => setImportError(null), 4000)
      }
    }
    reader.readAsText(file)
    e.target.value = ''
  }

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
        {/* Import JSON */}
        <input ref={fileInputRef} type="file" accept=".json" className="hidden" onChange={handleImport} />
        <button
          onClick={() => fileInputRef.current?.click()}
          className="flex items-center gap-1.5 bg-gray-600 hover:bg-gray-500 text-white text-sm px-3 py-2 rounded-lg transition"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
          </svg>
          Import JSON
        </button>
        <button
          onClick={() => { setShowPaste(v => !v); setImportError(null) }}
          className={`flex items-center gap-1.5 text-white text-sm px-3 py-2 rounded-lg transition ${showPaste ? 'bg-gray-500' : 'bg-gray-600 hover:bg-gray-500'}`}
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
          </svg>
          Paste JSON
        </button>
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
      {showPaste && (
        <div className="space-y-2">
          <textarea
            value={pasteText}
            onChange={(e) => setPasteText(e.target.value)}
            placeholder='Paste JSON here, e.g. {"surah":1,"timestamps":[...]}'
            rows={5}
            className="w-full bg-gray-700 text-gray-200 text-xs font-mono px-3 py-2 rounded-lg outline-none focus:ring-1 focus:ring-emerald-500 resize-y placeholder-gray-500"
          />
          <div className="flex gap-2">
            <button
              onClick={handlePasteLoad}
              disabled={!pasteText.trim()}
              className="flex items-center gap-1.5 bg-emerald-700 hover:bg-emerald-600 disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm px-3 py-1.5 rounded-lg transition"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
              Load
            </button>
            <button
              onClick={() => { setShowPaste(false); setPasteText(''); setImportError(null) }}
              className="text-gray-400 hover:text-white text-sm px-3 py-1.5 rounded-lg transition"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
      {importError && (
        <p className="text-red-400 text-xs">{importError}</p>
      )}
    </div>
  )
}
