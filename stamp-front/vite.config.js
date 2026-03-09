import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import fs from 'fs'
import path from 'path'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'audio-serve',
      configureServer(server) {
        // Serves audio at /api/audio/5 instead of /audio/005.mp3
        // No .mp3 in URL + octet-stream content-type = IDM won't intercept
        // GET /api/audio/:num — serve audio without .mp3 in URL (bypass IDM)
        server.middlewares.use((req, res, next) => {
          const match = req.url?.match(/^\/api\/audio\/(\d+)/)
          if (!match) return next()
          const num = String(Number(match[1])).padStart(3, '0')
          const filePath = path.resolve('public', 'audio', `${num}.mp3`)
          if (!fs.existsSync(filePath)) return next()
          const stat = fs.statSync(filePath)
          res.writeHead(200, {
            'Content-Type': 'application/octet-stream',
            'Content-Length': stat.size,
            'Accept-Ranges': 'bytes',
          })
          fs.createReadStream(filePath).pipe(res)
        })

        // POST /api/save — write timestamps JSON directly to quran-front project
        server.middlewares.use((req, res, next) => {
          if (req.method !== 'POST' || !req.url?.startsWith('/api/save')) return next()
          let body = ''
          req.on('data', (chunk) => { body += chunk })
          req.on('end', () => {
            try {
              const { surahNumber, data } = JSON.parse(body)
              const num = Number(surahNumber)
              if (!num || num < 1 || num > 114) {
                res.writeHead(400); res.end('Invalid surah number'); return
              }
              const dir = path.resolve(process.cwd(), '..', '..', 'quran', 'quran-front', 'public', 'timestamps')
              fs.mkdirSync(dir, { recursive: true })
              const filePath = path.join(dir, `${num}.json`)
              fs.writeFileSync(filePath, JSON.stringify(data, null, 2))
              res.writeHead(200, { 'Content-Type': 'application/json' })
              res.end(JSON.stringify({ ok: true, path: filePath }))
            } catch (e) {
              res.writeHead(500); res.end(e.message)
            }
          })
        })
      },
    },
  ],
})
