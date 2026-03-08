import { useEffect, useRef, useImperativeHandle, forwardRef } from 'react'
import WaveSurfer from 'wavesurfer.js'

const WaveformPlayer = forwardRef(function WaveformPlayer({ audioUrl, timestamps, onReady, onTimeUpdate }, ref) {
  const containerRef = useRef(null)
  const wsRef = useRef(null)

  useImperativeHandle(ref, () => ({
    play: () => wsRef.current?.play(),
    pause: () => wsRef.current?.pause(),
    playPause: () => wsRef.current?.playPause(),
    getCurrentTime: () => wsRef.current?.getCurrentTime() ?? 0,
    getDuration: () => wsRef.current?.getDuration() ?? 0,
    seek: (seconds) => {
      const ws = wsRef.current
      if (!ws) return
      const duration = ws.getDuration()
      if (duration > 0) ws.seekTo(Math.max(0, Math.min(1, seconds / duration)))
    },
    setPlaybackRate: (rate) => wsRef.current?.setPlaybackRate(rate),
    isPlaying: () => wsRef.current?.isPlaying() ?? false,
    zoom: (pxPerSec) => wsRef.current?.zoom(pxPerSec),
  }))

  useEffect(() => {
    if (!audioUrl || !containerRef.current) return

    const ws = WaveSurfer.create({
      container: containerRef.current,
      waveColor: '#4ade80',
      progressColor: '#16a34a',
      cursorColor: '#facc15',
      height: 100,
      barWidth: 2,
      barGap: 1,
      barRadius: 2,
      normalize: true,
      backend: 'WebAudio',
    })

    ws.load(audioUrl)

    ws.on('ready', () => {
      wsRef.current = ws
      onReady?.(ws.getDuration())
    })

    ws.on('audioprocess', () => {
      onTimeUpdate?.(ws.getCurrentTime())
    })

    ws.on('seek', () => {
      onTimeUpdate?.(ws.getCurrentTime())
    })

    return () => {
      ws.destroy()
      wsRef.current = null
    }
  }, [audioUrl])

  return (
    <div className="relative">
      <div ref={containerRef} className="w-full rounded-lg overflow-hidden bg-gray-800 px-2 py-1" />

      {/* Timestamp markers overlay */}
      {timestamps.length > 0 && wsRef.current && (
        <TimestampMarkers
          timestamps={timestamps}
          duration={wsRef.current.getDuration()}
        />
      )}
    </div>
  )
})

function TimestampMarkers({ timestamps, duration }) {
  if (!duration) return null
  return (
    <div className="absolute top-0 left-2 right-2 h-full pointer-events-none">
      {timestamps.map((ts) => {
        const left = (ts.time / duration) * 100
        return (
          <div
            key={ts.ayah}
            className="absolute top-0 h-full flex flex-col items-center"
            style={{ left: `${left}%` }}
          >
            <div className="w-0.5 h-full bg-yellow-400 opacity-80" />
            <span className="absolute top-1 text-yellow-300 text-xs font-bold bg-gray-900/70 px-1 rounded">
              {ts.ayah}
            </span>
          </div>
        )
      })}
    </div>
  )
}

export default WaveformPlayer
