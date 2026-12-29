import { publicError } from "./public-errors.mjs";

const MAX_TIMEOUT_MS = 60000;

const browserTimers = {
  setTimeout: (callback, delay) => setTimeout(callback, delay),
  clearTimeout: (id) => clearTimeout(id)
};

export function createRequestDispatcher({
  transport,
  nextId,
  timers = browserTimers,
  defaultTimeoutMs = 5000,
  makeError = publicError
}) {
  const pending = new Map();
  let disposed = false;

  function settle(requestId, outcome) {
    const entry = pending.get(requestId);
    if (!entry) return;

    pending.delete(requestId);
    timers.clearTimeout(entry.timer);
    entry.signal?.removeEventListener("abort", entry.onAbort);

    if (outcome.code) entry.reject(makeError(outcome.code));
    else entry.resolve(outcome.result);
  }

  function rejectAll(code) {
    for (const requestId of [...pending.keys()]) settle(requestId, { code });
  }

  function handleMessage(message) {
    const entry = pending.get(message?.requestId);
    if (!entry) return;

    if (message.type === `${entry.type}.completed`) {
      settle(message.requestId, { result: message.result });
    } else if (message.type === `${entry.type}.failed`) {
      settle(message.requestId, { code: "remote_failure" });
    }
  }

  const offMessage = transport.onMessage(handleMessage);
  const offClose = transport.onClose(() => rejectAll("transport_closed"));

  function dispatch(type, payload, { timeoutMs = defaultTimeoutMs, signal } = {}) {
    const fail = (code) => Promise.reject(makeError(code));

    if (disposed) return fail("dispatcher_disposed");

    const validType = typeof type === "string" && type.trim() !== "";
    const validTimeout = Number.isFinite(timeoutMs) && timeoutMs > 0 && timeoutMs <= MAX_TIMEOUT_MS;
    if (!validType || !validTimeout) return fail("invalid_request");

    if (signal?.aborted) return fail("request_aborted");

    const requestId = nextId();
    if (pending.has(requestId)) return fail("duplicate_request_id");

    return new Promise((resolve, reject) => {
      const onAbort = () => settle(requestId, { code: "request_aborted" });
      const timer = timers.setTimeout(() => settle(requestId, { code: "request_timeout" }), timeoutMs);

      pending.set(requestId, { type, resolve, reject, signal, onAbort, timer });
      signal?.addEventListener("abort", onAbort, { once: true });

      const onSendFailure = () => settle(requestId, { code: "send_failed" });

      try {
        Promise.resolve(transport.send({ type, requestId, payload })).catch(onSendFailure);
      } catch {
        onSendFailure();
      }
    });
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    offMessage();
    offClose();
    rejectAll("dispatcher_disposed");
  }

  return Object.freeze({
    dispatch,
    dispose,
    get pendingCount() {
      return pending.size;
    }
  });
}
