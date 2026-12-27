import { Op, col, fn, where } from "sequelize";

export class QueryValidationError extends Error {
  constructor(parameter) {
    super(`Parametru de interogare invalid: ${parameter}`);
    this.name = "QueryValidationError";
    this.code = "invalid_query";
  }
}

const parameters = ["owner", "archived", "search", "sort", "fields"];
const projectable = ["title", "owner", "archived", "updatedAt"];
const sorts = new Map([
  ["updated_desc", ["updatedAt", "DESC"]],
  ["updated_asc", ["updatedAt", "ASC"]],
  ["title_asc", ["title", "ASC"]],
]);

function readText(query, name) {
  const value = query[name];
  if (typeof value !== "string" || !value.trim()) throw new QueryValidationError(name);
  return value.trim();
}

export function buildNoteQuery(query) {
  for (const name of Object.keys(query)) {
    if (!parameters.includes(name)) throw new QueryValidationError(name);
  }

  const filters = [];

  if (Object.hasOwn(query, "owner")) {
    filters.push({ owner: readText(query, "owner") });
  }

  if (Object.hasOwn(query, "archived")) {
    if (query.archived !== "true" && query.archived !== "false") {
      throw new QueryValidationError("archived");
    }
    filters.push({ archived: query.archived === "true" });
  }

  if (Object.hasOwn(query, "search")) {
    const term = readText(query, "search");
    filters.push(where(fn("instr", fn("lower", col("title")), fn("lower", term)), { [Op.gt]: 0 }));
  }

  let sort = sorts.get("updated_desc");
  if (Object.hasOwn(query, "sort")) {
    sort = sorts.get(query.sort);
    if (!sort) throw new QueryValidationError("sort");
  }

  const options = { order: [[...sort], ["id", "ASC"]] };

  if (filters.length > 0) options.where = { [Op.and]: filters };

  if (Object.hasOwn(query, "fields")) {
    const fields = readText(query, "fields").split(",").map((field) => field.trim());
    const unknown = fields.some((field) => !projectable.includes(field));
    if (unknown || new Set(fields).size !== fields.length) {
      throw new QueryValidationError("fields");
    }
    options.attributes = ["id", ...fields];
  }

  return options;
}