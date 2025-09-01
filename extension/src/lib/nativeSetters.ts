/*
 * Functions to update the value of controlled form elements using their
 * native property setters.  React and other frameworks override
 * properties like `value` on form elements.  To change the value
 * programmatically while preserving internal state we need to call
 * the native setter from the element's prototype.
 */

/**
 * Set the value of a textarea element using its native setter.
 *
 * @param el The textarea element to update.
 * @param value The new value to assign.
 */
export function setNativeValue(el: HTMLTextAreaElement, value: string): void {
  const prototype = Object.getPrototypeOf(el);
  const descriptor = Object.getOwnPropertyDescriptor(prototype, 'value');
  if (descriptor && descriptor.set) {
    descriptor.set.call(el, value);
  } else {
    // Fallback in unlikely case: assign directly.
    (el as any).value = value;
  }
}

/**
 * Set the text content of a contenteditable element.  For contenteditable
 * elements React does not override textContent so a simple assignment
 * suffices, but we keep this helper for symmetry.
 *
 * @param el The element whose textContent should be replaced.
 * @param value The new text.
 */
export function setContentEditableText(el: HTMLElement, value: string): void {
  el.textContent = value;
}