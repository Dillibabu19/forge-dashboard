import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig(({ command, mode }) => {
  if (command === 'build' && !loadEnv(mode, process.cwd()).VITE_API_URL) {
    throw new Error('Set VITE_API_URL to the address of forge-backend, in the environment or in .env.local. Without it, the pages would look for the API on the computer of whoever opens them.')
  }
  return { plugins: [react()] }
})
