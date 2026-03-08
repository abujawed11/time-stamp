const OFFSETS = [0, -100, -150, -200]

export default function TimestampControls({ offset, onAddTimestamp, onUndo, onOffsetChange, canUndo }) {
  return (
    <div className="bg-gray-800 rounded-xl p-4 space-y-3">
      <h2 className="text-gray-200 font-semibold text-sm uppercase tracking-wide">Timestamp Controls</h2>

      {/* Main action buttons */}
      <div className="flex gap-2">
        <button
          onClick={onAddTimestamp}
          className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white font-medium py-2.5 px-4 rounded-lg transition text-sm flex items-center justify-center gap-2"
          title="Add Timestamp (T)"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Add Timestamp
          <kbd className="text-xs bg-emerald-700 px-1.5 py-0.5 rounded">T</kbd>
        </button>

        <button
          onClick={onUndo}
          disabled={!canUndo}
          className="bg-gray-700 hover:bg-gray-600 disabled:opacity-40 disabled:cursor-not-allowed text-white font-medium py-2.5 px-3 rounded-lg transition text-sm flex items-center gap-1"
          title="Undo Last (Z)"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6" />
          </svg>
          Undo
          <kbd className="text-xs bg-gray-600 px-1.5 py-0.5 rounded">Z</kbd>
        </button>
      </div>

      {/* Offset correction */}
      <div className="flex items-center gap-2 flex-wrap">
        <span className="text-gray-400 text-xs">Offset correction:</span>
        {OFFSETS.map((o) => (
          <button
            key={o}
            onClick={() => onOffsetChange(o)}
            className={`text-xs px-2 py-1 rounded transition ${
              offset === o
                ? 'bg-yellow-600 text-white'
                : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
            }`}
          >
            {o === 0 ? '0ms' : `${o}ms`}
          </button>
        ))}
      </div>

      {/* Keyboard hints */}
      <div className="grid grid-cols-2 gap-1 text-xs text-gray-500 border-t border-gray-700 pt-2">
        <span><kbd className="bg-gray-700 px-1 rounded">T</kbd> Add timestamp</span>
        <span><kbd className="bg-gray-700 px-1 rounded">Space</kbd> Play/Pause</span>
        <span><kbd className="bg-gray-700 px-1 rounded">←</kbd> Jump -2s</span>
        <span><kbd className="bg-gray-700 px-1 rounded">→</kbd> Jump +2s</span>
        <span><kbd className="bg-gray-700 px-1 rounded">Z</kbd> Undo last</span>
      </div>
    </div>
  )
}
