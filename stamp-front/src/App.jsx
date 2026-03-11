import { useState, useRef, useEffect } from 'react'
import AudioUploader from './components/AudioUploader'
import SurahSelector from './components/SurahSelector'
import WaveformPlayer from './components/WaveformPlayer'
import AudioControls from './components/AudioControls'
import TimestampControls from './components/TimestampControls'
import TimestampList from './components/TimestampList'
import ExportPanel from './components/ExportPanel'
import QuranPageViewer from './components/QuranPageViewer'
import { SURAH_START_PAGES } from './data/surahPages'

export default function App() {
  const [audio, setAudio] = useState(null)
  const [timestamps, setTimestamps] = useState([])
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [speed, setSpeed] = useState(1)
  const [offset, setOffset] = useState(0)
  const [surahNumber, setSurahNumber] = useState(1)
  const [reciter, setReciter] = useState('Alafasy_128kbps')
  const [zoom, setZoom] = useState(0)
  const [showQuranPage, setShowQuranPage] = useState(false)
  const [showManualUpload, setShowManualUpload] = useState(false)
  const [audioLoading, setAudioLoading] = useState(false)
  const [audioLoadProgress, setAudioLoadProgress] = useState(0)
  const [restoredCount, setRestoredCount] = useState(null) // non-null = show restore banner

  const waveRef = useRef(null)

  // ── localStorage helpers ──────────────────────────────────────────────────
  const storageKey = (num) => `stamp_progress_${num}`

  function saveProgress(num, ts) {
    if (!num || ts.length === 0) return
    localStorage.setItem(storageKey(num), JSON.stringify({ surahNumber: num, timestamps: ts, savedAt: Date.now() }))
  }

  function loadProgress(num) {
    try {
      const raw = localStorage.getItem(storageKey(num))
      return raw ? JSON.parse(raw) : null
    } catch { return null }
  }

  function clearProgress(num) {
    localStorage.removeItem(storageKey(num))
  }

  // Auto-save whenever timestamps change
  useEffect(() => {
    if (audio && timestamps.length > 0) saveProgress(surahNumber, timestamps)
  }, [timestamps])

  const ZOOM_MIN = 0
  const ZOOM_MAX = 500
  const ZOOM_STEP = 50

  function handleZoomChange(value) {
    const clamped = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, value))
    setZoom(clamped)
    waveRef.current?.zoom(clamped)
  }

  // Keyboard shortcuts
  useEffect(() => {
    function handleKey(e) {
      if (!audio) return
      const tag = e.target.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA') return

      if (e.code === 'Space') {
        e.preventDefault()
        handlePlayPause()
      } else if (e.code === 'KeyT') {
        e.preventDefault()
        handleAddTimestamp()
      } else if (e.code === 'KeyZ') {
        e.preventDefault()
        handleUndo()
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault()
        handleJump(-2)
      } else if (e.code === 'ArrowRight') {
        e.preventDefault()
        handleJump(2)
      }
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [audio, timestamps, offset, currentTime])

  function handleFileLoad(audioData) {
    setAudio(audioData)
    setTimestamps([])
    setIsPlaying(false)
    setCurrentTime(0)
    setDuration(0)
    setZoom(0)
    setShowManualUpload(false)
  }

  async function handleSurahSelect({ url, name, surahNumber: num }) {
    setAudioLoading(true)
    setAudioLoadProgress(0)
    try {
      const response = await fetch(url)
      const total = parseInt(response.headers.get('Content-Length') || '0', 10)
      const reader = response.body.getReader()
      const chunks = []
      let received = 0
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        chunks.push(value)
        received += value.length
        if (total) setAudioLoadProgress(Math.round((received / total) * 100))
      }
      const blob = new Blob(chunks, { type: 'audio/mpeg' })
      const blobUrl = URL.createObjectURL(blob)
      setSurahNumber(num)
      setShowQuranPage(true)
      handleFileLoad({ url: blobUrl, blob, name })
      // Restore saved progress if any
      const saved = loadProgress(num)
      if (saved?.timestamps?.length > 0) {
        setTimestamps(saved.timestamps)
        setRestoredCount(saved.timestamps.length)
      }
    } catch (err) {
      console.error('Failed to load audio:', err)
    } finally {
      setAudioLoading(false)
      setAudioLoadProgress(0)
    }
  }

  function handlePlayPause() {
    if (!waveRef.current) return
    waveRef.current.playPause()
    setIsPlaying((prev) => !prev)
  }

  function handleJump(seconds) {
    if (!waveRef.current) return
    const newTime = currentTime + seconds
    waveRef.current.seek(newTime)
  }

  function handleSpeedChange(s) {
    setSpeed(s)
    waveRef.current?.setPlaybackRate(s)
  }

  // Recalculate ayah numbers after sort, respecting each entry's count
  function renumber(list) {
    const sorted = [...list].sort((a, b) => a.time - b.time)
    let n = 1
    return sorted.map((ts) => {
      const result = { ...ts, ayah: n }
      n += ts.count ?? 1
      return result
    })
  }

  function handleAddTimestamp() {
    if (!waveRef.current) return
    const rawTime = waveRef.current.getCurrentTime()
    const correctedTime = Math.max(0, rawTime + offset / 1000)
    const updated = [...timestamps, { ayah: 0, count: 1, time: parseFloat(correctedTime.toFixed(3)) }]
    setTimestamps(renumber(updated))
  }

  function handleUndo() {
    setTimestamps((prev) => renumber(prev.slice(0, -1)))
  }

  function handleDelete(ayah) {
    setTimestamps(renumber(timestamps.filter((ts) => ts.ayah !== ayah)))
  }

  function handleEdit(ayah, newTime) {
    const updated = timestamps.map((ts) =>
      ts.ayah === ayah ? { ...ts, time: parseFloat(newTime.toFixed(3)) } : ts
    )
    setTimestamps(renumber(updated))
  }

  function handleCountChange(ayah, delta) {
    const updated = timestamps.map((ts) =>
      ts.ayah === ayah ? { ...ts, count: Math.max(1, (ts.count ?? 1) + delta) } : ts
    )
    setTimestamps(renumber(updated))
  }

  function handleSeek(time) {
    waveRef.current?.seek(time)
    setCurrentTime(time)
  }

  return (
    <div className="min-h-screen bg-gray-900 text-white">
      {/* Header */}
      <header className="bg-gray-800 border-b border-gray-700 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-emerald-600 rounded-lg flex items-center justify-center">
            <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 20 20">
              <path d="M18 3a1 1 0 00-1.196-.98l-10 2A1 1 0 006 5v9.114A4.369 4.369 0 005 14c-1.657 0-3 .895-3 2s1.343 2 3 2 3-.895 3-2V7.82l8-1.6v5.894A4.37 4.37 0 0015 12c-1.657 0-3 .895-3 2s1.343 2 3 2 3-.895 3-2V3z" />
            </svg>
          </div>
          <div>
            <h1 className="font-bold text-lg leading-none">Surah Timestamp Creator</h1>
            <p className="text-gray-400 text-xs">Manual timestamp editor</p>
          </div>
        </div>

        <div className="flex items-center gap-3 text-sm">
          <div className="flex items-center gap-1.5">
            <label className="text-gray-400">Surah:</label>
            <input
              type="number" min={1} max={114}
              value={surahNumber}
              onChange={(e) => setSurahNumber(Number(e.target.value))}
              className="w-16 bg-gray-700 text-white px-2 py-1 rounded outline-none focus:ring-1 focus:ring-emerald-500 text-center"
            />
          </div>
          <div className="flex items-center gap-1.5">
            <label className="text-gray-400">Reciter:</label>
            <select
              value={reciter}
              onChange={(e) => setReciter(e.target.value)}
              className="bg-gray-700 text-white text-sm px-2 py-1 rounded outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer"
            >
              <option value="Alafasy_128kbps">Mishary Alafasy</option>
              <option value="AbdullaahJuhaynee_128kbps">Abdullaah Al-Juhaynee</option>
              <option value="Abdurrahmaan_As-Sudais_192kbps">Abdurrahmaan As-Sudais</option>
            </select>
          </div>

          {/* Quran page toggle — in header */}
          {audio && (
            <button
              onClick={() => setShowQuranPage((v) => !v)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs transition
                ${showQuranPage
                  ? 'bg-emerald-700 border-emerald-600 text-white'
                  : 'bg-gray-700 border-gray-600 text-gray-300 hover:border-emerald-500 hover:text-white'
                }`}
              title="Toggle Quran page viewer"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
              </svg>
              Quran Page
            </button>
          )}
        </div>
      </header>

      <main className="px-4 py-6">
        {!audio ? (
          audioLoading ? (
            /* ── Loading screen ── */
            <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
              <div className="w-16 h-16 rounded-full border-4 border-gray-700 border-t-emerald-500 animate-spin" />
              <p className="text-white font-medium">Loading audio...</p>
              {audioLoadProgress > 0 && (
                <div className="w-64">
                  <div className="flex justify-between text-xs text-gray-400 mb-1">
                    <span>Downloading</span>
                    <span>{audioLoadProgress}%</span>
                  </div>
                  <div className="h-1.5 bg-gray-700 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-emerald-500 rounded-full transition-all duration-200"
                      style={{ width: `${audioLoadProgress}%` }}
                    />
                  </div>
                </div>
              )}
            </div>
          ) : showManualUpload ? (
            <div className="space-y-3">
              <button
                onClick={() => setShowManualUpload(false)}
                className="flex items-center gap-1.5 text-sm text-gray-400 hover:text-white transition"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
                Back to surah list
              </button>
              <AudioUploader onFileLoad={handleFileLoad} />
            </div>
          ) : (
            <SurahSelector
              onSelect={handleSurahSelect}
              onManualUpload={() => setShowManualUpload(true)}
            />
          )
        ) : (
          <div className="flex gap-5 items-start">

            {/* ── Left: main editor ── */}
            <div className="flex-1 min-w-0 space-y-5">
            <div className="flex items-center justify-between text-sm">
              <div className="flex items-center gap-2 text-gray-300">
                <svg className="w-4 h-4 text-emerald-400" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M18 3a1 1 0 00-1.196-.98l-10 2A1 1 0 006 5v9.114A4.369 4.369 0 005 14c-1.657 0-3 .895-3 2s1.343 2 3 2 3-.895 3-2V7.82l8-1.6v5.894A4.37 4.37 0 0015 12c-1.657 0-3 .895-3 2s1.343 2 3 2 3-.895 3-2V3z" />
                </svg>
                <span className="font-medium">{audio.name}</span>
              </div>
              <button
                onClick={() => { setAudio(null); setTimestamps([]); setShowManualUpload(false) }}
                className="flex items-center gap-1.5 text-sm text-gray-400 hover:text-white bg-gray-800 hover:bg-gray-700 border border-gray-700 px-3 py-1.5 rounded-lg transition"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
                Change Surah
              </button>
            </div>

            {/* ── Restore banner ── */}
            {restoredCount !== null && (
              <div className="flex items-center justify-between bg-emerald-900/50 border border-emerald-700 text-emerald-300 text-sm px-4 py-2.5 rounded-lg">
                <div className="flex items-center gap-2">
                  <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                  </svg>
                  Restored <strong className="text-emerald-200">{restoredCount} timestamps</strong> from last session
                </div>
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => { setTimestamps([]); clearProgress(surahNumber); setRestoredCount(null) }}
                    className="text-emerald-400 hover:text-red-400 transition text-xs"
                  >
                    Clear
                  </button>
                  <button
                    onClick={() => setRestoredCount(null)}
                    className="text-emerald-500 hover:text-white transition"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              </div>
            )}

            <div className="bg-gray-800 rounded-xl overflow-hidden">
              {/* Zoom toolbar */}
              <div className="flex items-center gap-2 px-3 pt-2 pb-1">
                <span className="text-gray-400 text-xs">Zoom:</span>
                <button
                  onClick={() => handleZoomChange(zoom - ZOOM_STEP)}
                  disabled={zoom <= ZOOM_MIN}
                  className="w-6 h-6 flex items-center justify-center rounded bg-gray-700 hover:bg-gray-600 disabled:opacity-30 disabled:cursor-not-allowed text-white text-sm transition"
                  title="Zoom out"
                >−</button>
                <input
                  type="range"
                  min={ZOOM_MIN} max={ZOOM_MAX} step={ZOOM_STEP}
                  value={zoom}
                  onChange={(e) => handleZoomChange(Number(e.target.value))}
                  className="flex-1 accent-emerald-500 h-1"
                />
                <button
                  onClick={() => handleZoomChange(zoom + ZOOM_STEP)}
                  disabled={zoom >= ZOOM_MAX}
                  className="w-6 h-6 flex items-center justify-center rounded bg-gray-700 hover:bg-gray-600 disabled:opacity-30 disabled:cursor-not-allowed text-white text-sm transition"
                  title="Zoom in"
                >+</button>
                <span className="text-gray-500 text-xs w-16 text-right">
                  {zoom === 0 ? 'Fit' : `${zoom}px/s`}
                </span>
                {zoom > 0 && (
                  <button
                    onClick={() => handleZoomChange(0)}
                    className="text-xs text-gray-400 hover:text-white transition"
                    title="Reset zoom"
                  >Reset</button>
                )}
              </div>

              {/* Waveform */}
              <WaveformPlayer
                ref={waveRef}
                audioUrl={audio.url}
                audioBlob={audio.blob ?? null}
                timestamps={timestamps}
                currentTime={currentTime}
                duration={duration}
                onReady={(dur) => setDuration(dur)}
                onTimeUpdate={(t) => setCurrentTime(t)}
                onMarkerEdit={handleEdit}
              />
            </div>

            <AudioControls
              isPlaying={isPlaying}
              currentTime={currentTime}
              duration={duration}
              speed={speed}
              onPlayPause={handlePlayPause}
              onJump={handleJump}
              onSpeedChange={handleSpeedChange}
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-4">
                <TimestampControls
                  offset={offset}
                  canUndo={timestamps.length > 0}
                  onAddTimestamp={handleAddTimestamp}
                  onUndo={handleUndo}
                  onOffsetChange={setOffset}
                />
                <ExportPanel
                  timestamps={timestamps}
                  surahNumber={surahNumber}
                  reciter={reciter}
                  onSavedToProject={() => clearProgress(surahNumber)}
                  onImport={(parsed) => setTimestamps(renumber(parsed))}
                />
              </div>
              <TimestampList
                timestamps={timestamps}
                onDelete={handleDelete}
                onEdit={handleEdit}
                onSeek={handleSeek}
                onCountChange={handleCountChange}
              />
            </div>
            </div>

            {/* ── Right: Quran page sticky sidebar ── */}
            {showQuranPage && (
              <div className="w-120 shrink-0 sticky top-4 self-start">
                <QuranPageViewer surahStartPage={SURAH_START_PAGES[surahNumber] ?? 1} />
              </div>
            )}

          </div>
        )}
      </main>
    </div>
  )
}
