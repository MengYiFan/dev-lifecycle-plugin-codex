import { defineConfig } from 'vite';
import path from 'path';

// This config is reserved for future bundling of the extension code with Vite if needed.
// Currently, the extension is compiled via TypeScript (tsc), but having this file
// simplifies switching to a bundled workflow without structural changes.
export default defineConfig({
  build: {
    sourcemap: true,
    outDir: 'out-bundle',
    lib: {
      entry: path.resolve(__dirname, 'src/extension.ts'),
      formats: ['cjs'],
      name: 'kl-dev-lifecycle-extension'
    },
    rollupOptions: {
      external: ['vscode']
    }
  }
});
