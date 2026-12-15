import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  base: '/personal-os/',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon-180.png', 'icon-512.png'],
      manifest: {
        name: 'PERSONAL OS',
        short_name: 'PERSONAL OS',
        description: '개인 전략·실행 시스템',
        lang: 'ko',
        start_url: '/personal-os/index.html',
        scope: '/personal-os/',
        id: '/personal-os/index.html',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#F7F6F0',
        theme_color: '#146453',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        navigateFallback: '/personal-os/index.html',
        globPatterns: ['**/*.{js,css,html,ico,png,svg,webmanifest,woff2}'],
      },
    }),
  ],
})
