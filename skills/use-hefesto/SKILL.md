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

## Data and privacy

- The form runs only on `localhost` by default. It can be exposed to other machines on the network with `--host 0.0.0.0` (trusted networks only). The page loads no external scripts, styles, or fonts.
- Only what the user types or selects in the form is sent, and only to the local process. The process prints it to stdout. Nothing is sent to a remote server.
- Hefesto runs as a standalone CLI installed by the user. Nothing is downloaded when it runs.

## Steps

1. Build the form as JSON (see the schema below). Question ids must be unique and must not be `observations`, which is reserved.
2. Pass the JSON through stdin and run the command in the background, for example with a heredoc (no need to save a file):
   `hefesto <<'EOF' &`
   `<form json>`
   `EOF`
   Requires the `hefesto` CLI to be installed by the user and available on your PATH.
   Add `--port <n>` only if the default port 47821 is busy.
   Add `--host 0.0.0.0` only when the user asks to open the form from another device on the same network. It binds to all interfaces, prints one URL per active IPv4 address, and must be used on a trusted network only.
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
- Every Hefesto form ends with an optional **Observations** field. It is free text, not required, and is part of the form itself, not a hidden question. It gives the user room to add anything the questions did not cover. Its text is printed under `## Observations` only when the user wrote something.
- Do not add a question with the id `observations`. It is reserved for that field.
- Put all related questions in one form instead of mixing forms and chat messages.
