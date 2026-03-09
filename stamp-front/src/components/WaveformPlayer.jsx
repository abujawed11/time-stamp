import { useEffect, useRef, useImperativeHandle, forwardRef, useState } from 'react'
import WaveSurfer from 'wavesurfer.js'

const WaveformPlayer = forwardRef(function WaveformPlayer(
  { audioUrl, audioBlob, timestamps, onReady, onTimeUpdate, onMarkerEdit, currentTime, duration },
  ref
) {
  const outerRef = useRef(null)
  const waveContainerRef = useRef(null)
  const wsRef = useRef(null)
  const wrapperRef = useRef(null)       // ws.getWrapper() — inner div whose width = zoom * duration
  const [totalWidth, setTotalWidth] = useState(0)   // tracks waveform width reactively
  const [scrollLeft, setScrollLeft] = useState(0)   // tracks horizontal scroll reactively
  const [isDragging, setIsDragging] = useState(false)
  const [waveLoading, setWaveLoading] = useState(false)
  const [waveProgress, setWaveProgress] = useState(0)
  const [draggingMarker, setDraggingMarker] = useState(null)

  useImperativeHandle(ref, () => ({
    play: () => wsRef.current?.play(),
    pause: () => wsRef.current?.pause(),
    playPause: () => wsRef.current?.playPause(),
    getCurrentTime: () => wsRef.current?.getCurrentTime() ?? 0,
    getDuration: () => wsRef.current?.getDuration() ?? 0,
    seek: (seconds) => {
      const ws = wsRef.current
      if (!ws) return
      const dur = ws.getDuration()
      if (dur > 0) ws.seekTo(Math.max(0, Math.min(1, seconds / dur)))
    },
    setPlaybackRate: (rate) => wsRef.current?.setPlaybackRate(rate),
    isPlaying: () => wsRef.current?.isPlaying() ?? false,
    zoom: (pxPerSec) => wsRef.current?.zoom(pxPerSec),
  }))

  useEffect(() => {
    if (!audioUrl || !waveContainerRef.current) return

    const container = waveContainerRef.current
    let cleanup = () => {}

    const ws = WaveSurfer.create({
      container,
      waveColor: '#4ade80',
      progressColor: '#16a34a',
      cursorColor: 'transparent',
      cursorWidth: 0,
      height: 100,
      barWidth: 2,
      barGap: 1,
      barRadius: 2,
      normalize: true,
    })

    setWaveLoading(true)
    setWaveProgress(0)
    ws.on('loading', (pct) => setWaveProgress(pct))

    // Use loadBlob when a Blob is available — gives WaveSurfer direct access
    // to the audio data for waveform rendering, bypassing any URL fetch issues
    if (audioBlob) {
      ws.loadBlob(audioBlob)
    } else {
      ws.load(audioUrl)
    }

    ws.on('ready', () => {
      setWaveLoading(false)
      wsRef.current = ws

      const wrapper = ws.getWrapper()
      wrapperRef.current = wrapper

      // Set initial width
      setTotalWidth(wrapper.scrollWidth)

      // ResizeObserver fires whenever zoom changes the wrapper width
      const ro = new ResizeObserver(() => {
        setTotalWidth(wrapper.scrollWidth)
      })
      ro.observe(wrapper)

      // wrapper.parentElement is the scroll container inside WaveSurfer's Shadow DOM.
      // Scroll events don't cross shadow boundaries, so we attach directly to it.
      const scrollEl = wrapper.parentElement
      const onScroll = () => setScrollLeft(scrollEl.scrollLeft)
      scrollEl?.addEventListener('scroll', onScroll)

      cleanup = () => {
        ro.disconnect()
        scrollEl?.removeEventListener('scroll', onScroll)
      }

      onReady?.(ws.getDuration())
    })

    ws.on('audioprocess', () => onTimeUpdate?.(ws.getCurrentTime()))
    ws.on('seek', () => onTimeUpdate?.(ws.getCurrentTime()))

    return () => {
      cleanup()
      ws.destroy()
      wsRef.current = null
      wrapperRef.current = null
      setTotalWidth(0)
      setScrollLeft(0)
      setWaveLoading(false)
      setWaveProgress(0)
    }
  }, [audioUrl, audioBlob])

  // Cursor pixel position in the visible area
  const cursorPx = duration > 0 && totalWidth > 0
    ? (currentTime / duration) * totalWidth - scrollLeft
    : -1

  // --- Drag via Pointer Capture — reliable, no window listeners needed ---
  function handlePointerDown(e) {
    e.preventDefault()
    e.currentTarget.setPointerCapture(e.pointerId)
    setIsDragging(true)
  }

  function handlePointerMove(e) {
    if (e.buttons === 0 || !outerRef.current || !wsRef.current || !wrapperRef.current) return
    const rect = outerRef.current.getBoundingClientRect()
    const currentScroll = wrapperRef.current.parentElement?.scrollLeft ?? 0
    const mouseX = e.clientX - rect.left + currentScroll
    const total = wrapperRef.current.scrollWidth
    const ratio = Math.max(0, Math.min(1, mouseX / total))
    wsRef.current.seekTo(ratio)
  }

  function handlePointerUp(e) {
    e.currentTarget.releasePointerCapture(e.pointerId)
    setIsDragging(false)
  }

  // ── Marker drag ───────────────────────────────────────────────────────────
  function markerPxToTime(clientX) {
    if (!outerRef.current || !wrapperRef.current) return null
    const rect = outerRef.current.getBoundingClientRect()
    const scroll = wrapperRef.current.parentElement?.scrollLeft ?? 0
    const mouseX = clientX - rect.left + scroll
    const total = wrapperRef.current.scrollWidth
    const ratio = Math.max(0, Math.min(1, mouseX / total))
    return parseFloat((ratio * (wsRef.current?.getDuration() ?? 0)).toFixed(3))
  }

  function handleMarkerPointerDown(e, ayah) {
    e.stopPropagation()
    e.currentTarget.setPointerCapture(e.pointerId)
    setDraggingMarker(ayah)
  }

  function handleMarkerPointerMove(e, ayah) {
    if (e.buttons === 0 || draggingMarker !== ayah) return
    const newTime = markerPxToTime(e.clientX)
    if (newTime !== null) onMarkerEdit?.(ayah, newTime)
  }

  function handleMarkerPointerUp(e) {
    e.currentTarget.releasePointerCapture(e.pointerId)
    setDraggingMarker(null)
  }

  return (
    <div ref={outerRef} className="relative select-none">
      {/* WaveSurfer mounts here */}
      <div ref={waveContainerRef} className="w-full bg-gray-800" />

      {/* Waveform decode loading overlay */}
      {waveLoading && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-gray-800 gap-2">
          <div className="flex items-center gap-2 text-gray-300 text-sm">
            <svg className="w-4 h-4 animate-spin text-emerald-400" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"/>
            </svg>
            Rendering waveform{waveProgress > 0 ? ` — ${waveProgress}%` : '…'}
          </div>
          {waveProgress > 0 && (
            <div className="w-48 h-1 bg-gray-700 rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-500 rounded-full transition-all duration-150"
                style={{ width: `${waveProgress}%` }}
              />
            </div>
          )}
        </div>
      )}

      {/* Cursor vertical line */}
      {cursorPx >= 0 && (
        <div
          className="absolute top-0 h-full w-0.5 bg-yellow-400 opacity-90 pointer-events-none"
          style={{ left: `${cursorPx}px`, transform: 'translateX(-50%)' }}
        />
      )}

      {/* Drag handle circle — at top, pointer capture drag */}
      {cursorPx >= 0 && (
        <div
          className={`absolute z-10 w-4 h-4 rounded-full bg-yellow-400 border-2 border-white shadow-lg transition-transform duration-75
            ${isDragging ? 'cursor-grabbing scale-125 ring-2 ring-yellow-300/60' : 'cursor-grab hover:scale-110'}`}
          style={{ left: `${cursorPx}px`, top: '4px', transform: 'translateX(-50%)' }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
        />
      )}

      {/* Timestamp markers — draggable */}
      {timestamps.length > 0 && duration > 0 && totalWidth > 0 && (
        <div className="absolute top-0 left-0 right-0 h-full overflow-hidden pointer-events-none">
          {timestamps.map((ts) => {
            const px = (ts.time / duration) * totalWidth - scrollLeft
            const isMe = draggingMarker === ts.ayah
            return (
              <div
                key={ts.ayah}
                className={`absolute top-0 h-full pointer-events-auto select-none
                  ${isMe ? 'cursor-ew-resize z-20' : 'cursor-ew-resize z-10'}`}
                style={{ left: `${px}px`, transform: 'translateX(-50%)', width: '16px' }}
                onPointerDown={(e) => handleMarkerPointerDown(e, ts.ayah)}
                onPointerMove={(e) => handleMarkerPointerMove(e, ts.ayah)}
                onPointerUp={handleMarkerPointerUp}
              >
                {/* Visible line */}
                <div
                  className={`absolute top-0 h-full mx-auto transition-colors
                    ${isMe ? 'bg-orange-300 w-0.5' : 'bg-orange-400 opacity-70 w-0.5'}`}
                  style={{ left: '50%', transform: 'translateX(-50%)' }}
                />
                {/* Drag handle diamond at top */}
                <div
                  className={`absolute w-2.5 h-2.5 rotate-45 border-2 bg-gray-900
                    ${isMe ? 'border-orange-200 scale-125' : 'border-orange-400'}
                    transition-transform`}
                  style={{ left: '50%', top: '6px', transform: 'translateX(-50%) rotate(45deg)' }}
                />
                {/* Ayah label */}
                <span className="absolute top-6 left-1/2 -translate-x-1/2 text-orange-300 text-xs font-bold bg-gray-900/70 px-1 rounded whitespace-nowrap">
                  {ts.ayah}
                </span>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
})

export default WaveformPlayer
