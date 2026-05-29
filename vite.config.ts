import { defineConfig } from 'vite'

export default defineConfig({
  build: {
    lib: {
      entry: 'src/index.ts',
      name: 'PcktButton',
      formats: ['es', 'iife'],
      fileName: (format) => `pckt-button.${format === 'iife' ? 'min' : 'esm'}.js`,
    },
    minify: false,
    sourcemap: true,
    target: 'es2021',
    rollupOptions: {
      external: [],
      output: {
        exports: 'named',
        globals: {},
        assetFileNames: 'pckt-button.[ext]',
      },
    },
  },
})
