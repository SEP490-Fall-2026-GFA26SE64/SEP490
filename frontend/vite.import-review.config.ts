import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Serves the import-review fixture, and the real app when API_PROXY_TARGET names a running API. Spreadsheet-export polyfills are not needed here.
export default defineConfig({ plugins: [tailwindcss(), react()], cacheDir: 'node_modules/.vite-import-review', server: { host: '127.0.0.1', strictPort: true, ...(process.env.API_PROXY_TARGET ? { proxy: { '/api': process.env.API_PROXY_TARGET } } : {}) } })
