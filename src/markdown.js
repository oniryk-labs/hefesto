'use strict';

// Headings written inside an answer would break the structure of the output
// document, so they are demoted by two levels (capped at h6). Code blocks are
// left untouched.
function demoteHeadings(text) {
  let inCodeBlock = false;

  return text
    .split('\n')
    .map((line) => {
      if (/^\s*(```|~~~)/.test(line)) {
        inCodeBlock = !inCodeBlock;
        return line;
      }
      if (inCodeBlock) return line;
      return line.replace(/^(#{1,6})(?=\s)/, (hashes) => '#'.repeat(Math.min(6, hashes.length + 2)));
    })
    .join('\n');
}

function formatAnswer(answer) {
  if (Array.isArray(answer)) {
    return answer.length > 0 ? answer.map((item) => `- ${item}`).join('\n') : '_No answer_';
  }
  if (answer === null || answer === '') return '_No answer_';
  return demoteHeadings(String(answer).trim());
}

function formatNote(note) {
  const [first, ...rest] = demoteHeadings(note).split('\n');
  const quoted = rest.map((line) => (line.trim() ? `> ${line}` : '>'));
  return [`> **Note:** ${first}`, ...quoted].join('\n');
}

function formatMarkdown(result) {
  const lines = [];

  if (result.title) lines.push(`# ${result.title}`, '');

  for (const item of result.answers) {
    lines.push(`## ${item.label}`, '', formatAnswer(item.answer), '');

    const note = item.note.trim();
    if (note) lines.push(formatNote(note), '');
  }

  const observations = demoteHeadings(result.observations.trim());
  if (observations) lines.push('## Observations', '', observations, '');

  return lines.join('\n');
}

module.exports = { formatMarkdown };
