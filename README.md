# Hefesto

Hefesto starts a temporary local web form, collects structured answers from a person in the browser, and prints them as Markdown when they finish. It is useful when a chat conversation is too loose for collecting a project scope or a set of requirements.

You describe the questions as JSON and pipe them into the command. Hefesto serves the form on `localhost`, waits for the answers, prints them to stdout, and exits.

## Requirements

- Node.js 18 or newer

## Quick start

```bash
cat questions.example.json | npx @oniryk/hefesto
```

Then open `http://localhost:47821` in the browser. After clicking **Finish**, the Markdown answers are printed to stdout and the process exits.

To save the answers to a file:

```bash
cat questions.example.json | npx @oniryk/hefesto > answers.md
```

## Options

| Option | Description |
| --- | --- |
| `-p, --port <port>` | Server port (default: `47821`) |
| `-h, --help` | Show help |

Hefesto prints the form URL to stderr, so stdout contains only the answers.

## Form format

The form is a JSON object with an optional `title` and a list of `questions`:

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
- `textarea`: multi-line Markdown editor with bold, italic, lists and links shortcuts.

Every form ends with an **Observations** field, which is optional.

## Output

The answers are printed as Markdown. Each question becomes a `##` heading, followed by its answer. Empty answers appear as `_No answer_`, and multiple-choice answers are lists.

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

## Use with AI agents (skill)

This repository includes an agent skill in `skills/hefesto/SKILL.md`. It teaches a coding agent when to use Hefesto and how to build the form. To install it:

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
