const leafOperators = {
  equals: (actual, expected) => actual === expected,
  atLeast: (actual, expected) =>
    typeof actual === 'number' && actual >= expected,
  includes: (actual, expected) =>
    Array.isArray(actual) && actual.includes(expected),
};

export function compileRule(definition) {
  if (
    definition === null ||
    typeof definition !== 'object' ||
    Array.isArray(definition)
  ) {
    throw new TypeError('regula trebuie să fie un obiect');
  }

  const keys = Object.keys(definition).sort().join(',');

  if (keys === 'all' || keys === 'any') {
    const children = definition[keys];
    if (!Array.isArray(children) || children.length === 0) {
      throw new TypeError(`${keys} trebuie să fie un tablou nevid`);
    }

    const predicates = children.map((child) => compileRule(child));

    return keys === 'all'
      ? (record) => predicates.every((predicate) => predicate(record))
      : (record) => predicates.some((predicate) => predicate(record));
  }

  if (keys === 'not') {
    const predicate = compileRule(definition.not);
    return (record) => !predicate(record);
  }

  if (keys !== 'field,operator,value') {
    throw new TypeError('regulă invalidă sau ambiguă');
  }

  const { field, operator, value } = definition;

  if (typeof field !== 'string' || field === '') {
    throw new TypeError('field trebuie să fie un șir nevid');
  }
  if (!Object.hasOwn(leafOperators, operator)) {
    throw new TypeError(`operator neacceptat: ${operator}`);
  }
  if (operator === 'atLeast' && typeof value !== 'number') {
    throw new TypeError('atLeast cere o valoare numerică');
  }

  const compare = leafOperators[operator];
  return (record) => compare(record[field], value);
}

export function evaluateRecords(records, definition) {
  if (!Array.isArray(records)) {
    throw new TypeError('records trebuie să fie un tablou');
  }

  const predicate = compileRule(definition);
  const matchedIds = [];
  const rejectedIds = [];

  for (const record of records) {
    (predicate(record) ? matchedIds : rejectedIds).push(record.id);
  }

  return { matchedIds, rejectedIds };
}