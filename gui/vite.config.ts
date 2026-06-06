import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'pwa-icon.svg'],
      manifest: {
        name: 'Aapep\'s Arena',
        short_name: 'Aapep\'s Arena',
        description: '3D Tactical Fantasy Roguelike',
        theme_color: '#050510',
        background_color: '#050510',
        display: 'standalone',
        orientation: 'landscape',
        icons: [
          {
            src: 'pwa-icon.svg',
            sizes: '512x512',
            type: 'image/svg+xml',
            purpose: 'any'
          },
          {
            src: 'pwa-icon.svg',
            sizes: '512x512',
            type: 'image/svg+xml',
            purpose: 'maskable'
          }
        ]
      }
    })
  ],
  base: '/XCom-Claude-Gemma/', // Required for GitHub Pages
  build: {
    outDir: 'dist',
  }
})
