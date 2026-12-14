# Hefesto

Hefesto starts a temporary local web form, collects structured answers from a person in the browser, and prints them as Markdown when they finish. It is useful when a chat conversation is too loose for collecting a project scope or a set of requirements.

You describe the questions as JSON and pipe them into the command. Hefesto serves the form on `localhost`, waits for the answers, prints them to stdout, and exits.

## Requirements

- Node.js 18 or newer

## Install

```bash
npm install -g @oniryk/hefesto
```

## Quick start

```bash
cat questions.example.json | hefesto
```

Then open `http://localhost:47821` in the browser. After clicking **Finish**, the Markdown answers are printed to stdout and the process exits.

To save the answers to a file:

```bash
cat questions.example.json | hefesto > answers.md
```

## Options

| Option | Description |
| --- | --- |
| `-p, --port <port>` | Server port (default: `47821`) |
| `-H, --host <host>` | Interface to bind (default: `127.0.0.1`). Use `0.0.0.0` to allow other machines on the network. |
| `-h, --help` | Show help |

Hefesto prints the form URL to stderr, so stdout contains only the answers.

## Form format

The form is a JSON object with an optional `title`, an optional `description` (plain text shown under the title, not included in the output), and a list of `questions`:

```json
{
  "title": "Project scope",
  "questions": [
    {
      "id": "type",
      "type": "single",
      "label": "What type of system is it?",
      "options": ["Web", "Mobile", "API"],
      "required": true
    },
    {
      "id": "modules",
      "type": "multiple",
      "label": "Which modules are needed?",
      "options": ["Login", "Payments", "Reports", "Notifications"]
    },
    {
      "id": "priority",
      "type": "range",
      "label": "Deadline priority (1 to 10)",
      "min": 1,
      "max": 10,
      "step": 1,
      "default": 5
    },
    {
      "id": "name",
      "type": "text",
      "label": "Product name",
      "required": true
    },
    {
      "id": "context",
      "type": "textarea",
      "label": "Describe the business context"
    }
  ]
}
```

### Question fields

| Field | Required | Description |
| --- | --- | --- |
| `id` | yes | Unique identifier. The id `observations` is reserved. |
| `type` | yes | One of the types below. |
| `label` | yes | Question text shown to the person. |
| `description` | no | Extra context shown under the label. Plain text. It is not included in the output. |
| `required` | no | `true` makes the answer mandatory. |
| `options` | for `single` and `multiple` | List of strings. |
| `min`, `max` | for `range` | Range limits. `min` must be less than `max`. |
| `step` | no | Range step (default `1`). |
| `default` | no | Initial range value (default: `min`). |

### Question types

- `single`: radio buttons, one option.
- `multiple`: checkboxes, several options.
- `range`: numeric slider. The answer is always a number.
- `text`: single-line text.
- `textarea`: multi-line text. Markdown is supported in the answer.

Every question has an optional **Add note** link. Clicking it reveals a note field for extra context on that answer. Hiding the note keeps its text in the page, but a hidden note is not sent. Every form also ends with an **Observations** field, which is optional.

## Output

The answers are printed as Markdown. Each question becomes a `##` heading, followed by its answer. Empty answers appear as `_No answer_`, and multiple-choice answers are lists. A question with a note shows it as a quote right after the answer:

```markdown
## Which modules are needed?

- Login

> **Note:** Need SSO first.
```

```markdown
# Project scope

## What type of system is it?

Web

## Which modules are needed?

- Login
- Reports

## Deadline priority (1 to 10)

7

## Product name

Hefesto

## Describe the business context

_No answer_

## Observations

_No observations_
```

Headings written inside an answer are demoted by two levels (`#` becomes `###`, capped at `######`), so they don't break the document structure. Code blocks are left untouched.

## Privacy

- By default the form server listens only on `127.0.0.1`, so other machines on your network cannot reach it. Use `--host 0.0.0.0` to expose it to the network (trusted networks only).
- The form page loads no external scripts, styles or fonts.
- Hefesto writes no files. Answers stay in memory until you submit, then they are printed to stdout and the process exits.
- Where the output goes is up to you: it is printed to the terminal, or to whatever file you redirect it to.
- The only network access is the one-time download of the package from npm, when you install it with `npm install -g`.
- Every form ends with an optional **Observations** field. It is free text that is part of the form itself, not a hidden question. Its text appears under `## Observations` only when you write something.

## Use with AI agents (skill)

This repository includes an agent skill in `skills/use-hefesto/SKILL.md`. It teaches a coding agent when to use Hefesto and how to build the form. To install it:

```bash
npx skills add https://github.com/oniryk-labs/hefesto -a opencode
```

Add `-g` to install it for all projects. The `skills` CLI requires Node.js 22.20 or newer.

## Development

```bash
npm install
cat questions.example.json | node bin/hefesto.js
```

## License

MIT. See [LICENSE](LICENSE).
