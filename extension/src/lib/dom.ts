/* DOM utilities for finding the ChatGPT composer elements and send button. */

/**
 * Find the current composer input element and send button in the ChatGPT UI.
 * The input may be either a textarea or a contenteditable div.  Both carry
 * the data-testid attribute "prompt-textarea".  The send button has the
 * data-testid attribute "send-button".
 */
export function findComposerElements(): {
  input: HTMLTextAreaElement | HTMLElement | undefined;
  sendButton: HTMLButtonElement | undefined;
} {
  // First try to find a textarea
  const textarea = document.querySelector<HTMLTextAreaElement>('textarea[data-testid="prompt-textarea"]');
  if (textarea) {
    const btn = document.querySelector<HTMLButtonElement>('button[data-testid="send-button"]');
    return { input: textarea, sendButton: btn || undefined };
  }
  // Fallback to contenteditable div
  const div = document.querySelector<HTMLElement>('div[contenteditable="true"][data-testid="prompt-textarea"][data-lexical-editor]');
  if (div) {
    const btn = document.querySelector<HTMLButtonElement>('button[data-testid="send-button"]');
    return { input: div, sendButton: btn || undefined };
  }
  return { input: undefined, sendButton: undefined };
}

/**
 * Extract plain text from the composer input.  For a textarea this is the
 * `value` property.  For a contenteditable element we return its
 * `textContent` trimmed.
 *
 * @param input The composer element.
 */
export function getComposerText(input: HTMLTextAreaElement | HTMLElement): string {
  if (input instanceof HTMLTextAreaElement) {
    return input.value;
  }
  return input.textContent || '';
}