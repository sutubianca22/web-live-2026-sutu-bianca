const JOB_OPTIONS = Object.freeze({ attempts: 3, removeOnComplete: 100, removeOnFail: 100 });
const TERMINAL = new Set(["completed", "failed"]);
const MAX_REPORT_ID = 80;

const httpError = (status, code, message) => Object.assign(new Error(message), { status, code });

export function createJobLifecycle({ queue, worker, store, eventSink, nextJobId }) {
  const queuedRecord = (jobId, data) => ({
    jobId,
    ownerId: data.ownerId,
    reportId: data.reportId,
    correlationId: data.correlationId,
    status: "queued",
    progress: 0
  });

  function openRecord(job) {
    if (!job?.id || !job.data?.ownerId) return null;

    const record = store.get(job.id) ?? queuedRecord(job.id, job.data);
    return TERMINAL.has(record.status) ? null : record;
  }

  function publish(record, type, details) {
    store.set(record.jobId, record);
    eventSink.emit(record.ownerId, {
      type,
      jobId: record.jobId,
      correlationId: record.correlationId,
      ...details
    });
  }

  function onActive(job) {
    const record = openRecord(job);
    if (!record || record.status !== "queued") return;

    publish({ ...record, status: "active" }, "export.progress", { progress: record.progress });
  }

  function onProgress(job, progress) {
    const record = openRecord(job);
    if (!record || !Number.isFinite(progress) || progress <= record.progress || progress > 100) return;

    publish({ ...record, status: "active", progress }, "export.progress", { progress });
  }

  function onCompleted(job, value) {
    const record = openRecord(job);
    if (!record) return;

    const result = { downloadId: String(value?.downloadId), format: String(value?.format) };
    publish({ ...record, status: "completed", progress: 100, result }, "export.completed", { result });
  }

  function onFailed(job) {
    const record = openRecord(job);
    if (!record || job.attemptsMade < (job.opts?.attempts ?? 0)) return;

    const error = { code: "export_failed", message: "Exportul a eșuat" };
    publish({ ...record, status: "failed", error }, "export.failed", { error });
  }

  const listeners = {
    active: onActive,
    progress: onProgress,
    completed: onCompleted,
    failed: onFailed,
    error: () => {}
  };

  for (const [name, listener] of Object.entries(listeners)) worker.on(name, listener);

  async function enqueue({ principal, reportId } = {}) {
    if (!principal?.id) throw httpError(401, "authentication_required", "Autentificarea este obligatorie");

    const id = typeof reportId === "string" ? reportId.trim() : "";
    if (!id || id.length > MAX_REPORT_ID) throw httpError(400, "validation_failed", "Este obligatoriu un reportId valid");

    const jobId = nextJobId();
    const data = { reportId: id, ownerId: principal.id, correlationId: jobId };

    try {
      await queue.add("export", data, { jobId, ...JOB_OPTIONS, backoff: { type: "exponential", delay: 1000 } });
    } catch {
      throw httpError(503, "queue_unavailable", "Coada este temporar indisponibilă");
    }

    if (!store.get(jobId)) store.set(jobId, queuedRecord(jobId, data));

    return { jobId, status: "queued" };
  }

  function findForOwner(jobId, ownerId) {
    const record = store.get(jobId);
    return record && record.ownerId === ownerId ? record : null;
  }

  function close() {
    for (const [name, listener] of Object.entries(listeners)) worker.off(name, listener);
  }

  return Object.freeze({ enqueue, findForOwner, close });
}
