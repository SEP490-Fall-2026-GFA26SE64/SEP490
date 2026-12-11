import path from 'node:path'
import { createRequire } from 'node:module'
import { defineConfig, mergeConfig } from 'vite'
import baseConfig from './vite.config.ts'
const require = createRequire(import.meta.url)
// Reuse production plugins/style handling. Keep test caches outside the product tree.
export default defineConfig(context => mergeConfig(baseConfig(context), {
  cacheDir: process.env.WF05_UI_CACHE_DIR ?? path.resolve(import.meta.dirname, '../../../.tools/wf05-ui-tests-20261211/vite-cache-v2'),
  optimizeDeps: { exclude: ['vite-plugin-node-polyfills/shims/global', 'vite-plugin-node-polyfills/shims/process', 'vite-plugin-node-polyfills/shims/buffer'] },
  resolve: { alias: Object.fromEntries(['global', 'process', 'buffer'].map(name => [
    'vite-plugin-node-polyfills/shims/' + name, require.resolve('vite-plugin-node-polyfills/shims/' + name).replace(/\.cjs$/, '.js'),
  ])) },
  server: { host: '127.0.0.1', strictPort: true },
}))
