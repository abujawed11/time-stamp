const SPEEDS = [0.75, 1, 1.25, 1.5, 2]

function formatTime(sec) {
  if (!sec || isNaN(sec)) return '0:00'
  const m = Math.floor(sec / 60)
  const s = Math.floor(sec % 60).toString().padStart(2, '0')
  return `${m}:${s}`
}

export default function AudioControls({ isPlaying, currentTime, duration, speed, onPlayPause, onJump, onSpeedChange }) {
  const progress = duration > 0 ? (currentTime / duration) * 100 : 0

  return (
    <div className="bg-gray-800 rounded-xl p-4 space-y-3">
      {/* Progress bar */}
      <div className="flex items-center gap-3 text-sm text-gray-400">
        <span className="w-10 text-right">{formatTime(currentTime)}</span>
        <div className="flex-1 h-1.5 bg-gray-600 rounded-full overflow-hidden">
          <div className="h-full bg-emerald-500 rounded-full transition-all" style={{ width: `${progress}%` }} />
        </div>
        <span className="w-10">{formatTime(duration)}</span>
      </div>

      {/* Controls row */}
      <div className="flex items-center justify-between">
        {/* Jump back */}
        <button
          onClick={() => onJump(-2)}
          className="flex items-center gap-1 text-gray-300 hover:text-white px-3 py-1.5 rounded-lg hover:bg-gray-700 transition text-sm"
          title="Jump -2s (←)"
        >
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
            <path d="M8.445 14.832A1 1 0 0010 14v-2.798l5.445 3.63A1 1 0 0017 14V6a1 1 0 00-1.555-.832L10 8.798V6a1 1 0 00-1.555-.832l-6 4a1 1 0 000 1.664l6 4z" />
          </svg>
          2s
        </button>

        {/* Play/Pause */}
        <button
          onClick={onPlayPause}
          className="w-12 h-12 rounded-full bg-emerald-600 hover:bg-emerald-500 flex items-center justify-center transition"
          title="Play/Pause (Space)"
        >
          {isPlaying ? (
            <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zM7 8a1 1 0 012 0v4a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v4a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
            </svg>
          ) : (
            <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd" />
            </svg>
          )}
        </button>

        {/* Jump forward */}
        <button
          onClick={() => onJump(2)}
          className="flex items-center gap-1 text-gray-300 hover:text-white px-3 py-1.5 rounded-lg hover:bg-gray-700 transition text-sm"
          title="Jump +2s (→)"
        >
          2s
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
            <path d="M4.555 5.168A1 1 0 003 6v8a1 1 0 001.555.832L10 11.202V14a1 1 0 001.555.832l6-4a1 1 0 000-1.664l-6-4A1 1 0 0010 6v2.798L4.555 5.168z" />
          </svg>
        </button>
      </div>

      {/* Speed selector */}
      <div className="flex items-center gap-2 justify-center">
        <span className="text-gray-400 text-xs">Speed:</span>
        {SPEEDS.map((s) => (
          <button
            key={s}
            onClick={() => onSpeedChange(s)}
            className={`text-xs px-2 py-1 rounded transition ${
              speed === s
                ? 'bg-emerald-600 text-white'
                : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
            }`}
          >
            {s}x
          </button>
        ))}
      </div>
    </div>
  )
}
