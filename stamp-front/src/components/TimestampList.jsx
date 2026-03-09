import { useState } from 'react'

function formatTime(sec) {
  if (sec == null || isNaN(sec)) return '0.000'
  return sec.toFixed(3)
}

function ayahLabel(ts) {
  const count = ts.count ?? 1
  if (count === 1) return `${ts.ayah}`
  return `${ts.ayah}–${ts.ayah + count - 1}`
}

export default function TimestampList({ timestamps, onDelete, onEdit, onSeek, onCountChange }) {
  const [editingAyah, setEditingAyah] = useState(null)
  const [editValue, setEditValue] = useState('')

  function startEdit(ts) {
    setEditingAyah(ts.ayah)
    setEditValue(formatTime(ts.time))
  }

  function commitEdit(ayah) {
    const parsed = parseFloat(editValue)
    if (!isNaN(parsed) && parsed >= 0) onEdit(ayah, parsed)
    setEditingAyah(null)
  }

  const totalAyahs = timestamps.reduce((sum, ts) => sum + (ts.count ?? 1), 0)

  return (
    <div className="bg-gray-800 rounded-xl p-4 space-y-2">
      <div className="flex items-center justify-between">
        <h2 className="text-gray-200 font-semibold text-sm uppercase tracking-wide">Timestamps</h2>
        <span className="text-xs text-gray-500">
          {timestamps.length} entries · {totalAyahs} ayahs
        </span>
      </div>

      {timestamps.length === 0 ? (
        <p className="text-gray-500 text-sm text-center py-4">
          No timestamps yet. Press <kbd className="bg-gray-700 px-1 rounded">T</kbd> while audio plays.
        </p>
      ) : (
        <div className="space-y-1 max-h-72 overflow-y-auto pr-1">
          {timestamps.map((ts) => {
            const count = ts.count ?? 1
            const isMerged = count > 1
            return (
              <div
                key={ts.ayah}
                className={`flex items-center gap-2 rounded-lg px-3 py-2 group transition
                  ${isMerged ? 'bg-purple-900/30 hover:bg-purple-900/50 border border-purple-700/40' : 'bg-gray-700/50 hover:bg-gray-700'}`}
              >
                {/* Ayah badge — shows range if merged */}
                <span className={`min-w-10 text-center text-xs font-bold rounded px-1 py-0.5 whitespace-nowrap
                  ${isMerged ? 'text-purple-300 bg-purple-900/60' : 'text-emerald-400 bg-emerald-900/40'}`}>
                  {ayahLabel(ts)}
                </span>

                {/* Time — editable */}
                {editingAyah === ts.ayah ? (
                  <input
                    autoFocus
                    className="flex-1 bg-gray-600 text-white text-sm px-2 py-0.5 rounded outline-none focus:ring-1 focus:ring-emerald-500"
                    value={editValue}
                    onChange={(e) => setEditValue(e.target.value)}
                    onBlur={() => commitEdit(ts.ayah)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') commitEdit(ts.ayah)
                      if (e.key === 'Escape') setEditingAyah(null)
                    }}
                  />
                ) : (
                  <span
                    className="flex-1 text-sm text-gray-300 cursor-pointer hover:text-white"
                    onClick={() => onSeek(ts.time)}
                  >
                    {formatTime(ts.time)}s
                  </span>
                )}

                {/* Merge controls — always visible */}
                <div className="flex items-center gap-0.5 shrink-0">
                  <button
                    onClick={() => onCountChange(ts.ayah, -1)}
                    disabled={count <= 1}
                    className="w-5 h-5 flex items-center justify-center rounded text-xs bg-gray-600 hover:bg-purple-700 disabled:opacity-25 disabled:cursor-not-allowed text-white transition"
                    title="Remove one ayah from merge"
                  >−</button>
                  <button
                    onClick={() => onCountChange(ts.ayah, +1)}
                    className="w-5 h-5 flex items-center justify-center rounded text-xs bg-gray-600 hover:bg-purple-700 text-white transition"
                    title="Merge with next ayah"
                  >+</button>
                </div>

                {/* Edit / Delete */}
                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition">
                  <button
                    onClick={() => startEdit(ts)}
                    className="text-gray-400 hover:text-yellow-300 p-1 rounded"
                    title="Edit time"
                  >
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                        d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                    </svg>
                  </button>
                  <button
                    onClick={() => onDelete(ts.ayah)}
                    className="text-gray-400 hover:text-red-400 p-1 rounded"
                    title="Delete"
                  >
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                        d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Legend */}
      {timestamps.some(ts => (ts.count ?? 1) > 1) && (
        <p className="text-xs text-purple-400 pt-1">
          Purple = merged ayahs recited together
        </p>
      )}
    </div>
  )
}
