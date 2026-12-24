import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

// Sind die ACRCloud-Schlüssel hinterlegt (Vercel), nutzt die App automatisch die echte Erkennung.
// Nur die Adresse landet im Browser, die Schlüssel bleiben auf dem Server.
if (process.env.ACR_ACCESS_KEY) {
  process.env.VITE_RECOGNITION_API_URL ||= '/api/recognize'
  process.env.VITE_RECOGNITION_API_LABEL ||= 'ACRCloud'
}

// `npm run build:single` packt alles in eine einzige HTML-Datei
export default defineConfig(({ mode }) => ({
  base: './',
  plugins: [react(), tailwindcss(), ...(mode === 'single' ? [viteSingleFile()] : [])],
  build: { outDir: mode === 'single' ? 'dist-single' : 'dist', target: 'safari16.4' },
}))
