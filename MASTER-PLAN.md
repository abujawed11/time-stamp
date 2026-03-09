# Quran Ayah Highlighting — Master Plan

## Overview

Two separate React projects working together to achieve **ayah-level highlighting during full surah audio playback**.

### The Problem

The Quran project (`quran-front`) already highlights ayahs when playing **ayah-by-ayah** audio.
But when playing a **complete surah audio file**, highlighting does not work — because there are
no timestamps telling the player which ayah is being recited at any given second.

### The Solution

1. Use `stamp-front` (the timestamp tool) to manually mark when each ayah ends inside a full surah audio file
2. Export a `timestamps.json` file
3. Load that JSON in `quran-front` so that during full surah playback, the current time is mapped to the active ayah — which then drives the existing highlight system

---

## Project 1 — Timestamp Creator (`stamp-front`)

**Location:** `D:\react\time-stamp\stamp-front`
**Purpose:** A tool for creating, editing, and exporting ayah timestamps from a full surah audio file
**Stack:** React 19 + Vite + WaveSurfer.js + Tailwind CSS v4

### What it does

- User uploads a full surah audio file (MP3, WAV, OGG)
- Waveform is displayed using WaveSurfer.js
- User listens and presses `T` when each ayah **ends**
- Timestamps are saved, edited, and exported as JSON

### How timestamps work

Each timestamp marks when an ayah **ends** (not starts).

```
Ayah 1 plays from  0.000s  →  5.240s   (user presses T at 5.240s)
Ayah 2 plays from  5.240s  →  9.829s   (user presses T at 9.829s)
Ayah 3 plays from  9.829s  →  16.688s  (user presses T at 16.688s)
```

To find which ayah is active at any `currentTime`:
```js
const active = timestamps.find(ts => ts.time > currentTime)
// active.ayah = currently reciting ayah
```

### Merged Ayahs

When a reciter recites two or more ayahs without stopping, mark them as merged using the `+` button in the timestamp list.

```json
{ "ayah": 3, "ayahEnd": 4, "time": 16.688 }
```

Active ayah range when merged: `ayah` to `ayahEnd` (all highlighted together).

---

## Project 2 — Quran Reader (`quran-front`)

**Location:** `D:\react\quran\quran-front`
**Purpose:** Full Quran mushaf viewer with audio playback and ayah highlighting
**Stack:** React 19 + Vite + Custom CSS

### Existing features

- Mushaf page images (610 pages, Hafizi 15-line)
- Word-level ayah coordinates from coords JSON files
- Ayah highlighting via `WordOverlay.jsx`
- Ayah-by-ayah audio playback with auto-advance
- Full surah playback (audio only, no highlighting yet)

### What needs to be added

When full surah audio is playing, load the timestamps JSON and use `currentTime` to
determine the active ayah → pass `playingAyahKey` to `WordOverlay` as usual.

Only `MushafViewer.jsx` needs to be modified.

---

## Data Flow Diagram

```
stamp-front
  └── User uploads full surah MP3
  └── User marks ayah end points (press T)
  └── Exports → surah_5_timestamps.json

        ↓  copy JSON file into quran-front

quran-front
  └── public/timestamps/5.json   ← the exported file
  └── User plays full surah audio
  └── audio.currentTime → lookup active ayah from timestamps
  └── setPlayingAyah({ surah: 5, ayah: 3 })
  └── WordOverlay highlights ayah 3 on the page
```

---

## File Structure

### stamp-front

```
D:\react\time-stamp\
├── MASTER-PLAN.md                        ← this file
├── Implementation-Plan.md
└── stamp-front/
    ├── public/
    │   └── mushaf/
    │       └── pages/                    ← 610 PNG page images (copied from quran-front)
    │           ├── 1.png
    │           ├── 2.png
    │           └── ... 610.png
    ├── src/
    │   ├── main.jsx
    │   ├── App.jsx                       ← root, all state, keyboard shortcuts
    │   ├── components/
    │   │   ├── AudioUploader.jsx         ← drag/drop audio file upload
    │   │   ├── WaveformPlayer.jsx        ← WaveSurfer waveform + cursor + markers
    │   │   ├── AudioControls.jsx         ← play/pause, jump ±2s, speed selector
    │   │   ├── TimestampControls.jsx     ← add/undo buttons, offset correction
    │   │   ├── TimestampList.jsx         ← list of timestamps, merge +/-, edit, delete
    │   │   ├── ExportPanel.jsx           ← export JSON / CSV / JS / Copy
    │   │   └── QuranPageViewer.jsx       ← mushaf page viewer with surah/juz navigation
    │   └── data/
    │       ├── quranMeta.js              ← SURAHS, JUZS, getPageMeta() — 610-page mushaf
    │       └── surahPages.js             ← SURAH_START_PAGES, TOTAL_PAGES
    ├── index.html
    ├── vite.config.js
    └── package.json
```

