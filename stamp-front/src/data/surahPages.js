// Derived from quranMeta.js — Hafizi 15-line 610-page mushaf
import { SURAHS } from './quranMeta'

export const TOTAL_PAGES = 610

// { 1: 1, 2: 2, 3: 50, ... }
export const SURAH_START_PAGES = Object.fromEntries(
  SURAHS.filter(Boolean).map((s) => [s.number, s.page])
)
