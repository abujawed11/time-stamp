# Surah Timestamp Creator – Complete Implementation Plan

## Goal

Build a tool that generates **timestamps for Quran surah audio** so that ayahs can be synchronized with audio playback.

Example output:

```json
{
  "surah": 1,
  "timestamps": [
    { "ayah": 1, "time": 0.00 },
    { "ayah": 2, "time": 5.42 },
    { "ayah": 3, "time": 11.87 }
  ]
}
```

The system will support **three timestamp creation approaches**:

1. Manual Timestamp Mode
2. Automatic Silence Detection Mode
3. Ayah-by-Ayah Duration Method (best accuracy)

---

# Approach 1 — Manual Timestamp Mode

## Overview

User listens to the audio and manually marks timestamps at ayah boundaries.

This provides **highest human accuracy** and works with any recitation.

---

## Workflow

1. User uploads a **Surah audio file**
2. Waveform of audio is displayed
3. User plays audio
4. At each ayah boundary user presses:

```
Create Timestamp
```

or keyboard shortcut.

5. Timestamp is saved using:

```
audio.currentTime
```

---

## UI Components

### Audio Controls

* Play
* Pause
* Seek bar
* Jump ±2 seconds
* Playback speed selector

Playback speeds:

```
0.75x
1x
1.25x
1.5x
2x
```

---

### Timestamp Controls

Buttons:

```
Add Timestamp
Undo Last Timestamp
Delete Timestamp
Edit Timestamp
```

Keyboard shortcuts:

```
T → Add timestamp
Space → Pause/Play
← → Jump -2 sec
→ → Jump +2 sec
Z → Undo last timestamp
```

---

## Reaction Delay Compensation

Human click delay can be corrected.

Example:

```
timestamp = currentTime - 0.15
```

User setting:

```
Offset correction
0 ms
-100 ms
-150 ms
-200 ms
```

---

## Data Format

```json
{
  "surah": 2,
  "reciter": "Husary",
  "timestamps": [
    { "ayah": 1, "time": 0.0 },
    { "ayah": 2, "time": 4.82 },
    { "ayah": 3, "time": 9.76 }
  ]
}
```

---

## Advantages

* Most reliable
* Works with any reciter
* Easy to build

## Disadvantages

* Time consuming
* Requires manual effort

---

# Approach 2 — Automatic Silence Detection

## Overview

Detect pauses in recitation and generate timestamps automatically.

Important:

Do NOT detect waveform = 0.

Instead detect **low energy / silence windows**.

---

## Processing Pipeline

1. Upload audio
2. Decode audio
3. Split audio into small windows
4. Calculate energy level
5. Detect silence segments
6. Create timestamps at silence boundaries

---

## Audio Analysis Method

Divide audio into frames.

Example:

```
frame size = 20 ms
```

For each frame compute:

```
RMS amplitude
```

Convert to dB:

```
dB = 20 * log10(amplitude)
```

---

## Silence Detection Parameters

Example:

```
silence_threshold = -40 dB
minimum_silence = 200 ms
minimum_gap_between_timestamps = 1.5 sec
```

Algorithm:

```
if audio_level < threshold
AND duration > minimum_silence
→ mark silence
```

Timestamp saved at **end of silence**.

---

## Example Output

```
0.00
4.72
9.10
13.56
```

---

## UI Workflow

User selects:

```
Auto Detect Timestamps
```

System runs analysis.

Results are displayed as markers on waveform.

User can:

* move markers
* delete markers
* add missing markers

---

## Technology

Backend processing recommended.

Possible stack:

```
Python
ffmpeg
librosa
pydub
```

Example Python tools:

```
librosa.effects.split()
pydub.silence.detect_silence()
```

---

## Advantages

* Very fast
* Works automatically
* Good first draft

## Disadvantages

* Not always accurate for ayah boundaries
* Reciter pauses may vary

---

# Approach 3 — Ayah-by-Ayah Duration Method (Best)

## Overview

Use **separate audio files for each ayah**.

Then build timestamps by summing durations.

Example source:

```
everyayah.com
```

Each ayah already has its own audio file.

Example:

```
001001.mp3
001002.mp3
001003.mp3
```

---

## Process

1. Download ayah audio files
2. Measure duration of each ayah
3. Compute cumulative time

---

## Example

Durations:

```
Ayah 1 = 5.2 sec
Ayah 2 = 4.8 sec
Ayah 3 = 6.1 sec
```

Timestamps:

```
1 → 0.00
2 → 5.20
3 → 10.00
```

---

## Implementation

Script can run automatically.

Pseudo logic:

```
current_time = 0

for ayah in surah:
    timestamps.append(current_time)
    current_time += duration(ayah_audio)
```

---

## Example Output

```json
{
  "surah": 1,
  "timestamps": [
    { "ayah": 1, "time": 0.00 },
    { "ayah": 2, "time": 5.23 },
    { "ayah": 3, "time": 10.02 },
    { "ayah": 4, "time": 14.91 }
  ]
}
```

---

## Advantages

* Extremely accurate
* Fully automatic
* Perfect for Quran apps

## Disadvantages

* Requires ayah audio dataset

---

# Recommended Architecture

## Frontend

React + Vite

Libraries:

```
wavesurfer.js
tailwind css
```

Features:

* waveform visualization
* timestamp markers
* audio controls
* editing timestamps

---

## Backend

Python API

Tools:

```
FastAPI
librosa
ffmpeg
pydub
```

Responsibilities:

* silence detection
* audio analysis
* duration extraction

---

# Final Recommended Workflow

Best system combines all three approaches.

Step 1
Auto generate draft timestamps.

Step 2
Manual correction using editor.

Step 3
Export JSON.

---

# Export Formats

### JSON

```
timestamps.json
```

### CSV

```
ayah,time
1,0.00
2,5.23
3,10.02
```

### JavaScript

```
export const timestamps = [...]
```

---

# Future Advanced Upgrades

Possible improvements:

### Speech Alignment

Align recitation with Quran text.

Tools:

```
Montreal Forced Aligner
Kaldi
Whisper alignment
```

---

### Word-Level Timestamps

Sync audio with **each word**.

Useful for:

* word highlighting
* tajweed learning
* karaoke style recitation

---

# Final Recommendation

For a Quran web app the **best practical approach** is:

1. Ayah-by-Ayah audio duration method
2. Manual timestamp editor
3. Silence detection as helper

This hybrid system provides **accuracy + flexibility**.
