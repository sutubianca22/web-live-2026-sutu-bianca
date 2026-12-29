const OPEN = 1;
const INVALID_PROTOCOL = 4400;
const REPLACED = 4401;
const MAX_CONNECTION_ID = 80;

const keyFor = (principal, connectionId) => JSON.stringify([principal.id, connectionId]);

const parseRegistration = (data) => {
  try {
    const message = JSON.parse(data.toString());
    const connectionId = typeof message?.connectionId === "string" ? message.connectionId.trim() : "";

    if (message?.type !== "register" || !connectionId || connectionId.length > MAX_CONNECTION_ID) return null;

    return connectionId;
  } catch {
    return null;
  }
};

export function createReplyCoordinator({ runCalculation, nextRequestId }) {
  const connections = new Map();
  const pending = new Map();

  function detach(key, socket) {
    if (connections.get(key) === socket) connections.delete(key);

    for (const [requestId, target] of pending) {
      if (target === socket) pending.delete(requestId);
    }
  }

  function attachSocket(socket, principal) {
    let key = null;

    socket.on("message", (data) => {
      const connectionId = key === null ? parseRegistration(data) : null;

      if (connectionId === null) {
        socket.close(INVALID_PROTOCOL, "mesaj invalid");
        return;
      }

      key = keyFor(principal, connectionId);
      const previous = connections.get(key);
      connections.set(key, socket);
      previous?.close(REPLACED, "conexiune inlocuita");
      socket.send(JSON.stringify({ type: "registered", connectionId }));
    });

    socket.on("close", () => detach(key, socket));
    socket.on("error", () => detach(key, socket));
  }

  function settle(requestId, message) {
    const socket = pending.get(requestId);
    if (!socket) return;

    pending.delete(requestId);
    if (socket.readyState === OPEN) socket.send(JSON.stringify({ ...message, requestId }));
  }

  function accept({ principal, connectionId, operation, values }) {
    const socket = connections.get(keyFor(principal, connectionId));

    if (!socket || socket.readyState !== OPEN) {
      throw Object.assign(new Error("Este necesară o conexiune de răspuns înregistrată"), {
        status: 409,
        code: "reply_connection_required"
      });
    }

    const requestId = nextRequestId();
    const work = runCalculation({ operation, values });
    pending.set(requestId, socket);

    Promise.resolve(work).then(
      (result) => settle(requestId, { type: "calculation.completed", result }),
      () => settle(requestId, {
        type: "calculation.failed",
        error: { code: "calculation_failed", message: "Calculul a eșuat" }
      })
    );

    return { requestId, status: "accepted" };
  }

  return Object.freeze({
    attachSocket,
    accept,
    diagnostics: () => Object.freeze({
      connectionCount: [...connections.values()].filter((socket) => socket.readyState === OPEN).length,
      pendingCount: pending.size
    })
  });
}
