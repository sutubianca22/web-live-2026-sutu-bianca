export function validateEnrollment(input) {
  const values = {
    ...input,
    name: String(input.name ?? "").trim(),
    email: String(input.email ?? "").trim(),
  };
  const errors = {};

  if (!values.name) {
    errors.name = "Enter your name";
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) {
    errors.email = "Enter a valid email address";
  }
  if (values.track !== "frontend" && values.track !== "backend") {
    errors.track = "Choose a learning track";
  }
  if (values.terms !== true) {
    errors.terms = "Accept the lab rules";
  }

  return { values, errors };
}

export function handleSubmission(input, ui) {
  const { values, errors } = validateEnrollment(input);
  ui.setErrors(errors);

  if (Object.keys(errors).length > 0) {
    ui.focusSummary();
    return { ok: false, errors };
  }

  ui.submit(values);
  return { ok: true, values };
}