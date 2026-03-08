import { useRef } from 'react'

export default function AudioUploader({ onFileLoad }) {
  const inputRef = useRef(null)

  function handleFile(e) {
    const file = e.target.files[0]
    if (!file) return
    const url = URL.createObjectURL(file)
    onFileLoad({ file, url, name: file.name })
  }

  return (
    <div className="flex flex-col items-center justify-center border-2 border-dashed border-gray-600 rounded-xl p-10 text-center cursor-pointer hover:border-emerald-500 transition-colors"
      onClick={() => inputRef.current.click()}
    >
      <svg className="w-12 h-12 text-gray-400 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
          d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3" />
      </svg>
      <p className="text-gray-300 text-lg font-medium">Upload Surah Audio</p>
      <p className="text-gray-500 text-sm mt-1">MP3, WAV, OGG supported</p>
      <input ref={inputRef} type="file" accept="audio/*" className="hidden" onChange={handleFile} />
    </div>
  )
}
