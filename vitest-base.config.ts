import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

// Configuración base que `ng test` combina con la suya (runnerConfig: true).
// Las pruebas corren en Chromium, pero Vitest resuelve la versión de Node de Firestore
// (usa gRPC y `process`), que falla en el navegador. Se fuerza la versión de navegador,
// la misma que usa `ng build`.
const firestoreBrowser = fileURLToPath(
  new URL('./node_modules/@firebase/firestore/dist/index.esm.js', import.meta.url)
);

export default defineConfig({
  resolve: {
    alias: [
      { find: /^firebase\/firestore$/, replacement: firestoreBrowser },
      { find: /^@firebase\/firestore$/, replacement: firestoreBrowser }
    ]
  }
});
