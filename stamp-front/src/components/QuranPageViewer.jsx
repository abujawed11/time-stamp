import { useState, useEffect } from 'react'
import { TOTAL_PAGES } from '../data/surahPages'
import { getPageMeta, SURAHS, JUZS } from '../data/quranMeta'

export default function QuranPageViewer({ surahStartPage }) {
  const [page, setPage] = useState(surahStartPage ?? 1)
  const [imgError, setImgError] = useState(false)

  // Auto-jump when surah changes from outside
  useEffect(() => {
    if (surahStartPage) {
      setPage(surahStartPage)
      setImgError(false)
    }
  }, [surahStartPage])

  function goTo(n) {
    const clamped = Math.max(1, Math.min(TOTAL_PAGES, n))
    setPage(clamped)
    setImgError(false)
  }

  const meta = getPageMeta(page)

  return (
    <div className="bg-gray-800 rounded-xl overflow-hidden flex flex-col">

      {/* ── Surah + Juz selectors in one row ── */}
      <div className="flex gap-2 px-3 pt-2 pb-2 border-b border-gray-700">

        {/* Surah */}
        <div className="flex-1 min-w-0">
          <label className="text-gray-500 text-xs block mb-1">Surah</label>
          <select
            value={meta.surahNum}
            onChange={(e) => goTo(SURAHS[Number(e.target.value)].page)}
            className="w-full bg-gray-700 text-white text-sm px-2 py-1.5 rounded outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer"
          >
            {SURAHS.filter(Boolean).map((s) => (
              <option key={s.number} value={s.number}>
                {s.number}. {s.nameEn} — {s.nameAr}
              </option>
            ))}
          </select>
        </div>

        {/* Juz */}
        <div className="w-32 shrink-0">
          <label className="text-gray-500 text-xs block mb-1">Juz</label>
          <select
            value={meta.juz}
            onChange={(e) => goTo(JUZS[Number(e.target.value)].page)}
            className="w-full bg-gray-700 text-white text-sm px-2 py-1.5 rounded outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer"
          >
            {JUZS.filter(Boolean).map((j) => (
              <option key={j.number} value={j.number}>
                Juz {j.number} — {j.label}
              </option>
            ))}
          </select>
        </div>

      </div>

      {/* ── Page navigation ── */}
      <div className="flex items-center gap-1 px-3 py-2 border-b border-gray-700">
        <button
          onClick={() => goTo(page - 1)}
          disabled={page <= 1}
          className="w-7 h-7 flex items-center justify-center rounded bg-gray-700 hover:bg-gray-600 disabled:opacity-30 disabled:cursor-not-allowed text-white transition"
          title="Previous page"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>

        <input
          type="number"
          min={1}
          max={TOTAL_PAGES}
          value={page}
          onChange={(e) => goTo(Number(e.target.value))}
          className="flex-1 text-center bg-gray-700 text-white text-sm px-1 py-1 rounded outline-none focus:ring-1 focus:ring-emerald-500"
        />
        <span className="text-gray-500 text-xs shrink-0">/ {TOTAL_PAGES}</span>

        <button
          onClick={() => goTo(page + 1)}
          disabled={page >= TOTAL_PAGES}
          className="w-7 h-7 flex items-center justify-center rounded bg-gray-700 hover:bg-gray-600 disabled:opacity-30 disabled:cursor-not-allowed text-white transition"
          title="Next page"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </button>
      </div>

      {/* ── Page image ── */}
      <div className="flex items-center justify-center bg-white min-h-[400px]">
        {imgError ? (
          <div className="text-center text-gray-400 p-6">
            <svg className="w-10 h-10 mx-auto mb-2 opacity-40" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            <p className="text-sm text-gray-500">Page {page} not found</p>
          </div>
        ) : (
          <img
            key={page}
            src={`/mushaf/pages/${page}.png`}
            alt={`Quran page ${page}`}
            className="max-w-full object-contain"
            onError={() => setImgError(true)}
          />
        )}
      </div>
    </div>
  )
}
