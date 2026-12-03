import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // ... other configs
  optimizeDeps: {
    include: [
      '@mui/icons-material',
      //  safe:
      '@mui/material',
      '@emotion/react',
      '@emotion/styled'
    ]
  }
})
