import { defineConfig } from 'wxt';

export default defineConfig({
  srcDir: 'src',
  entrypointsDir: 'src/entrypoints',
  extensionApi: 'chrome',
  // Make WXT stop guessing
  manifest: {
    name: 'ContextGhost',
    version: '0.0.1',
    description: 'Enrich ChatGPT prompts using a Cloudflare Worker and Supabase.',
  },
});
