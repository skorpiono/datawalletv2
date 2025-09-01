import { findComposerElements, getComposerText } from './lib/dom';
import { setNativeValue, setContentEditableText } from './lib/nativeSetters';

let currentInput: HTMLTextAreaElement | HTMLElement | undefined;
let currentButton: HTMLButtonElement | undefined;
let isBusy = false;
let observer: MutationObserver | null = null;
let initialized = false;

/** Public init called from the WXT content entrypoint. */
export function init(): void {
  if (initialized) return;
  initialized = true;

  if (observer) {
    try { observer.disconnect(); } catch { /* ignore */ }
  }

  bindComposer();

  observer = new MutationObserver(() => {
    bindComposer();
  });
  observer.observe(document.body, { childList: true, subtree: true });
}

/** Attach interceptors to the current composer elements. */
function bindComposer(): void {
  const { input, sendButton } = findComposerElements();
  if (!input || !sendButton) return;

  if (input === currentInput && sendButton === currentButton) return;

  if (currentInput) currentInput.removeEventListener('keydown', onKeydown, true);
  if (currentButton) currentButton.removeEventListener('click', onClick, true);

  currentInput = input;
  currentButton = sendButton;

  input.addEventListener('keydown', onKeydown, true);
  sendButton.addEventListener('click', onClick, true);
}

function onKeydown(ev: KeyboardEvent): void {
  if (ev.key === 'Enter' && !ev.shiftKey && !(ev as any).isComposing) {
    ev.preventDefault();
    ev.stopImmediatePropagation();
    handleSend().catch(() => { isBusy = false; });
  }
}

function onClick(ev: MouseEvent): void {
  ev.preventDefault();
  ev.stopImmediatePropagation();
  handleSend().catch(() => { isBusy = false; });
}

/** Collects the prompt, asks background to enrich it, writes back, and triggers send. */
async function handleSend(): Promise<void> {
  if (isBusy) return;

  const { input, sendButton } = findComposerElements();
  if (!input || !sendButton) return;

  const text = getComposerText(input).trim();
  if (!text) return;

  isBusy = true;

  // Derive thread id from URL: ChatGPT uses `/c/<id>` in the path.
  const match = location.pathname.match(/\/c\/([^/]+)/);
  const threadId = match ? match[1] : '';

  const payload = {
    prompt: text,
    thread_id: threadId,
    url: location.href,
    tenant: undefined as string | undefined,
  };

  let response: any;
  try {
    response = await new Promise((resolve) => {
      chrome.runtime.sendMessage({ type: 'ENRICH', payload }, (res) => resolve(res));
    });
  } catch {
    response = null;
  }

  const enriched =
    response && typeof response.prompt_enriched === 'string'
      ? response.prompt_enriched
      : `${text}\n\nContext: none`;

  if (input instanceof HTMLTextAreaElement) {
    setNativeValue(input, enriched);
  } else {
    setContentEditableText(input, enriched);
  }

  const inputEvent = new InputEvent('input', { bubbles: true });
  input.dispatchEvent(inputEvent);

  setTimeout(() => {
    try { sendButton.click(); } finally { isBusy = false; }
  }, 0);
}
