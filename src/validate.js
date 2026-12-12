'use strict';

const TYPES = ['single', 'multiple', 'range', 'text', 'textarea'];
const OBSERVATIONS_ID = 'observations';

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function parseForm(input) {
  if (!isPlainObject(input)) {
    throw new Error('The form must be a JSON object.');
  }
  if (input.title !== undefined && typeof input.title !== 'string') {
    throw new Error('"title" must be a string.');
  }
  if (input.description !== undefined && typeof input.description !== 'string') {
    throw new Error('"description" must be a string.');
  }
  if (!Array.isArray(input.questions) || input.questions.length === 0) {
    throw new Error('"questions" must be a list with at least one question.');
  }

  const ids = new Set();

  input.questions.forEach((q, index) => {
    const where = `Question #${index + 1}`;

    if (!isPlainObject(q)) throw new Error(`${where}: must be an object.`);
    if (typeof q.id !== 'string' || !q.id.trim()) {
      throw new Error(`${where}: "id" is required.`);
    }
    if (q.id === OBSERVATIONS_ID) {
      throw new Error(`${where}: the id "${OBSERVATIONS_ID}" is reserved.`);
    }
    if (ids.has(q.id)) throw new Error(`${where}: duplicate id "${q.id}".`);
    ids.add(q.id);

    if (!TYPES.includes(q.type)) {
      throw new Error(`${where} (${q.id}): invalid type. Use: ${TYPES.join(', ')}.`);
    }
    if (typeof q.label !== 'string' || !q.label.trim()) {
      throw new Error(`${where} (${q.id}): "label" is required.`);
    }
    if (q.description !== undefined && typeof q.description !== 'string') {
      throw new Error(`${where} (${q.id}): "description" must be a string.`);
    }
    if (q.required !== undefined && typeof q.required !== 'boolean') {
      throw new Error(`${where} (${q.id}): "required" must be true or false.`);
    }

    if (q.type === 'single' || q.type === 'multiple') {
      const validOptions =
        Array.isArray(q.options) &&
        q.options.length > 0 &&
        q.options.every((o) => typeof o === 'string');
      if (!validOptions) {
        throw new Error(`${where} (${q.id}): "options" must be a list of strings.`);
      }
    }

    if (q.type === 'range') {
      const step = q.step ?? 1;
      if (!Number.isFinite(q.min) || !Number.isFinite(q.max) || q.min >= q.max) {
        throw new Error(`${where} (${q.id}): "min" and "max" must be numbers, with min < max.`);
      }
      if (!Number.isFinite(step) || step <= 0) {
        throw new Error(`${where} (${q.id}): "step" must be greater than zero.`);
      }
      if (
        q.default !== undefined &&
        (!Number.isFinite(q.default) || q.default < q.min || q.default > q.max)
      ) {
        throw new Error(`${where} (${q.id}): "default" is out of range.`);
      }
    }
  });

  return input;
}

function validateAnswers(form, answers) {
  if (!isPlainObject(answers)) return ['Answers must be a JSON object.'];

  const errors = [];

  for (const q of form.questions) {
    const value = answers[q.id];

    if (q.type === 'range') {
      if (typeof value !== 'number' || value < q.min || value > q.max) {
        errors.push(`"${q.label}": value is out of range.`);
      }
      continue;
    }

    const empty =
      value === undefined ||
      value === null ||
      value === '' ||
      (Array.isArray(value) && value.length === 0);

    if (empty) {
      if (q.required) errors.push(`"${q.label}" is required.`);
      continue;
    }

    if (q.type === 'single') {
      if (typeof value !== 'string' || !q.options.includes(value)) {
        errors.push(`"${q.label}": invalid option.`);
      }
    } else if (q.type === 'multiple') {
      if (!Array.isArray(value) || !value.every((v) => q.options.includes(v))) {
        errors.push(`"${q.label}": invalid selection.`);
      }
    } else if (typeof value !== 'string') {
      errors.push(`"${q.label}": must be a string.`);
    }
  }

  const observations = answers[OBSERVATIONS_ID];
  if (observations !== undefined && observations !== null && typeof observations !== 'string') {
    errors.push('Observations must be a string.');
  }

  const notes = answers.notes;
  if (notes !== undefined && notes !== null) {
    if (!isPlainObject(notes)) {
      errors.push('Notes must be an object.');
    } else {
      for (const [id, note] of Object.entries(notes)) {
        if (!form.questions.some((q) => q.id === id)) {
          errors.push(`Note for unknown question "${id}".`);
        } else if (typeof note !== 'string') {
          errors.push(`Note for "${id}" must be a string.`);
        }
      }
    }
  }

  return errors;
}

module.exports = { parseForm, validateAnswers, OBSERVATIONS_ID };
