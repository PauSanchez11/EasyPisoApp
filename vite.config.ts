import { defineConfig } from 'vite';
import { join } from 'path';

export default defineConfig({
  server: {
    fs: {
      // Permitir el acceso a la carpeta de Ionicons
      allow: [
        '../../node_modules/ionicons/dist/ionicons/'
      ]
    }
  }
});
