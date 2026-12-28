import { Router } from "express";
import { InvalidQueryError, JsonRequiredError, RegistrationBodyError } from "./errors.js";

const ticketTypes = ["standard", "student", "speaker"];
const queryNames = ["ticketType", "limit", "offset"];

function parseInteger(value, fallback, min, max) {
  if (value === undefined) return fallback;
  if (typeof value !== "string" || !/^(0|[1-9]\d*)$/.test(value)) throw new InvalidQueryError();
  const number = Number(value);
  if (number < min || number > max) throw new InvalidQueryError();
  return number;
}

function parseQuery(query) {
  if (Object.keys(query).some((name) => !queryNames.includes(name))) throw new InvalidQueryError();

  const result = {
    limit: parseInteger(query.limit, 20, 1, 50),
    offset: parseInteger(query.offset, 0, 0, Number.MAX_SAFE_INTEGER),
  };

  if (query.ticketType !== undefined) {
    if (!ticketTypes.includes(query.ticketType)) throw new InvalidQueryError();
    result.ticketType = query.ticketType;
  }

  return result;
}

function parseBody(request) {
  if (!request.is("application/json")) throw new JsonRequiredError();

  const body = request.body;
  const isObject = body !== null && typeof body === "object" && !Array.isArray(body);
  if (!isObject || Object.keys(body).length !== 1 || !ticketTypes.includes(body.ticketType)) {
    throw new RegistrationBodyError();
  }

  return body.ticketType;
}

const toPublic = ({ sessionId, attendeeId, ticketType, registeredAt }) => ({
  sessionId,
  attendeeId,
  ticketType,
  registeredAt,
});

export function createRegistrationRouter({ service }) {
  const router = Router({ mergeParams: true });

  router.get("/", async (request, response) => {
    const { limit, offset, ticketType } = parseQuery(request.query);
    const { sessionId } = request.params;
    const filter = ticketType ? { ticketType } : {};
    const result = await service.list({ sessionId, ...filter, limit, offset });
    response.json({ data: result.data.map(toPublic), page: { limit, offset, count: result.count } });
  });

  router.put("/:attendeeId", async (request, response) => {
    const ticketType = parseBody(request);
    const { sessionId, attendeeId } = request.params;
    const { outcome, registration } = await service.put({ sessionId, attendeeId, ticketType });

    if (outcome === "created") {
      response.status(201).location(`${request.baseUrl}/${encodeURIComponent(attendeeId)}`);
    }
    response.json({ data: toPublic(registration) });
  });

  router.delete("/:attendeeId", async (request, response) => {
    const { sessionId, attendeeId } = request.params;
    await service.remove({ sessionId, attendeeId });
    response.status(204).end();
  });

  return router;
}