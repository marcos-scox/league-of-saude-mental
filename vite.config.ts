import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base relativa: funciona no GitHub Pages (usuario.github.io/repositorio/) e em qualquer hospedagem estática.
export default defineConfig({
  plugins: [react()],
  base: './',
});
