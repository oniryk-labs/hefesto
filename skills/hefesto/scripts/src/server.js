'use strict';

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateAnswers, OBSERVATIONS_ID } from './validate.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const PAGE = fs.readFileSync(path.join(here, 'public', 'index.html'), 'utf8');
const JSON_TYPE = 'application/json; charset=utf-8';
const MAX_BODY_BYTES = 1024 * 1024;

function send(res, status, contentType, body) {
  res.writeHead(status, { 'Content-Type': contentType });
  res.end(body);
}

function buildResult(form, answers) {
  const notes = answers.notes ?? {};
  return {
    title: form.title ?? null,
    answers: form.questions.map((q) => ({
      id: q.id,
      label: q.label,
      type: q.type,
      answer: answers[q.id] ?? null,
      note: notes[q.id] ?? '',
    })),
    observations: answers[OBSERVATIONS_ID] ?? '',
  };
}

function handleSubmit(req, res, form, onSubmit) {
  let raw = '';
  req.setEncoding('utf8');

  req.on('data', (chunk) => {
    raw += chunk;
    if (raw.length > MAX_BODY_BYTES) req.destroy();
  });

  req.on('end', () => {
    let answers;
    try {
      answers = JSON.parse(raw);
    } catch {
      return send(res, 400, JSON_TYPE, JSON.stringify({ errors: ['Invalid JSON.'] }));
    }

    const errors = validateAnswers(form, answers);
    if (errors.length > 0) {
      return send(res, 422, JSON_TYPE, JSON.stringify({ errors }));
    }

    const result = buildResult(form, answers);
    res.writeHead(200, { 'Content-Type': JSON_TYPE });
    // Only call onSubmit after the response has been sent to the browser.
    res.end(JSON.stringify({ ok: true }), () => onSubmit(result));
  });
}

function createServer({ form, onSubmit }) {
  return http.createServer((req, res) => {
    if (req.method === 'GET' && req.url === '/') {
      return send(res, 200, 'text/html; charset=utf-8', PAGE);
    }
    if (req.method === 'GET' && req.url === '/api/form') {
      return send(res, 200, JSON_TYPE, JSON.stringify(form));
    }
    if (req.method === 'POST' && req.url === '/api/submit') {
      return handleSubmit(req, res, form, onSubmit);
    }
    send(res, 404, 'text/plain; charset=utf-8', 'Not found');
  });
}

export { createServer };