### quran-front

```
D:\react\quran\quran-front\
├── public/
│   ├── mushaf/
│   │   ├── pages/                        ← 610 PNG page images
│   │   │   ├── 1.png ... 610.png
│   │   ├── coords/                       ← word-level coordinates per surah
│   │   │   ├── 1.json                    ← { "1:1:1": { x, y, w, h }, ... }
│   │   │   ├── 2.json
│   │   │   └── ... 114.json
│   │   └── highlight/
│   ├── audio/                            ← ayah-by-ayah audio files
│   ├── timestamps/                       ← ★ NEW FOLDER — full surah timestamps
│   │   ├── 1.json                        ← timestamps for Surah 1
│   │   ├── 2.json
│   │   └── ... (add as you create them)
│   ├── quran_text_uthmani.json
│   ├── verse_meta.json
│   └── pages_layout.json
└── src/
    ├── App.jsx
    ├── App.css
    ├── data/
    │   └── quranMeta.js
    └── components/
        ├── MushafViewer.jsx              ← ★ needs modification for timestamp highlighting
        ├── WordOverlay.jsx               ← no changes needed
        ├── AudioPlayer.jsx               ← no changes needed
        ├── Sidebar.jsx                   ← no changes needed
        └── AyahContextMenu.jsx           ← no changes needed
```

---

## Timestamp JSON Format

### File naming convention

```
{surah_number}.json
```

Examples:
```
1.json    → Surah Al-Fatiha
2.json    → Surah Al-Baqarah
5.json    → Surah Al-Ma'idah
114.json  → Surah An-Nas
```

### File format — single ayah

```json
{
  "surah": 5,
  "reciter": "Husary",
  "timestamps": [
    { "ayah": 1, "time": 5.240 },
    { "ayah": 2, "time": 9.829 },
    { "ayah": 5, "time": 23.369 }
  ]
}
```

### File format — merged ayahs

When a reciter recites multiple ayahs without pausing, `ayahEnd` is included:

```json
{ "ayah": 3, "ayahEnd": 4, "time": 16.688 }
```

This means: ayahs 3 and 4 are recited together and both end at 16.688s.

### Complete example (Surah 5, partial)

```json
{
  "surah": 5,
  "reciter": "Unknown",
  "timestamps": [
    { "ayah": 1,  "time": 5.240  },
    { "ayah": 2,  "time": 9.829  },
    { "ayah": 3,  "ayahEnd": 4, "time": 16.688 },
    { "ayah": 5,  "time": 23.369 },
    { "ayah": 6,  "time": 34.550 },
    { "ayah": 9,  "ayahEnd": 10, "time": 49.619 },
    { "ayah": 11, "ayahEnd": 12, "time": 59.307 }
  ]
}
```

---

## Coords JSON Format (existing in quran-front)

**Location:** `quran-front/public/mushaf/coords/{surah}.json`
**One file per surah** (1.json through 114.json)

```json
{
  "SURAH:AYAH:WORD_INDEX": {
    "x": 534,
    "y": 542,
    "w": 53,
    "h": 61
  }
}
```

Example — Surah 5, Ayah 1, Word 1:
```json
{
  "5:1:1": { "x": 534, "y": 542, "w": 53, "h": 61 },
  "5:1:2": { "x": 496, "y": 542, "w": 38, "h": 61 }
}
```

Coordinates are pixel positions in the **original mushaf page image** (before scaling).
`WordOverlay.jsx` scales them to match the displayed image size using `ResizeObserver`.

---

## Highlighting Logic

### How WordOverlay currently works (quran-front)

```
playingAyah = { surah: 5, ayah: 3 }
    ↓
playingAyahKey = "5:3"
    ↓ passed as prop to WordOverlay
WordOverlay loads coords/5.json
    ↓
Groups words into lines by Y-coordinate
    ↓
For each line: checks if ayahKey === playingAyahKey
    ↓
Applies CSS class wo-line--playing → green highlight
```

### What to add for full surah playback

In `MushafViewer.jsx`, when full surah audio is playing:

