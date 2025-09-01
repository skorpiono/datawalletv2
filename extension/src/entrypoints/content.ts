import { defineContentScript } from '#imports';

export default defineContentScript({
  matches: [
    'https://chat.openai.com/*',
    'https://chatgpt.com/*',
    '*://*.openai.com/*',
  ],
  runAt: 'document_start',
  main() {
    void import('../content').then((m) => m?.init?.());
  },
});
