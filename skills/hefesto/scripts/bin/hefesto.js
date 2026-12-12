#!/usr/bin/env node
'use strict';

const { createServer } = require('../src/server');
const { parseForm } = require('../src/validate');
const { formatMarkdown } = require('../src/markdown');

const HELP = `Usage: cat questions.json | hefesto [--port 47821]

Reads the form as JSON from stdin, starts a local server,
and prints the answers as Markdown to stdout when the form is submitted.

Options:
  -p, --port <port>   Server port (default: 47821)
  -h, --help          Show this help`;

function parseArgs(argv) {
  const args = { port: 47821, help: false };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '-h' || arg === '--help') args.help = true;
    else if (arg === '-p' || arg === '--port') args.port = Number(argv[++i]);
    else throw new Error(`Unknown argument: ${arg}`);
  }
  if (!Number.isInteger(args.port) || args.port < 1 || args.port > 65535) {
    throw new Error('Invalid port.');
  }
  return args;
}

function readStdin() {
  return new Promise((resolve, reject) => {
    let data = '';
    process.stdin.setEncoding('utf8');
    process.stdin.on('data', (chunk) => (data += chunk));
    process.stdin.on('end', () => resolve(data));
    process.stdin.on('error', reject);
  });
}

function parseJson(raw) {
  try {
    return JSON.parse(raw);
  } catch {
    throw new Error('Input is not valid JSON.');
  }
}

async function main() {
  const args = parseArgs(process.argv.slice(2));

  if (args.help) {
    console.log(HELP);
    return;
  }

  if (process.stdin.isTTY) {
    throw new Error(`Pipe the form as JSON through stdin.\n\n${HELP}`);
  }

  const form = parseForm(parseJson(await readStdin()));

  const server = createServer({
    form,
    onSubmit: (result) => {
      process.stdout.write(formatMarkdown(result), () => process.exit(0));
    },
  });

  server.on('error', (err) => {
    console.error(`Failed to start the server: ${err.message}`);
    process.exit(1);
  });

  server.listen(args.port, '127.0.0.1', () => {
    console.error(`Form available at http://localhost:${args.port}`);
  });
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
