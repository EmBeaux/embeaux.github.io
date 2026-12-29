import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react-swc'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      input: {
        portfolio: 'index.html',
        projects: 'projects/index.html',
        experience: 'experience/index.html',
        island: 'frontera/index.html',
      },
    },
  },
})