```js
// 1. Load timestamps for the surah
const response = await fetch(`/timestamps/${surahNumber}.json`)
const { timestamps } = await response.json()

// 2. On every time update
audio.ontimeupdate = () => {
  // timestamps mark END of each ayah
  const active = timestamps.find(ts => ts.time > audio.currentTime)
  if (!active) return

  const ayah = active.ayah
  const ayahEnd = active.ayahEnd ?? active.ayah

  // If merged, highlight the range (ayah to ayahEnd)
  // For single ayah: ayah === ayahEnd
  setPlayingAyah({ surah: surahNumber, ayah })
}
```

For merged ayahs, all ayahs in the range `ayah → ayahEnd` need to be highlighted.
This may require looping `setPlayingAyah` for each ayah in the range, or updating
`WordOverlay` to accept a range instead of a single key.

---

## stamp-front Features (Built)

| Feature | Status |
|---|---|
| Audio file upload (MP3, WAV, OGG) | ✅ Done |
| WaveSurfer waveform display | ✅ Done |
| Custom draggable cursor (yellow line + circle) | ✅ Done |
| Zoom in/out waveform | ✅ Done |
| Play / Pause | ✅ Done |
| Jump ±2 seconds | ✅ Done |
| Playback speed (0.75x – 2x) | ✅ Done |
| Add timestamp with `T` key | ✅ Done |
| Undo last with `Z` key | ✅ Done |
| Reaction offset correction (0 / -100 / -150 / -200 ms) | ✅ Done |
| Timestamp markers on waveform (zoom-aware) | ✅ Done |
| Edit timestamp time (click to edit inline) | ✅ Done |
| Delete timestamp | ✅ Done |
| Merge ayahs (+/- count per entry) | ✅ Done |
| Auto renumbering after merge/edit/delete | ✅ Done |
| Surah number + Reciter fields | ✅ Done |
| Export JSON | ✅ Done |
| Export CSV | ✅ Done |
| Export JS | ✅ Done |
| Copy JSON to clipboard | ✅ Done |
| Quran page viewer (side panel) | ✅ Done |
| Surah navigation dropdown (114 surahs) | ✅ Done |
| Juz navigation dropdown (30 juz) | ✅ Done |
| Page prev/next + direct input | ✅ Done |
| Auto-jump to surah start page | ✅ Done |
| White background for transparent page PNGs | ✅ Done |

---

## quran-front Integration (Pending)

| Task | Status |
|---|---|
| Create `public/timestamps/` folder | ⬜ Pending |
| Add timestamp JSON files as they are created | ⬜ Ongoing |
| Modify `MushafViewer.jsx` to load timestamps JSON | ⬜ Pending |
| Add `ontimeupdate` listener for full surah mode | ⬜ Pending |
| Handle merged ayahs (ayahEnd range) highlighting | ⬜ Pending |
| Test highlighting during full surah playback | ⬜ Pending |

---

## Keyboard Shortcuts (stamp-front)

| Key | Action |
|---|---|
| `T` | Add timestamp at current position |
| `Space` | Play / Pause |
| `←` | Jump back 2 seconds |
| `→` | Jump forward 2 seconds |
| `Z` | Undo last timestamp |

---

## Workflow — Creating Timestamps

1. Open stamp-front (`npm run dev` in `stamp-front/`)
2. Set **Surah number** in the header (e.g. 5)
3. Set **Reciter name** (e.g. Husary)
4. Upload the full surah MP3 file
5. Open the **Quran Page** panel to see the mushaf while listening
6. Navigate to the correct surah page using the Surah dropdown
7. Press **Play**, listen to the recitation
8. When an ayah **ends**, press `T` to mark the timestamp
9. If two ayahs were recited together without pause, press `+` on that entry to merge
10. Use zoom + drag cursor for precision adjustments
11. Review the timestamp list — click any entry to seek to that position
12. Export as JSON when done
13. Rename the file to `{surah_number}.json` (e.g. `5.json`)
14. Place in `quran-front/public/timestamps/5.json`

---

## Reciter Naming Convention

When multiple reciters have timestamps for the same surah, use this naming:

```
public/timestamps/
├── husary/
│   ├── 1.json
│   ├── 2.json
│   └── 5.json
├── alafasy/
│   └── 2.json
└── sudais/
    └── 1.json
```

Or flat with reciter prefix if only one reciter is planned:
```
public/timestamps/
├── 1.json
├── 5.json
```

---

## Notes

- Timestamps mark the **END** of each ayah (not the start)
- The last timestamp in the file marks the end of the last recorded ayah
- After the last timestamp, the audio tail (du'a, silence) is ignored
- Page images are 610-page **Hafizi 15-line** mushaf (Hafs 'an 'Asim)
- Coords are word-level bounding boxes from the same mushaf edition
- Both projects share the same `quranMeta.js` data file
