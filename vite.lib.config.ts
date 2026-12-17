import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath } from 'node:url'

// Dựng thư viện: ESM giữ nguyên cấu trúc module (tree-shaking tốt), React là peer dependency
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  publicDir: false,
  build: {
    outDir: 'dist-lib',
    emptyOutDir: true,
    sourcemap: true,
    minify: false,
    cssCodeSplit: true,
    lib: {
      entry: { 'bong-ui/index': 'src/bong-ui/index.ts', 'bong-ui': 'lib/bong-ui.css', 'bong-ui-core': 'lib/bong-ui-core.css' },
      formats: ['es'],
    },
    rollupOptions: {
      external: [/^react($|\/)/, /^react-dom($|\/)/, 'tailwind-merge', 'tailwind-variants', /^tailwind-variants\//, /^@base-ui\/react($|\/)/, 'class-variance-authority', 'clsx'],
      output: { preserveModules: true, preserveModulesRoot: 'src', entryFileNames: '[name].js', assetFileNames: '[name][extname]' },
    },
  },
})
