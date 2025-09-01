var content = function() {
  "use strict";var __defProp = Object.defineProperty;
var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);

  var _a, _b;
  function defineContentScript(definition2) {
    return definition2;
  }
  const definition = defineContentScript({
    matches: [
      "https://chat.openai.com/*",
      "https://chatgpt.com/*",
      "*://*.openai.com/*"
    ],
    runAt: "document_start",
    main() {
      void Promise.resolve().then(() => content2).then((m) => {
        var _a2;
        return (_a2 = m == null ? void 0 : m.init) == null ? void 0 : _a2.call(m);
      });
    }
  });
  const browser$1 = ((_b = (_a = globalThis.browser) == null ? void 0 : _a.runtime) == null ? void 0 : _b.id) ? globalThis.browser : globalThis.chrome;
  const browser = browser$1;
  function print$1(method, ...args) {
    if (typeof args[0] === "string") {
      const message = args.shift();
      method(`[wxt] ${message}`, ...args);
    } else {
      method("[wxt]", ...args);
    }
  }
  const logger$1 = {
    debug: (...args) => print$1(console.debug, ...args),
    log: (...args) => print$1(console.log, ...args),
    warn: (...args) => print$1(console.warn, ...args),
    error: (...args) => print$1(console.error, ...args)
  };
  const _WxtLocationChangeEvent = class _WxtLocationChangeEvent extends Event {
    constructor(newUrl, oldUrl) {
      super(_WxtLocationChangeEvent.EVENT_NAME, {});
      this.newUrl = newUrl;
      this.oldUrl = oldUrl;
    }
  };
  __publicField(_WxtLocationChangeEvent, "EVENT_NAME", getUniqueEventName("wxt:locationchange"));
  let WxtLocationChangeEvent = _WxtLocationChangeEvent;
  function getUniqueEventName(eventName) {
    var _a2;
    return `${(_a2 = browser == null ? void 0 : browser.runtime) == null ? void 0 : _a2.id}:${"content"}:${eventName}`;
  }
  function createLocationWatcher(ctx) {
    let interval;
    let oldUrl;
    return {
      /**
       * Ensure the location watcher is actively looking for URL changes. If it's already watching,
       * this is a noop.
       */
      run() {
        if (interval != null) return;
        oldUrl = new URL(location.href);
        interval = ctx.setInterval(() => {
          let newUrl = new URL(location.href);
          if (newUrl.href !== oldUrl.href) {
            window.dispatchEvent(new WxtLocationChangeEvent(newUrl, oldUrl));
            oldUrl = newUrl;
          }
        }, 1e3);
      }
    };
  }
  const _ContentScriptContext = class _ContentScriptContext {
    constructor(contentScriptName, options) {
      __publicField(this, "isTopFrame", window.self === window.top);
      __publicField(this, "abortController");
      __publicField(this, "locationWatcher", createLocationWatcher(this));
      __publicField(this, "receivedMessageIds", /* @__PURE__ */ new Set());
      this.contentScriptName = contentScriptName;
      this.options = options;
      this.abortController = new AbortController();
      if (this.isTopFrame) {
        this.listenForNewerScripts({ ignoreFirstEvent: true });
        this.stopOldScripts();
      } else {
        this.listenForNewerScripts();
      }
    }
    get signal() {
      return this.abortController.signal;
    }
    abort(reason) {
      return this.abortController.abort(reason);
    }
    get isInvalid() {
      if (browser.runtime.id == null) {
        this.notifyInvalidated();
      }
      return this.signal.aborted;
    }
    get isValid() {
      return !this.isInvalid;
    }
    /**
     * Add a listener that is called when the content script's context is invalidated.
     *
     * @returns A function to remove the listener.
     *
     * @example
     * browser.runtime.onMessage.addListener(cb);
     * const removeInvalidatedListener = ctx.onInvalidated(() => {
     *   browser.runtime.onMessage.removeListener(cb);
     * })
     * // ...
     * removeInvalidatedListener();
     */
    onInvalidated(cb) {
      this.signal.addEventListener("abort", cb);
      return () => this.signal.removeEventListener("abort", cb);
    }
    /**
     * Return a promise that never resolves. Useful if you have an async function that shouldn't run
     * after the context is expired.
     *
     * @example
     * const getValueFromStorage = async () => {
     *   if (ctx.isInvalid) return ctx.block();
     *
     *   // ...
     * }
     */
    block() {
      return new Promise(() => {
      });
    }
    /**
     * Wrapper around `window.setInterval` that automatically clears the interval when invalidated.
     *
     * Intervals can be cleared by calling the normal `clearInterval` function.
     */
    setInterval(handler, timeout) {
      const id = setInterval(() => {
        if (this.isValid) handler();
      }, timeout);
      this.onInvalidated(() => clearInterval(id));
      return id;
    }
    /**
     * Wrapper around `window.setTimeout` that automatically clears the interval when invalidated.
     *
     * Timeouts can be cleared by calling the normal `setTimeout` function.
     */
    setTimeout(handler, timeout) {
      const id = setTimeout(() => {
        if (this.isValid) handler();
      }, timeout);
      this.onInvalidated(() => clearTimeout(id));
      return id;
    }
    /**
     * Wrapper around `window.requestAnimationFrame` that automatically cancels the request when
     * invalidated.
     *
     * Callbacks can be canceled by calling the normal `cancelAnimationFrame` function.
     */
    requestAnimationFrame(callback) {
      const id = requestAnimationFrame((...args) => {
        if (this.isValid) callback(...args);
      });
      this.onInvalidated(() => cancelAnimationFrame(id));
      return id;
    }
    /**
     * Wrapper around `window.requestIdleCallback` that automatically cancels the request when
     * invalidated.
     *
     * Callbacks can be canceled by calling the normal `cancelIdleCallback` function.
     */
    requestIdleCallback(callback, options) {
      const id = requestIdleCallback((...args) => {
        if (!this.signal.aborted) callback(...args);
      }, options);
      this.onInvalidated(() => cancelIdleCallback(id));
      return id;
    }
    addEventListener(target, type, handler, options) {
      var _a2;
      if (type === "wxt:locationchange") {
        if (this.isValid) this.locationWatcher.run();
      }
      (_a2 = target.addEventListener) == null ? void 0 : _a2.call(
        target,
        type.startsWith("wxt:") ? getUniqueEventName(type) : type,
        handler,
        {
          ...options,
          signal: this.signal
        }
      );
    }
    /**
     * @internal
     * Abort the abort controller and execute all `onInvalidated` listeners.
     */
    notifyInvalidated() {
      this.abort("Content script context invalidated");
      logger$1.debug(
        `Content script "${this.contentScriptName}" context invalidated`
      );
    }
    stopOldScripts() {
      window.postMessage(
        {
          type: _ContentScriptContext.SCRIPT_STARTED_MESSAGE_TYPE,
          contentScriptName: this.contentScriptName,
          messageId: Math.random().toString(36).slice(2)
        },
        "*"
      );
    }
    verifyScriptStartedEvent(event) {
      var _a2, _b2, _c;
      const isScriptStartedEvent = ((_a2 = event.data) == null ? void 0 : _a2.type) === _ContentScriptContext.SCRIPT_STARTED_MESSAGE_TYPE;
      const isSameContentScript = ((_b2 = event.data) == null ? void 0 : _b2.contentScriptName) === this.contentScriptName;
      const isNotDuplicate = !this.receivedMessageIds.has((_c = event.data) == null ? void 0 : _c.messageId);
      return isScriptStartedEvent && isSameContentScript && isNotDuplicate;
    }
    listenForNewerScripts(options) {
      let isFirst = true;
      const cb = (event) => {
        if (this.verifyScriptStartedEvent(event)) {
          this.receivedMessageIds.add(event.data.messageId);
          const wasFirst = isFirst;
          isFirst = false;
          if (wasFirst && (options == null ? void 0 : options.ignoreFirstEvent)) return;
          this.notifyInvalidated();
        }
      };
      addEventListener("message", cb);
      this.onInvalidated(() => removeEventListener("message", cb));
    }
  };
  __publicField(_ContentScriptContext, "SCRIPT_STARTED_MESSAGE_TYPE", getUniqueEventName(
    "wxt:content-script-started"
  ));
  let ContentScriptContext = _ContentScriptContext;
  function initPlugins() {
  }
  function print(method, ...args) {
    if (typeof args[0] === "string") {
      const message = args.shift();
      method(`[wxt] ${message}`, ...args);
    } else {
      method("[wxt]", ...args);
    }
  }
  const logger = {
    debug: (...args) => print(console.debug, ...args),
    log: (...args) => print(console.log, ...args),
    warn: (...args) => print(console.warn, ...args),
    error: (...args) => print(console.error, ...args)
  };
  const result = (async () => {
    try {
      initPlugins();
      const { main, ...options } = definition;
      const ctx = new ContentScriptContext("content", options);
      return await main(ctx);
    } catch (err) {
      logger.error(
        `The content script "${"content"}" crashed on startup!`,
        err
      );
      throw err;
    }
  })();
  function findComposerElements() {
    const textarea = document.querySelector('textarea[data-testid="prompt-textarea"]');
    if (textarea) {
      const btn = document.querySelector('button[data-testid="send-button"]');
      return { input: textarea, sendButton: btn || void 0 };
    }
    const div = document.querySelector('div[contenteditable="true"][data-testid="prompt-textarea"][data-lexical-editor]');
    if (div) {
      const btn = document.querySelector('button[data-testid="send-button"]');
      return { input: div, sendButton: btn || void 0 };
    }
    return { input: void 0, sendButton: void 0 };
  }
  function getComposerText(input) {
    if (input instanceof HTMLTextAreaElement) {
      return input.value;
    }
    return input.textContent || "";
  }
  function setNativeValue(el, value) {
    const prototype = Object.getPrototypeOf(el);
    const descriptor = Object.getOwnPropertyDescriptor(prototype, "value");
    if (descriptor && descriptor.set) {
      descriptor.set.call(el, value);
    } else {
      el.value = value;
    }
  }
  function setContentEditableText(el, value) {
    el.textContent = value;
  }
  let currentInput;
  let currentButton;
  let isBusy = false;
  let observer = null;
  let initialized = false;
  function init() {
    if (initialized) return;
    initialized = true;
    if (observer) {
      try {
        observer.disconnect();
      } catch {
      }
    }
    bindComposer();
    observer = new MutationObserver(() => {
      bindComposer();
    });
    observer.observe(document.body, { childList: true, subtree: true });
  }
  function bindComposer() {
    const { input, sendButton } = findComposerElements();
    if (!input || !sendButton) return;
    if (input === currentInput && sendButton === currentButton) return;
    if (currentInput) currentInput.removeEventListener("keydown", onKeydown, true);
    if (currentButton) currentButton.removeEventListener("click", onClick, true);
    currentInput = input;
    currentButton = sendButton;
    input.addEventListener("keydown", onKeydown, true);
    sendButton.addEventListener("click", onClick, true);
  }
  function onKeydown(ev) {
    if (ev.key === "Enter" && !ev.shiftKey && !ev.isComposing) {
      ev.preventDefault();
      ev.stopImmediatePropagation();
      handleSend().catch(() => {
        isBusy = false;
      });
    }
  }
  function onClick(ev) {
    ev.preventDefault();
    ev.stopImmediatePropagation();
    handleSend().catch(() => {
      isBusy = false;
    });
  }
  async function handleSend() {
    if (isBusy) return;
    const { input, sendButton } = findComposerElements();
    if (!input || !sendButton) return;
    const text = getComposerText(input).trim();
    if (!text) return;
    isBusy = true;
    const match = location.pathname.match(/\/c\/([^/]+)/);
    const threadId = match ? match[1] : "";
    const payload = {
      prompt: text,
      thread_id: threadId,
      url: location.href,
      tenant: void 0
    };
    let response;
    try {
      response = await new Promise((resolve) => {
        chrome.runtime.sendMessage({ type: "ENRICH", payload }, (res) => resolve(res));
      });
    } catch {
      response = null;
    }
    const enriched = response && typeof response.prompt_enriched === "string" ? response.prompt_enriched : `${text}

Context: none`;
    if (input instanceof HTMLTextAreaElement) {
      setNativeValue(input, enriched);
    } else {
      setContentEditableText(input, enriched);
    }
    const inputEvent = new InputEvent("input", { bubbles: true });
    input.dispatchEvent(inputEvent);
    setTimeout(() => {
      try {
        sendButton.click();
      } finally {
        isBusy = false;
      }
    }, 0);
  }
  const content2 = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
    __proto__: null,
    init
  }, Symbol.toStringTag, { value: "Module" }));
  return result;
}();
//# sourceMappingURL=data:application/json;charset=utf-8;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiY29udGVudC5qcyIsInNvdXJjZXMiOlsiLi4vLi4vLi4vLi4vbm9kZV9tb2R1bGVzLy5wbnBtL3d4dEAwLjIwLjhfQHR5cGVzK25vZGVAMjQuMy4wX3JvbGx1cEA0LjUwLjAvbm9kZV9tb2R1bGVzL3d4dC9kaXN0L3V0aWxzL2RlZmluZS1jb250ZW50LXNjcmlwdC5tanMiLCIuLi8uLi8uLi8uLi9zcmMvZW50cnlwb2ludHMvY29udGVudC50cyIsIi4uLy4uLy4uLy4uL25vZGVfbW9kdWxlcy8ucG5wbS9Ad3h0LWRlditicm93c2VyQDAuMS40L25vZGVfbW9kdWxlcy9Ad3h0LWRldi9icm93c2VyL3NyYy9pbmRleC5tanMiLCIuLi8uLi8uLi8uLi9ub2RlX21vZHVsZXMvLnBucG0vd3h0QDAuMjAuOF9AdHlwZXMrbm9kZUAyNC4zLjBfcm9sbHVwQDQuNTAuMC9ub2RlX21vZHVsZXMvd3h0L2Rpc3QvYnJvd3Nlci5tanMiLCIuLi8uLi8uLi8uLi9ub2RlX21vZHVsZXMvLnBucG0vd3h0QDAuMjAuOF9AdHlwZXMrbm9kZUAyNC4zLjBfcm9sbHVwQDQuNTAuMC9ub2RlX21vZHVsZXMvd3h0L2Rpc3QvdXRpbHMvaW50ZXJuYWwvbG9nZ2VyLm1qcyIsIi4uLy4uLy4uLy4uL25vZGVfbW9kdWxlcy8ucG5wbS93eHRAMC4yMC44X0B0eXBlcytub2RlQDI0LjMuMF9yb2xsdXBANC41MC4wL25vZGVfbW9kdWxlcy93eHQvZGlzdC91dGlscy9pbnRlcm5hbC9jdXN0b20tZXZlbnRzLm1qcyIsIi4uLy4uLy4uLy4uL25vZGVfbW9kdWxlcy8ucG5wbS93eHRAMC4yMC44X0B0eXBlcytub2RlQDI0LjMuMF9yb2xsdXBANC41MC4wL25vZGVfbW9kdWxlcy93eHQvZGlzdC91dGlscy9pbnRlcm5hbC9sb2NhdGlvbi13YXRjaGVyLm1qcyIsIi4uLy4uLy4uLy4uL25vZGVfbW9kdWxlcy8ucG5wbS93eHRAMC4yMC44X0B0eXBlcytub2RlQDI0LjMuMF9yb2xsdXBANC41MC4wL25vZGVfbW9kdWxlcy93eHQvZGlzdC91dGlscy9jb250ZW50LXNjcmlwdC1jb250ZXh0Lm1qcyIsIi4uLy4uLy4uLy4uL3NyYy9saWIvZG9tLnRzIiwiLi4vLi4vLi4vLi4vc3JjL2xpYi9uYXRpdmVTZXR0ZXJzLnRzIiwiLi4vLi4vLi4vLi4vc3JjL2NvbnRlbnQudHMiXSwic291cmNlc0NvbnRlbnQiOlsiZXhwb3J0IGZ1bmN0aW9uIGRlZmluZUNvbnRlbnRTY3JpcHQoZGVmaW5pdGlvbikge1xuICByZXR1cm4gZGVmaW5pdGlvbjtcbn1cbiIsImltcG9ydCB7IGRlZmluZUNvbnRlbnRTY3JpcHQgfSBmcm9tICcjaW1wb3J0cyc7XHJcblxyXG5leHBvcnQgZGVmYXVsdCBkZWZpbmVDb250ZW50U2NyaXB0KHtcclxuICBtYXRjaGVzOiBbXHJcbiAgICAnaHR0cHM6Ly9jaGF0Lm9wZW5haS5jb20vKicsXHJcbiAgICAnaHR0cHM6Ly9jaGF0Z3B0LmNvbS8qJyxcclxuICAgICcqOi8vKi5vcGVuYWkuY29tLyonLFxyXG4gIF0sXHJcbiAgcnVuQXQ6ICdkb2N1bWVudF9zdGFydCcsXHJcbiAgbWFpbigpIHtcclxuICAgIHZvaWQgaW1wb3J0KCcuLi9jb250ZW50JykudGhlbigobSkgPT4gbT8uaW5pdD8uKCkpO1xyXG4gIH0sXHJcbn0pO1xyXG4iLCIvLyAjcmVnaW9uIHNuaXBwZXRcbmV4cG9ydCBjb25zdCBicm93c2VyID0gZ2xvYmFsVGhpcy5icm93c2VyPy5ydW50aW1lPy5pZFxuICA/IGdsb2JhbFRoaXMuYnJvd3NlclxuICA6IGdsb2JhbFRoaXMuY2hyb21lO1xuLy8gI2VuZHJlZ2lvbiBzbmlwcGV0XG4iLCJpbXBvcnQgeyBicm93c2VyIGFzIF9icm93c2VyIH0gZnJvbSBcIkB3eHQtZGV2L2Jyb3dzZXJcIjtcbmV4cG9ydCBjb25zdCBicm93c2VyID0gX2Jyb3dzZXI7XG5leHBvcnQge307XG4iLCJmdW5jdGlvbiBwcmludChtZXRob2QsIC4uLmFyZ3MpIHtcbiAgaWYgKGltcG9ydC5tZXRhLmVudi5NT0RFID09PSBcInByb2R1Y3Rpb25cIikgcmV0dXJuO1xuICBpZiAodHlwZW9mIGFyZ3NbMF0gPT09IFwic3RyaW5nXCIpIHtcbiAgICBjb25zdCBtZXNzYWdlID0gYXJncy5zaGlmdCgpO1xuICAgIG1ldGhvZChgW3d4dF0gJHttZXNzYWdlfWAsIC4uLmFyZ3MpO1xuICB9IGVsc2Uge1xuICAgIG1ldGhvZChcIlt3eHRdXCIsIC4uLmFyZ3MpO1xuICB9XG59XG5leHBvcnQgY29uc3QgbG9nZ2VyID0ge1xuICBkZWJ1ZzogKC4uLmFyZ3MpID0+IHByaW50KGNvbnNvbGUuZGVidWcsIC4uLmFyZ3MpLFxuICBsb2c6ICguLi5hcmdzKSA9PiBwcmludChjb25zb2xlLmxvZywgLi4uYXJncyksXG4gIHdhcm46ICguLi5hcmdzKSA9PiBwcmludChjb25zb2xlLndhcm4sIC4uLmFyZ3MpLFxuICBlcnJvcjogKC4uLmFyZ3MpID0+IHByaW50KGNvbnNvbGUuZXJyb3IsIC4uLmFyZ3MpXG59O1xuIiwiaW1wb3J0IHsgYnJvd3NlciB9IGZyb20gXCJ3eHQvYnJvd3NlclwiO1xuZXhwb3J0IGNsYXNzIFd4dExvY2F0aW9uQ2hhbmdlRXZlbnQgZXh0ZW5kcyBFdmVudCB7XG4gIGNvbnN0cnVjdG9yKG5ld1VybCwgb2xkVXJsKSB7XG4gICAgc3VwZXIoV3h0TG9jYXRpb25DaGFuZ2VFdmVudC5FVkVOVF9OQU1FLCB7fSk7XG4gICAgdGhpcy5uZXdVcmwgPSBuZXdVcmw7XG4gICAgdGhpcy5vbGRVcmwgPSBvbGRVcmw7XG4gIH1cbiAgc3RhdGljIEVWRU5UX05BTUUgPSBnZXRVbmlxdWVFdmVudE5hbWUoXCJ3eHQ6bG9jYXRpb25jaGFuZ2VcIik7XG59XG5leHBvcnQgZnVuY3Rpb24gZ2V0VW5pcXVlRXZlbnROYW1lKGV2ZW50TmFtZSkge1xuICByZXR1cm4gYCR7YnJvd3Nlcj8ucnVudGltZT8uaWR9OiR7aW1wb3J0Lm1ldGEuZW52LkVOVFJZUE9JTlR9OiR7ZXZlbnROYW1lfWA7XG59XG4iLCJpbXBvcnQgeyBXeHRMb2NhdGlvbkNoYW5nZUV2ZW50IH0gZnJvbSBcIi4vY3VzdG9tLWV2ZW50cy5tanNcIjtcbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVMb2NhdGlvbldhdGNoZXIoY3R4KSB7XG4gIGxldCBpbnRlcnZhbDtcbiAgbGV0IG9sZFVybDtcbiAgcmV0dXJuIHtcbiAgICAvKipcbiAgICAgKiBFbnN1cmUgdGhlIGxvY2F0aW9uIHdhdGNoZXIgaXMgYWN0aXZlbHkgbG9va2luZyBmb3IgVVJMIGNoYW5nZXMuIElmIGl0J3MgYWxyZWFkeSB3YXRjaGluZyxcbiAgICAgKiB0aGlzIGlzIGEgbm9vcC5cbiAgICAgKi9cbiAgICBydW4oKSB7XG4gICAgICBpZiAoaW50ZXJ2YWwgIT0gbnVsbCkgcmV0dXJuO1xuICAgICAgb2xkVXJsID0gbmV3IFVSTChsb2NhdGlvbi5ocmVmKTtcbiAgICAgIGludGVydmFsID0gY3R4LnNldEludGVydmFsKCgpID0+IHtcbiAgICAgICAgbGV0IG5ld1VybCA9IG5ldyBVUkwobG9jYXRpb24uaHJlZik7XG4gICAgICAgIGlmIChuZXdVcmwuaHJlZiAhPT0gb2xkVXJsLmhyZWYpIHtcbiAgICAgICAgICB3aW5kb3cuZGlzcGF0Y2hFdmVudChuZXcgV3h0TG9jYXRpb25DaGFuZ2VFdmVudChuZXdVcmwsIG9sZFVybCkpO1xuICAgICAgICAgIG9sZFVybCA9IG5ld1VybDtcbiAgICAgICAgfVxuICAgICAgfSwgMWUzKTtcbiAgICB9XG4gIH07XG59XG4iLCJpbXBvcnQgeyBicm93c2VyIH0gZnJvbSBcInd4dC9icm93c2VyXCI7XG5pbXBvcnQgeyBsb2dnZXIgfSBmcm9tIFwiLi4vdXRpbHMvaW50ZXJuYWwvbG9nZ2VyLm1qc1wiO1xuaW1wb3J0IHtcbiAgZ2V0VW5pcXVlRXZlbnROYW1lXG59IGZyb20gXCIuL2ludGVybmFsL2N1c3RvbS1ldmVudHMubWpzXCI7XG5pbXBvcnQgeyBjcmVhdGVMb2NhdGlvbldhdGNoZXIgfSBmcm9tIFwiLi9pbnRlcm5hbC9sb2NhdGlvbi13YXRjaGVyLm1qc1wiO1xuZXhwb3J0IGNsYXNzIENvbnRlbnRTY3JpcHRDb250ZXh0IHtcbiAgY29uc3RydWN0b3IoY29udGVudFNjcmlwdE5hbWUsIG9wdGlvbnMpIHtcbiAgICB0aGlzLmNvbnRlbnRTY3JpcHROYW1lID0gY29udGVudFNjcmlwdE5hbWU7XG4gICAgdGhpcy5vcHRpb25zID0gb3B0aW9ucztcbiAgICB0aGlzLmFib3J0Q29udHJvbGxlciA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgICBpZiAodGhpcy5pc1RvcEZyYW1lKSB7XG4gICAgICB0aGlzLmxpc3RlbkZvck5ld2VyU2NyaXB0cyh7IGlnbm9yZUZpcnN0RXZlbnQ6IHRydWUgfSk7XG4gICAgICB0aGlzLnN0b3BPbGRTY3JpcHRzKCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMubGlzdGVuRm9yTmV3ZXJTY3JpcHRzKCk7XG4gICAgfVxuICB9XG4gIHN0YXRpYyBTQ1JJUFRfU1RBUlRFRF9NRVNTQUdFX1RZUEUgPSBnZXRVbmlxdWVFdmVudE5hbWUoXG4gICAgXCJ3eHQ6Y29udGVudC1zY3JpcHQtc3RhcnRlZFwiXG4gICk7XG4gIGlzVG9wRnJhbWUgPSB3aW5kb3cuc2VsZiA9PT0gd2luZG93LnRvcDtcbiAgYWJvcnRDb250cm9sbGVyO1xuICBsb2NhdGlvbldhdGNoZXIgPSBjcmVhdGVMb2NhdGlvbldhdGNoZXIodGhpcyk7XG4gIHJlY2VpdmVkTWVzc2FnZUlkcyA9IC8qIEBfX1BVUkVfXyAqLyBuZXcgU2V0KCk7XG4gIGdldCBzaWduYWwoKSB7XG4gICAgcmV0dXJuIHRoaXMuYWJvcnRDb250cm9sbGVyLnNpZ25hbDtcbiAgfVxuICBhYm9ydChyZWFzb24pIHtcbiAgICByZXR1cm4gdGhpcy5hYm9ydENvbnRyb2xsZXIuYWJvcnQocmVhc29uKTtcbiAgfVxuICBnZXQgaXNJbnZhbGlkKCkge1xuICAgIGlmIChicm93c2VyLnJ1bnRpbWUuaWQgPT0gbnVsbCkge1xuICAgICAgdGhpcy5ub3RpZnlJbnZhbGlkYXRlZCgpO1xuICAgIH1cbiAgICByZXR1cm4gdGhpcy5zaWduYWwuYWJvcnRlZDtcbiAgfVxuICBnZXQgaXNWYWxpZCgpIHtcbiAgICByZXR1cm4gIXRoaXMuaXNJbnZhbGlkO1xuICB9XG4gIC8qKlxuICAgKiBBZGQgYSBsaXN0ZW5lciB0aGF0IGlzIGNhbGxlZCB3aGVuIHRoZSBjb250ZW50IHNjcmlwdCdzIGNvbnRleHQgaXMgaW52YWxpZGF0ZWQuXG4gICAqXG4gICAqIEByZXR1cm5zIEEgZnVuY3Rpb24gdG8gcmVtb3ZlIHRoZSBsaXN0ZW5lci5cbiAgICpcbiAgICogQGV4YW1wbGVcbiAgICogYnJvd3Nlci5ydW50aW1lLm9uTWVzc2FnZS5hZGRMaXN0ZW5lcihjYik7XG4gICAqIGNvbnN0IHJlbW92ZUludmFsaWRhdGVkTGlzdGVuZXIgPSBjdHgub25JbnZhbGlkYXRlZCgoKSA9PiB7XG4gICAqICAgYnJvd3Nlci5ydW50aW1lLm9uTWVzc2FnZS5yZW1vdmVMaXN0ZW5lcihjYik7XG4gICAqIH0pXG4gICAqIC8vIC4uLlxuICAgKiByZW1vdmVJbnZhbGlkYXRlZExpc3RlbmVyKCk7XG4gICAqL1xuICBvbkludmFsaWRhdGVkKGNiKSB7XG4gICAgdGhpcy5zaWduYWwuYWRkRXZlbnRMaXN0ZW5lcihcImFib3J0XCIsIGNiKTtcbiAgICByZXR1cm4gKCkgPT4gdGhpcy5zaWduYWwucmVtb3ZlRXZlbnRMaXN0ZW5lcihcImFib3J0XCIsIGNiKTtcbiAgfVxuICAvKipcbiAgICogUmV0dXJuIGEgcHJvbWlzZSB0aGF0IG5ldmVyIHJlc29sdmVzLiBVc2VmdWwgaWYgeW91IGhhdmUgYW4gYXN5bmMgZnVuY3Rpb24gdGhhdCBzaG91bGRuJ3QgcnVuXG4gICAqIGFmdGVyIHRoZSBjb250ZXh0IGlzIGV4cGlyZWQuXG4gICAqXG4gICAqIEBleGFtcGxlXG4gICAqIGNvbnN0IGdldFZhbHVlRnJvbVN0b3JhZ2UgPSBhc3luYyAoKSA9PiB7XG4gICAqICAgaWYgKGN0eC5pc0ludmFsaWQpIHJldHVybiBjdHguYmxvY2soKTtcbiAgICpcbiAgICogICAvLyAuLi5cbiAgICogfVxuICAgKi9cbiAgYmxvY2soKSB7XG4gICAgcmV0dXJuIG5ldyBQcm9taXNlKCgpID0+IHtcbiAgICB9KTtcbiAgfVxuICAvKipcbiAgICogV3JhcHBlciBhcm91bmQgYHdpbmRvdy5zZXRJbnRlcnZhbGAgdGhhdCBhdXRvbWF0aWNhbGx5IGNsZWFycyB0aGUgaW50ZXJ2YWwgd2hlbiBpbnZhbGlkYXRlZC5cbiAgICpcbiAgICogSW50ZXJ2YWxzIGNhbiBiZSBjbGVhcmVkIGJ5IGNhbGxpbmcgdGhlIG5vcm1hbCBgY2xlYXJJbnRlcnZhbGAgZnVuY3Rpb24uXG4gICAqL1xuICBzZXRJbnRlcnZhbChoYW5kbGVyLCB0aW1lb3V0KSB7XG4gICAgY29uc3QgaWQgPSBzZXRJbnRlcnZhbCgoKSA9PiB7XG4gICAgICBpZiAodGhpcy5pc1ZhbGlkKSBoYW5kbGVyKCk7XG4gICAgfSwgdGltZW91dCk7XG4gICAgdGhpcy5vbkludmFsaWRhdGVkKCgpID0+IGNsZWFySW50ZXJ2YWwoaWQpKTtcbiAgICByZXR1cm4gaWQ7XG4gIH1cbiAgLyoqXG4gICAqIFdyYXBwZXIgYXJvdW5kIGB3aW5kb3cuc2V0VGltZW91dGAgdGhhdCBhdXRvbWF0aWNhbGx5IGNsZWFycyB0aGUgaW50ZXJ2YWwgd2hlbiBpbnZhbGlkYXRlZC5cbiAgICpcbiAgICogVGltZW91dHMgY2FuIGJlIGNsZWFyZWQgYnkgY2FsbGluZyB0aGUgbm9ybWFsIGBzZXRUaW1lb3V0YCBmdW5jdGlvbi5cbiAgICovXG4gIHNldFRpbWVvdXQoaGFuZGxlciwgdGltZW91dCkge1xuICAgIGNvbnN0IGlkID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAodGhpcy5pc1ZhbGlkKSBoYW5kbGVyKCk7XG4gICAgfSwgdGltZW91dCk7XG4gICAgdGhpcy5vbkludmFsaWRhdGVkKCgpID0+IGNsZWFyVGltZW91dChpZCkpO1xuICAgIHJldHVybiBpZDtcbiAgfVxuICAvKipcbiAgICogV3JhcHBlciBhcm91bmQgYHdpbmRvdy5yZXF1ZXN0QW5pbWF0aW9uRnJhbWVgIHRoYXQgYXV0b21hdGljYWxseSBjYW5jZWxzIHRoZSByZXF1ZXN0IHdoZW5cbiAgICogaW52YWxpZGF0ZWQuXG4gICAqXG4gICAqIENhbGxiYWNrcyBjYW4gYmUgY2FuY2VsZWQgYnkgY2FsbGluZyB0aGUgbm9ybWFsIGBjYW5jZWxBbmltYXRpb25GcmFtZWAgZnVuY3Rpb24uXG4gICAqL1xuICByZXF1ZXN0QW5pbWF0aW9uRnJhbWUoY2FsbGJhY2spIHtcbiAgICBjb25zdCBpZCA9IHJlcXVlc3RBbmltYXRpb25GcmFtZSgoLi4uYXJncykgPT4ge1xuICAgICAgaWYgKHRoaXMuaXNWYWxpZCkgY2FsbGJhY2soLi4uYXJncyk7XG4gICAgfSk7XG4gICAgdGhpcy5vbkludmFsaWRhdGVkKCgpID0+IGNhbmNlbEFuaW1hdGlvbkZyYW1lKGlkKSk7XG4gICAgcmV0dXJuIGlkO1xuICB9XG4gIC8qKlxuICAgKiBXcmFwcGVyIGFyb3VuZCBgd2luZG93LnJlcXVlc3RJZGxlQ2FsbGJhY2tgIHRoYXQgYXV0b21hdGljYWxseSBjYW5jZWxzIHRoZSByZXF1ZXN0IHdoZW5cbiAgICogaW52YWxpZGF0ZWQuXG4gICAqXG4gICAqIENhbGxiYWNrcyBjYW4gYmUgY2FuY2VsZWQgYnkgY2FsbGluZyB0aGUgbm9ybWFsIGBjYW5jZWxJZGxlQ2FsbGJhY2tgIGZ1bmN0aW9uLlxuICAgKi9cbiAgcmVxdWVzdElkbGVDYWxsYmFjayhjYWxsYmFjaywgb3B0aW9ucykge1xuICAgIGNvbnN0IGlkID0gcmVxdWVzdElkbGVDYWxsYmFjaygoLi4uYXJncykgPT4ge1xuICAgICAgaWYgKCF0aGlzLnNpZ25hbC5hYm9ydGVkKSBjYWxsYmFjayguLi5hcmdzKTtcbiAgICB9LCBvcHRpb25zKTtcbiAgICB0aGlzLm9uSW52YWxpZGF0ZWQoKCkgPT4gY2FuY2VsSWRsZUNhbGxiYWNrKGlkKSk7XG4gICAgcmV0dXJuIGlkO1xuICB9XG4gIGFkZEV2ZW50TGlzdGVuZXIodGFyZ2V0LCB0eXBlLCBoYW5kbGVyLCBvcHRpb25zKSB7XG4gICAgaWYgKHR5cGUgPT09IFwid3h0OmxvY2F0aW9uY2hhbmdlXCIpIHtcbiAgICAgIGlmICh0aGlzLmlzVmFsaWQpIHRoaXMubG9jYXRpb25XYXRjaGVyLnJ1bigpO1xuICAgIH1cbiAgICB0YXJnZXQuYWRkRXZlbnRMaXN0ZW5lcj8uKFxuICAgICAgdHlwZS5zdGFydHNXaXRoKFwid3h0OlwiKSA/IGdldFVuaXF1ZUV2ZW50TmFtZSh0eXBlKSA6IHR5cGUsXG4gICAgICBoYW5kbGVyLFxuICAgICAge1xuICAgICAgICAuLi5vcHRpb25zLFxuICAgICAgICBzaWduYWw6IHRoaXMuc2lnbmFsXG4gICAgICB9XG4gICAgKTtcbiAgfVxuICAvKipcbiAgICogQGludGVybmFsXG4gICAqIEFib3J0IHRoZSBhYm9ydCBjb250cm9sbGVyIGFuZCBleGVjdXRlIGFsbCBgb25JbnZhbGlkYXRlZGAgbGlzdGVuZXJzLlxuICAgKi9cbiAgbm90aWZ5SW52YWxpZGF0ZWQoKSB7XG4gICAgdGhpcy5hYm9ydChcIkNvbnRlbnQgc2NyaXB0IGNvbnRleHQgaW52YWxpZGF0ZWRcIik7XG4gICAgbG9nZ2VyLmRlYnVnKFxuICAgICAgYENvbnRlbnQgc2NyaXB0IFwiJHt0aGlzLmNvbnRlbnRTY3JpcHROYW1lfVwiIGNvbnRleHQgaW52YWxpZGF0ZWRgXG4gICAgKTtcbiAgfVxuICBzdG9wT2xkU2NyaXB0cygpIHtcbiAgICB3aW5kb3cucG9zdE1lc3NhZ2UoXG4gICAgICB7XG4gICAgICAgIHR5cGU6IENvbnRlbnRTY3JpcHRDb250ZXh0LlNDUklQVF9TVEFSVEVEX01FU1NBR0VfVFlQRSxcbiAgICAgICAgY29udGVudFNjcmlwdE5hbWU6IHRoaXMuY29udGVudFNjcmlwdE5hbWUsXG4gICAgICAgIG1lc3NhZ2VJZDogTWF0aC5yYW5kb20oKS50b1N0cmluZygzNikuc2xpY2UoMilcbiAgICAgIH0sXG4gICAgICBcIipcIlxuICAgICk7XG4gIH1cbiAgdmVyaWZ5U2NyaXB0U3RhcnRlZEV2ZW50KGV2ZW50KSB7XG4gICAgY29uc3QgaXNTY3JpcHRTdGFydGVkRXZlbnQgPSBldmVudC5kYXRhPy50eXBlID09PSBDb250ZW50U2NyaXB0Q29udGV4dC5TQ1JJUFRfU1RBUlRFRF9NRVNTQUdFX1RZUEU7XG4gICAgY29uc3QgaXNTYW1lQ29udGVudFNjcmlwdCA9IGV2ZW50LmRhdGE/LmNvbnRlbnRTY3JpcHROYW1lID09PSB0aGlzLmNvbnRlbnRTY3JpcHROYW1lO1xuICAgIGNvbnN0IGlzTm90RHVwbGljYXRlID0gIXRoaXMucmVjZWl2ZWRNZXNzYWdlSWRzLmhhcyhldmVudC5kYXRhPy5tZXNzYWdlSWQpO1xuICAgIHJldHVybiBpc1NjcmlwdFN0YXJ0ZWRFdmVudCAmJiBpc1NhbWVDb250ZW50U2NyaXB0ICYmIGlzTm90RHVwbGljYXRlO1xuICB9XG4gIGxpc3RlbkZvck5ld2VyU2NyaXB0cyhvcHRpb25zKSB7XG4gICAgbGV0IGlzRmlyc3QgPSB0cnVlO1xuICAgIGNvbnN0IGNiID0gKGV2ZW50KSA9PiB7XG4gICAgICBpZiAodGhpcy52ZXJpZnlTY3JpcHRTdGFydGVkRXZlbnQoZXZlbnQpKSB7XG4gICAgICAgIHRoaXMucmVjZWl2ZWRNZXNzYWdlSWRzLmFkZChldmVudC5kYXRhLm1lc3NhZ2VJZCk7XG4gICAgICAgIGNvbnN0IHdhc0ZpcnN0ID0gaXNGaXJzdDtcbiAgICAgICAgaXNGaXJzdCA9IGZhbHNlO1xuICAgICAgICBpZiAod2FzRmlyc3QgJiYgb3B0aW9ucz8uaWdub3JlRmlyc3RFdmVudCkgcmV0dXJuO1xuICAgICAgICB0aGlzLm5vdGlmeUludmFsaWRhdGVkKCk7XG4gICAgICB9XG4gICAgfTtcbiAgICBhZGRFdmVudExpc3RlbmVyKFwibWVzc2FnZVwiLCBjYik7XG4gICAgdGhpcy5vbkludmFsaWRhdGVkKCgpID0+IHJlbW92ZUV2ZW50TGlzdGVuZXIoXCJtZXNzYWdlXCIsIGNiKSk7XG4gIH1cbn1cbiIsIi8qIERPTSB1dGlsaXRpZXMgZm9yIGZpbmRpbmcgdGhlIENoYXRHUFQgY29tcG9zZXIgZWxlbWVudHMgYW5kIHNlbmQgYnV0dG9uLiAqL1xuXG4vKipcbiAqIEZpbmQgdGhlIGN1cnJlbnQgY29tcG9zZXIgaW5wdXQgZWxlbWVudCBhbmQgc2VuZCBidXR0b24gaW4gdGhlIENoYXRHUFQgVUkuXG4gKiBUaGUgaW5wdXQgbWF5IGJlIGVpdGhlciBhIHRleHRhcmVhIG9yIGEgY29udGVudGVkaXRhYmxlIGRpdi4gIEJvdGggY2FycnlcbiAqIHRoZSBkYXRhLXRlc3RpZCBhdHRyaWJ1dGUgXCJwcm9tcHQtdGV4dGFyZWFcIi4gIFRoZSBzZW5kIGJ1dHRvbiBoYXMgdGhlXG4gKiBkYXRhLXRlc3RpZCBhdHRyaWJ1dGUgXCJzZW5kLWJ1dHRvblwiLlxuICovXG5leHBvcnQgZnVuY3Rpb24gZmluZENvbXBvc2VyRWxlbWVudHMoKToge1xuICBpbnB1dDogSFRNTFRleHRBcmVhRWxlbWVudCB8IEhUTUxFbGVtZW50IHwgdW5kZWZpbmVkO1xuICBzZW5kQnV0dG9uOiBIVE1MQnV0dG9uRWxlbWVudCB8IHVuZGVmaW5lZDtcbn0ge1xuICAvLyBGaXJzdCB0cnkgdG8gZmluZCBhIHRleHRhcmVhXG4gIGNvbnN0IHRleHRhcmVhID0gZG9jdW1lbnQucXVlcnlTZWxlY3RvcjxIVE1MVGV4dEFyZWFFbGVtZW50PigndGV4dGFyZWFbZGF0YS10ZXN0aWQ9XCJwcm9tcHQtdGV4dGFyZWFcIl0nKTtcbiAgaWYgKHRleHRhcmVhKSB7XG4gICAgY29uc3QgYnRuID0gZG9jdW1lbnQucXVlcnlTZWxlY3RvcjxIVE1MQnV0dG9uRWxlbWVudD4oJ2J1dHRvbltkYXRhLXRlc3RpZD1cInNlbmQtYnV0dG9uXCJdJyk7XG4gICAgcmV0dXJuIHsgaW5wdXQ6IHRleHRhcmVhLCBzZW5kQnV0dG9uOiBidG4gfHwgdW5kZWZpbmVkIH07XG4gIH1cbiAgLy8gRmFsbGJhY2sgdG8gY29udGVudGVkaXRhYmxlIGRpdlxuICBjb25zdCBkaXYgPSBkb2N1bWVudC5xdWVyeVNlbGVjdG9yPEhUTUxFbGVtZW50PignZGl2W2NvbnRlbnRlZGl0YWJsZT1cInRydWVcIl1bZGF0YS10ZXN0aWQ9XCJwcm9tcHQtdGV4dGFyZWFcIl1bZGF0YS1sZXhpY2FsLWVkaXRvcl0nKTtcbiAgaWYgKGRpdikge1xuICAgIGNvbnN0IGJ0biA9IGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3I8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdidXR0b25bZGF0YS10ZXN0aWQ9XCJzZW5kLWJ1dHRvblwiXScpO1xuICAgIHJldHVybiB7IGlucHV0OiBkaXYsIHNlbmRCdXR0b246IGJ0biB8fCB1bmRlZmluZWQgfTtcbiAgfVxuICByZXR1cm4geyBpbnB1dDogdW5kZWZpbmVkLCBzZW5kQnV0dG9uOiB1bmRlZmluZWQgfTtcbn1cblxuLyoqXG4gKiBFeHRyYWN0IHBsYWluIHRleHQgZnJvbSB0aGUgY29tcG9zZXIgaW5wdXQuICBGb3IgYSB0ZXh0YXJlYSB0aGlzIGlzIHRoZVxuICogYHZhbHVlYCBwcm9wZXJ0eS4gIEZvciBhIGNvbnRlbnRlZGl0YWJsZSBlbGVtZW50IHdlIHJldHVybiBpdHNcbiAqIGB0ZXh0Q29udGVudGAgdHJpbW1lZC5cbiAqXG4gKiBAcGFyYW0gaW5wdXQgVGhlIGNvbXBvc2VyIGVsZW1lbnQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBnZXRDb21wb3NlclRleHQoaW5wdXQ6IEhUTUxUZXh0QXJlYUVsZW1lbnQgfCBIVE1MRWxlbWVudCk6IHN0cmluZyB7XG4gIGlmIChpbnB1dCBpbnN0YW5jZW9mIEhUTUxUZXh0QXJlYUVsZW1lbnQpIHtcbiAgICByZXR1cm4gaW5wdXQudmFsdWU7XG4gIH1cbiAgcmV0dXJuIGlucHV0LnRleHRDb250ZW50IHx8ICcnO1xufSIsIi8qXG4gKiBGdW5jdGlvbnMgdG8gdXBkYXRlIHRoZSB2YWx1ZSBvZiBjb250cm9sbGVkIGZvcm0gZWxlbWVudHMgdXNpbmcgdGhlaXJcbiAqIG5hdGl2ZSBwcm9wZXJ0eSBzZXR0ZXJzLiAgUmVhY3QgYW5kIG90aGVyIGZyYW1ld29ya3Mgb3ZlcnJpZGVcbiAqIHByb3BlcnRpZXMgbGlrZSBgdmFsdWVgIG9uIGZvcm0gZWxlbWVudHMuICBUbyBjaGFuZ2UgdGhlIHZhbHVlXG4gKiBwcm9ncmFtbWF0aWNhbGx5IHdoaWxlIHByZXNlcnZpbmcgaW50ZXJuYWwgc3RhdGUgd2UgbmVlZCB0byBjYWxsXG4gKiB0aGUgbmF0aXZlIHNldHRlciBmcm9tIHRoZSBlbGVtZW50J3MgcHJvdG90eXBlLlxuICovXG5cbi8qKlxuICogU2V0IHRoZSB2YWx1ZSBvZiBhIHRleHRhcmVhIGVsZW1lbnQgdXNpbmcgaXRzIG5hdGl2ZSBzZXR0ZXIuXG4gKlxuICogQHBhcmFtIGVsIFRoZSB0ZXh0YXJlYSBlbGVtZW50IHRvIHVwZGF0ZS5cbiAqIEBwYXJhbSB2YWx1ZSBUaGUgbmV3IHZhbHVlIHRvIGFzc2lnbi5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldE5hdGl2ZVZhbHVlKGVsOiBIVE1MVGV4dEFyZWFFbGVtZW50LCB2YWx1ZTogc3RyaW5nKTogdm9pZCB7XG4gIGNvbnN0IHByb3RvdHlwZSA9IE9iamVjdC5nZXRQcm90b3R5cGVPZihlbCk7XG4gIGNvbnN0IGRlc2NyaXB0b3IgPSBPYmplY3QuZ2V0T3duUHJvcGVydHlEZXNjcmlwdG9yKHByb3RvdHlwZSwgJ3ZhbHVlJyk7XG4gIGlmIChkZXNjcmlwdG9yICYmIGRlc2NyaXB0b3Iuc2V0KSB7XG4gICAgZGVzY3JpcHRvci5zZXQuY2FsbChlbCwgdmFsdWUpO1xuICB9IGVsc2Uge1xuICAgIC8vIEZhbGxiYWNrIGluIHVubGlrZWx5IGNhc2U6IGFzc2lnbiBkaXJlY3RseS5cbiAgICAoZWwgYXMgYW55KS52YWx1ZSA9IHZhbHVlO1xuICB9XG59XG5cbi8qKlxuICogU2V0IHRoZSB0ZXh0IGNvbnRlbnQgb2YgYSBjb250ZW50ZWRpdGFibGUgZWxlbWVudC4gIEZvciBjb250ZW50ZWRpdGFibGVcbiAqIGVsZW1lbnRzIFJlYWN0IGRvZXMgbm90IG92ZXJyaWRlIHRleHRDb250ZW50IHNvIGEgc2ltcGxlIGFzc2lnbm1lbnRcbiAqIHN1ZmZpY2VzLCBidXQgd2Uga2VlcCB0aGlzIGhlbHBlciBmb3Igc3ltbWV0cnkuXG4gKlxuICogQHBhcmFtIGVsIFRoZSBlbGVtZW50IHdob3NlIHRleHRDb250ZW50IHNob3VsZCBiZSByZXBsYWNlZC5cbiAqIEBwYXJhbSB2YWx1ZSBUaGUgbmV3IHRleHQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRDb250ZW50RWRpdGFibGVUZXh0KGVsOiBIVE1MRWxlbWVudCwgdmFsdWU6IHN0cmluZyk6IHZvaWQge1xuICBlbC50ZXh0Q29udGVudCA9IHZhbHVlO1xufSIsImltcG9ydCB7IGZpbmRDb21wb3NlckVsZW1lbnRzLCBnZXRDb21wb3NlclRleHQgfSBmcm9tICcuL2xpYi9kb20nO1xuaW1wb3J0IHsgc2V0TmF0aXZlVmFsdWUsIHNldENvbnRlbnRFZGl0YWJsZVRleHQgfSBmcm9tICcuL2xpYi9uYXRpdmVTZXR0ZXJzJztcblxubGV0IGN1cnJlbnRJbnB1dDogSFRNTFRleHRBcmVhRWxlbWVudCB8IEhUTUxFbGVtZW50IHwgdW5kZWZpbmVkO1xubGV0IGN1cnJlbnRCdXR0b246IEhUTUxCdXR0b25FbGVtZW50IHwgdW5kZWZpbmVkO1xubGV0IGlzQnVzeSA9IGZhbHNlO1xubGV0IG9ic2VydmVyOiBNdXRhdGlvbk9ic2VydmVyIHwgbnVsbCA9IG51bGw7XG5sZXQgaW5pdGlhbGl6ZWQgPSBmYWxzZTtcblxuLyoqIFB1YmxpYyBpbml0IGNhbGxlZCBmcm9tIHRoZSBXWFQgY29udGVudCBlbnRyeXBvaW50LiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGluaXQoKTogdm9pZCB7XG4gIGlmIChpbml0aWFsaXplZCkgcmV0dXJuO1xuICBpbml0aWFsaXplZCA9IHRydWU7XG5cbiAgaWYgKG9ic2VydmVyKSB7XG4gICAgdHJ5IHsgb2JzZXJ2ZXIuZGlzY29ubmVjdCgpOyB9IGNhdGNoIHsgLyogaWdub3JlICovIH1cbiAgfVxuXG4gIGJpbmRDb21wb3NlcigpO1xuXG4gIG9ic2VydmVyID0gbmV3IE11dGF0aW9uT2JzZXJ2ZXIoKCkgPT4ge1xuICAgIGJpbmRDb21wb3NlcigpO1xuICB9KTtcbiAgb2JzZXJ2ZXIub2JzZXJ2ZShkb2N1bWVudC5ib2R5LCB7IGNoaWxkTGlzdDogdHJ1ZSwgc3VidHJlZTogdHJ1ZSB9KTtcbn1cblxuLyoqIEF0dGFjaCBpbnRlcmNlcHRvcnMgdG8gdGhlIGN1cnJlbnQgY29tcG9zZXIgZWxlbWVudHMuICovXG5mdW5jdGlvbiBiaW5kQ29tcG9zZXIoKTogdm9pZCB7XG4gIGNvbnN0IHsgaW5wdXQsIHNlbmRCdXR0b24gfSA9IGZpbmRDb21wb3NlckVsZW1lbnRzKCk7XG4gIGlmICghaW5wdXQgfHwgIXNlbmRCdXR0b24pIHJldHVybjtcblxuICBpZiAoaW5wdXQgPT09IGN1cnJlbnRJbnB1dCAmJiBzZW5kQnV0dG9uID09PSBjdXJyZW50QnV0dG9uKSByZXR1cm47XG5cbiAgaWYgKGN1cnJlbnRJbnB1dCkgY3VycmVudElucHV0LnJlbW92ZUV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbktleWRvd24sIHRydWUpO1xuICBpZiAoY3VycmVudEJ1dHRvbikgY3VycmVudEJ1dHRvbi5yZW1vdmVFdmVudExpc3RlbmVyKCdjbGljaycsIG9uQ2xpY2ssIHRydWUpO1xuXG4gIGN1cnJlbnRJbnB1dCA9IGlucHV0O1xuICBjdXJyZW50QnV0dG9uID0gc2VuZEJ1dHRvbjtcblxuICBpbnB1dC5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25LZXlkb3duLCB0cnVlKTtcbiAgc2VuZEJ1dHRvbi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIG9uQ2xpY2ssIHRydWUpO1xufVxuXG5mdW5jdGlvbiBvbktleWRvd24oZXY6IEtleWJvYXJkRXZlbnQpOiB2b2lkIHtcbiAgaWYgKGV2LmtleSA9PT0gJ0VudGVyJyAmJiAhZXYuc2hpZnRLZXkgJiYgIShldiBhcyBhbnkpLmlzQ29tcG9zaW5nKSB7XG4gICAgZXYucHJldmVudERlZmF1bHQoKTtcbiAgICBldi5zdG9wSW1tZWRpYXRlUHJvcGFnYXRpb24oKTtcbiAgICBoYW5kbGVTZW5kKCkuY2F0Y2goKCkgPT4geyBpc0J1c3kgPSBmYWxzZTsgfSk7XG4gIH1cbn1cblxuZnVuY3Rpb24gb25DbGljayhldjogTW91c2VFdmVudCk6IHZvaWQge1xuICBldi5wcmV2ZW50RGVmYXVsdCgpO1xuICBldi5zdG9wSW1tZWRpYXRlUHJvcGFnYXRpb24oKTtcbiAgaGFuZGxlU2VuZCgpLmNhdGNoKCgpID0+IHsgaXNCdXN5ID0gZmFsc2U7IH0pO1xufVxuXG4vKiogQ29sbGVjdHMgdGhlIHByb21wdCwgYXNrcyBiYWNrZ3JvdW5kIHRvIGVucmljaCBpdCwgd3JpdGVzIGJhY2ssIGFuZCB0cmlnZ2VycyBzZW5kLiAqL1xuYXN5bmMgZnVuY3Rpb24gaGFuZGxlU2VuZCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGlzQnVzeSkgcmV0dXJuO1xuXG4gIGNvbnN0IHsgaW5wdXQsIHNlbmRCdXR0b24gfSA9IGZpbmRDb21wb3NlckVsZW1lbnRzKCk7XG4gIGlmICghaW5wdXQgfHwgIXNlbmRCdXR0b24pIHJldHVybjtcblxuICBjb25zdCB0ZXh0ID0gZ2V0Q29tcG9zZXJUZXh0KGlucHV0KS50cmltKCk7XG4gIGlmICghdGV4dCkgcmV0dXJuO1xuXG4gIGlzQnVzeSA9IHRydWU7XG5cbiAgLy8gRGVyaXZlIHRocmVhZCBpZCBmcm9tIFVSTDogQ2hhdEdQVCB1c2VzIGAvYy88aWQ+YCBpbiB0aGUgcGF0aC5cbiAgY29uc3QgbWF0Y2ggPSBsb2NhdGlvbi5wYXRobmFtZS5tYXRjaCgvXFwvY1xcLyhbXi9dKykvKTtcbiAgY29uc3QgdGhyZWFkSWQgPSBtYXRjaCA/IG1hdGNoWzFdIDogJyc7XG5cbiAgY29uc3QgcGF5bG9hZCA9IHtcbiAgICBwcm9tcHQ6IHRleHQsXG4gICAgdGhyZWFkX2lkOiB0aHJlYWRJZCxcbiAgICB1cmw6IGxvY2F0aW9uLmhyZWYsXG4gICAgdGVuYW50OiB1bmRlZmluZWQgYXMgc3RyaW5nIHwgdW5kZWZpbmVkLFxuICB9O1xuXG4gIGxldCByZXNwb25zZTogYW55O1xuICB0cnkge1xuICAgIHJlc3BvbnNlID0gYXdhaXQgbmV3IFByb21pc2UoKHJlc29sdmUpID0+IHtcbiAgICAgIGNocm9tZS5ydW50aW1lLnNlbmRNZXNzYWdlKHsgdHlwZTogJ0VOUklDSCcsIHBheWxvYWQgfSwgKHJlcykgPT4gcmVzb2x2ZShyZXMpKTtcbiAgICB9KTtcbiAgfSBjYXRjaCB7XG4gICAgcmVzcG9uc2UgPSBudWxsO1xuICB9XG5cbiAgY29uc3QgZW5yaWNoZWQgPVxuICAgIHJlc3BvbnNlICYmIHR5cGVvZiByZXNwb25zZS5wcm9tcHRfZW5yaWNoZWQgPT09ICdzdHJpbmcnXG4gICAgICA/IHJlc3BvbnNlLnByb21wdF9lbnJpY2hlZFxuICAgICAgOiBgJHt0ZXh0fVxcblxcbkNvbnRleHQ6IG5vbmVgO1xuXG4gIGlmIChpbnB1dCBpbnN0YW5jZW9mIEhUTUxUZXh0QXJlYUVsZW1lbnQpIHtcbiAgICBzZXROYXRpdmVWYWx1ZShpbnB1dCwgZW5yaWNoZWQpO1xuICB9IGVsc2Uge1xuICAgIHNldENvbnRlbnRFZGl0YWJsZVRleHQoaW5wdXQsIGVucmljaGVkKTtcbiAgfVxuXG4gIGNvbnN0IGlucHV0RXZlbnQgPSBuZXcgSW5wdXRFdmVudCgnaW5wdXQnLCB7IGJ1YmJsZXM6IHRydWUgfSk7XG4gIGlucHV0LmRpc3BhdGNoRXZlbnQoaW5wdXRFdmVudCk7XG5cbiAgc2V0VGltZW91dCgoKSA9PiB7XG4gICAgdHJ5IHsgc2VuZEJ1dHRvbi5jbGljaygpOyB9IGZpbmFsbHkgeyBpc0J1c3kgPSBmYWxzZTsgfVxuICB9LCAwKTtcbn1cbiJdLCJuYW1lcyI6WyJkZWZpbml0aW9uIiwiY29udGVudCIsIl9hIiwiYnJvd3NlciIsIl9icm93c2VyIiwicHJpbnQiLCJsb2dnZXIiLCJfYiJdLCJtYXBwaW5ncyI6Ijs7Ozs7O0FBQU8sV0FBUyxvQkFBb0JBLGFBQVk7QUFDOUMsV0FBT0E7QUFBQSxFQUNUO0FDQUEsUUFBQSxhQUFBLG9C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
content;