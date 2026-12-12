---
name: hefesto
description: Collect structured answers from the user through a temporary local web form. Use when you need the user to answer several questions at once (single or multiple choice, numeric range, short text, or long Markdown text), for example to define a project scope.
---

# Hefesto

## Purpose

Chat is a poor tool for collecting structured information. Questions get asked one at a time, answers come back in free text, options get forgotten, and the same points have to be asked again. Hefesto solves this by putting the whole set of questions in one browser form, with the input types that fit each question (radio, checkbox, range, text, Markdown). The person answers at their own pace, sees everything at once, and the answers come back in a consistent Markdown document that you can use directly.

Use it for things like defining a project scope, collecting requirements, or gathering decisions that need to be recorded.

## What it does

Hefesto reads a JSON form from stdin, starts a local web server, and waits. When the user clicks Finish, it prints the answers as Markdown to stdout and exits.

## Steps

1. Build the form as JSON (see the schema below). Question ids must be unique and must not be `observations`, which is reserved.
2. Save the JSON to a temporary file and run it in the background:
   `cat <form.json> | npx @oniryk/hefesto`
   Add `--port <n>` only if the default port 47821 is busy.
3. Send the URL from stderr (`Form available at ...`) to the user.
4. Wait for the process to finish. Do not poll. Read stdout when it completes.
5. Use the Markdown answers. Each question appears as a `##` heading, followed by its answer. If the user added a note to a question, it appears as a `> **Note:**` quote right after the answer. Treat it as extra context for that answer.

## Schema

- `title` (optional): form title.
- `description` (optional): form-level text shown under the title, as plain text. It is not included in the answers.
- `questions`: list of objects with `id`, `type`, `label`, and optionally `required` and `description`. The `description` is extra context shown under the label, as plain text. It is not included in the answers.
  - `single`: radio buttons. Needs `options` (list of strings).
  - `multiple`: checkboxes. Needs `options` (list of strings).
  - `range`: needs `min` and `max`. Optional `step` (default 1) and `default` (default `min`).
  - `text`: single-line text.
  - `textarea`: multi-line text, Markdown supported.

Example:

```json
{
  "title": "Project scope",
  "description": "Answer what you can. Everything can be changed later.",
  "questions": [
    { "id": "type", "type": "single", "label": "What type of system is it?", "description": "Pick the closest option.", "options": ["Web", "Mobile", "API"], "required": true },
    { "id": "priority", "type": "range", "label": "Deadline priority (1 to 10)", "min": 1, "max": 10, "default": 5 },
    { "id": "context", "type": "textarea", "label": "Describe the business context" }
  ]
}
```

## Rules

- Do not invent options the user did not ask for.
- Do not add an observations question. Hefesto already adds one at the end of every form.
- Put all related questions in one form instead of mixing forms and chat messages.
