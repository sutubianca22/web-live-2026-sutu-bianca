import { Router } from "express";

const allowedFields = ["title", "completed"];

function requireJson(request, response, next) {
  if (!request.is("application/json")) {
    return response.status(415).json({
      error: { code: "json_required", message: "Content-Type trebuie să fie application/json" },
    });
  }
  return next();
}

function sendInvalid(response, message) {
  return response.status(400).json({ error: { code: "validation_failed", message } });
}

function sendNotFound(response) {
  return response.status(404).json({
    error: { code: "task_not_found", message: "Sarcina nu a fost găsită" },
  });
}

function validateBody(body, fields) {
  if (body === null || typeof body !== "object" || Array.isArray(body)) {
    return "Corpul cererii trebuie să fie un obiect JSON";
  }
  if (Object.keys(body).some((key) => !fields.includes(key))) {
    return "Corpul cererii conține câmpuri necunoscute";
  }
  if (Object.hasOwn(body, "title") && (typeof body.title !== "string" || !body.title.trim())) {
    return "Titlul trebuie să fie un text nevid";
  }
  if (Object.hasOwn(body, "completed") && typeof body.completed !== "boolean") {
    return "Câmpul completed trebuie să fie boolean";
  }
  return null;
}

export function createTaskRouter({ repository }) {
  const router = Router();

  router.get("/", async (_request, response) => {
    response.json({ data: await repository.list() });
  });

  router.get("/:taskId", async (request, response) => {
    const task = await repository.findById(request.params.taskId);
    if (!task) return sendNotFound(response);
    return response.json({ data: task });
  });

  router.post("/", requireJson, async (request, response) => {
    const problem = validateBody(request.body, ["title"]);
    if (problem) return sendInvalid(response, problem);
    if (!Object.hasOwn(request.body, "title")) {
      return sendInvalid(response, "Titlul este obligatoriu");
    }

    const task = await repository.create({ title: request.body.title.trim(), completed: false });
    return response.status(201).location(`/api/tasks/${task.id}`).json({ data: task });
  });

  router.patch("/:taskId", requireJson, async (request, response) => {
    const problem = validateBody(request.body, allowedFields);
    if (problem) return sendInvalid(response, problem);
    if (Object.keys(request.body).length === 0) {
      return sendInvalid(response, "Trimite cel puțin un câmp de modificat");
    }

    const changes = { ...request.body };
    if (Object.hasOwn(changes, "title")) changes.title = changes.title.trim();

    const task = await repository.update(request.params.taskId, changes);
    if (!task) return sendNotFound(response);
    return response.json({ data: task });
  });

  router.delete("/:taskId", async (request, response) => {
    const removed = await repository.remove(request.params.taskId);
    if (!removed) return sendNotFound(response);
    return response.status(204).end();
  });

  return router;
}