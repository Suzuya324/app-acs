/// <reference types="vitest/config" />
import { defineConfig, type Plugin } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { VitePWA } from 'vite-plugin-pwa';
import { atalhosDoIcone } from './src/lib/atalhos';

// Regra de segurança (CSP): o app só pode carregar coisas dele mesmo e
// NÃO pode se conectar a nenhum outro endereço da internet, exceto a API do GitHub
// (sincronização entre os aparelhos do ACS, só com dados criptografados).
// Só é aplicada no build final (o modo de desenvolvimento precisa de conexões locais).
export const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  // Exceção (decisão do usuário): o desenho das ruas do mapa (OpenStreetMap), só imagens, só quando o ACS liga.
  "img-src 'self' data: https://tile.openstreetmap.org",
  "font-src 'self'",
  // Única exceção: a API do GitHub, para a sincronização (só vai uma cópia CRIPTOGRAFADA).
  "connect-src 'self' https://api.github.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'none'",
].join('; ');

function cspPlugin(): Plugin {
  return {
    name: 'csp',
    apply: 'build',
    transformIndexHtml(html) {
      return html.replace(
        '<meta charset="UTF-8" />',
        `<meta charset="UTF-8" />\n    <meta http-equiv="Content-Security-Policy" content="${CSP}" />`,
      );
    },
  };
}

export default defineConfig(({ mode }) => {
  // Edição básica (para colegas): outro nome no ícone; os dados ficam num banco separado (src/lib/edicao.ts).
  const basica = mode === 'basica';
  return {
  // Versão do app (data e hora da montagem), para conferir em Ajustes se o celular já atualizou.
  define: { __VERSAO__: JSON.stringify(new Date().toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'short' })) },
  // Caminhos relativos: funciona em qualquer endereço (ex.: usuario.github.io/app-acs/)
  base: './',
  plugins: [
    svelte(),
    cspPlugin(),
    // PWA: deixa o app instalável e funcionando SEM internet.
    // O "service worker" guarda os arquivos do app no celular. Ele NÃO guarda nem envia dados de pacientes.
    VitePWA({
      registerType: 'prompt', // avisa "nova versão" em vez de trocar sozinho no meio do uso
      injectRegister: false,
      includeAssets: ['icone.svg', 'apple-touch-icon.png'],
      manifest: {
        name: basica ? 'VDs básico' : 'Facilitador de VDs',
        short_name: basica ? 'VDs básico' : 'Facilitador',
        description: basica ? 'Versão básica: meta, buscar, roteiro de hoje, VD e fila do Fast. Dados só no celular.' : 'Visitas domiciliares, relatos e meta do mês. Dados só no celular.',
        lang: 'pt-BR',
        start_url: './',
        scope: './',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#0b6b5b',
        theme_color: '#0b6b5b',
        icons: [
          { src: 'icone-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icone-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icone-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
        // Segurar o ícone (Android) ou botão direito no ícone (computador): Nova VD, Buscar e Fila do Fast.
        shortcuts: atalhosDoIcone(),
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,webmanifest}'],
        navigateFallback: 'index.html',
        // A edição básica fica em …/basico/ e tem o seu próprio service worker: o da completa não mexe nela.
        navigateFallbackDenylist: basica ? [] : [/\/basico\//],
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  test: {
    include: ['src/**/*.test.ts'],
  },
};
});
