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
      },
    },
  ],
})
