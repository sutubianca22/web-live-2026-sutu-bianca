const requiredFields = ['id', 'occurredAt', 'active', 'durationMs'];

const isoPattern = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})$/;

function isValidEvent(event) {
  return (
    event !== null &&
    typeof event === 'object' &&
    requiredFields.every((field) => Object.hasOwn(event, field)) &&
    typeof event.id === 'string' &&
    typeof event.occurredAt === 'string' &&
    isoPattern.test(event.occurredAt) &&
    !Number.isNaN(Date.parse(event.occurredAt)) &&
    typeof event.active === 'boolean' &&
    Number.isFinite(event.durationMs)
  );
}

export function normalizeEvents(events) {
  if (!Array.isArray(events)) {
    throw new TypeError('events trebuie să fie un tablou');
  }

  return events
    .map((event, index) => {
      if (!isValidEvent(event)) {
        throw new TypeError(`eveniment invalid la indexul ${index}`);
      }
      const { id, occurredAt, active, durationMs } = event;
      return { id, occurredAt, active, durationMs };
    })
    .sort(
      (a, b) =>
        Date.parse(a.occurredAt) - Date.parse(b.occurredAt) ||
        a.id.localeCompare(b.id),
    );
}

export function summarizeEvents(events) {
  return {
    activeCount: events.filter((event) => event.active).length,
    totalDurationMs: events.reduce((sum, event) => sum + event.durationMs, 0),
  };
}