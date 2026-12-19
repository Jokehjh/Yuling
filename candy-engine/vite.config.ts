import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    outDir: 'dist-candy',
    emptyOutDir: true,
    target: 'es2020',
    minify: 'esbuild',
    lib: { entry: 'src/engine.ts', formats: ['es'], fileName: () => 'candy-engine.mjs' },
  },
});
