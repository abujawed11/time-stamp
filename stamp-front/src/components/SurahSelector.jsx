import { useState } from 'react'
import { SURAHS } from '../data/quranMeta'

export default function SurahSelector({ onSelect, onManualUpload }) {
  const [search, setSearch] = useState('')

  const filtered = SURAHS.filter(Boolean).filter((s) => {
    const q = search.toLowerCase()
    return (
      s.nameEn.toLowerCase().includes(q) ||
      s.nameAr.includes(q) ||
      String(s.number).includes(q)
    )
  })

  function handleSelect(surah) {
    const url = `/api/audio/${surah.number}`
    onSelect({
      url,
      name: `${surah.number}. ${surah.nameEn} — ${surah.nameAr}`,
      surahNumber: surah.number,
    })
  }

  return (
    <div className="space-y-4">
      {/* Title */}
      <div className="text-center">
        <h2 className="text-xl font-bold text-white">Select a Surah</h2>
        <p className="text-gray-400 text-sm mt-1">Click any surah to load its audio and Quran page</p>
      </div>

      {/* Search */}
      <div className="relative max-w-md mx-auto">
        <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400"
          fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
            d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0" />
        </svg>
        <input
          autoFocus
          type="text"
          placeholder="Search by name or number..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full bg-gray-800 text-white pl-9 pr-4 py-2 rounded-lg outline-none focus:ring-2 focus:ring-emerald-500 border border-gray-700 text-sm"
        />
      </div>

      {/* Surah list */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2 max-h-[60vh] overflow-y-auto pr-1">
        {filtered.map((s) => (
          <button
            key={s.number}
            onClick={() => handleSelect(s)}
            className="flex items-center gap-3 bg-gray-800 hover:bg-gray-700 border border-gray-700 hover:border-emerald-500 rounded-lg px-3 py-2.5 text-left transition group"
          >
            {/* Number badge */}
            <span className="w-8 h-8 shrink-0 flex items-center justify-center rounded-md bg-gray-700 group-hover:bg-emerald-700 text-xs font-bold text-gray-300 group-hover:text-white transition">
              {s.number}
            </span>

            {/* Names */}
            <div className="flex-1 min-w-0">
              <div className="text-white text-sm font-medium truncate">{s.nameEn}</div>
              <div className="text-gray-400 text-xs">{s.ayahs} ayahs</div>
            </div>

            {/* Arabic name */}
            <span className="text-emerald-400 text-sm font-medium shrink-0" dir="rtl">
              {s.nameAr}
            </span>
          </button>
        ))}

        {filtered.length === 0 && (
          <p className="col-span-full text-center text-gray-500 py-8">No surahs found</p>
        )}
      </div>

      {/* Manual upload fallback */}
      <div className="text-center pt-2 border-t border-gray-800">
        <p className="text-gray-500 text-xs mb-2">Have a different audio file?</p>
        <button
          onClick={onManualUpload}
          className="text-sm text-gray-400 hover:text-white underline underline-offset-2 transition"
        >
          Upload manually
        </button>
      </div>
    </div>
  )
}
