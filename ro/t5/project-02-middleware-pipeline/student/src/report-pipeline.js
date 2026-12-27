const severities = ["low", "medium", "high"];

export function createReportPipeline({ clock, createRequestId, logger }) {
  function observe(request, response, next) {
    const requestId = request.get("x-request-id")?.trim() || createRequestId();
    const start = clock.now();
    let durationMs;

    const captureDuration = () => {
      durationMs ??= Math.max(0, clock.now() - start);
      return durationMs;
    };

    request.requestId = requestId;
    response.setHeader("X-Request-Id", requestId);


    const originalWriteHead = response.writeHead;
    response.writeHead = function writeHead(...args) {
      response.setHeader("X-Response-Time-Ms", String(captureDuration()));
      return originalWriteHead.apply(this, args);
    };

    const onFinish = () => log("completed");
    const onClose = () => log(response.writableFinished ? "completed" : "aborted");

    function log(outcome) {
      response.off("finish", onFinish);
      response.off("close", onClose);
      logger.info({
        requestId,
        method: request.method,
        path: request.path,
        status: response.statusCode,
        durationMs: captureDuration(),
        outcome,
      });
    }

    response.once("finish", onFinish);
    response.once("close", onClose);
    next();
  }

  function sendError(request, response, status, code, message) {
    return response.status(status).json({
      error: { code, message, requestId: request.requestId },
    });
  }

  function requireJson(request, response, next) {
    if (!request.is("application/json")) {
      return sendError(request, response, 415, "json_required",
        "Content-Type trebuie să fie application/json");
    }
    return next();
  }

  function validateReport(request, response, next) {
    const body = request.body;
    const isObject = body !== null && typeof body === "object" && !Array.isArray(body);
    const hasExactFields = isObject
      && Object.keys(body).length === 2
      && Object.hasOwn(body, "summary")
      && Object.hasOwn(body, "severity");

    if (
      !hasExactFields
      || typeof body.summary !== "string"
      || !body.summary.trim()
      || !severities.includes(body.severity)
    ) {
      return sendError(request, response, 400, "validation_failed",
        "Sunt necesare doar summary (text nevid) și severity (low, medium sau high)");
    }

    request.body = Object.freeze({ summary: body.summary.trim(), severity: body.severity });
    return next();
  }

  return [observe, requireJson, validateReport];
}