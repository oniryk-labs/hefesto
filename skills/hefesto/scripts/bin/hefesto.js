#!/usr/bin/env node
'use strict';

import os from 'node:os';
import { createServer } from '../src/server.js';
import { parseForm } from '../src/validate.js';
import { formatMarkdown } from '../src/markdown.js';

const HELP = `Usage: cat questions.json | hefesto [--port 47821] [--host 127.0.0.1]

Reads the form as JSON from stdin, starts a local server,
and prints the answers as Markdown to stdout when the form is submitted.

Options:
  -p, --port <port>   Server port (default: 47821)
  -H, --host <host>   Interface to bind (default: 127.0.0.1).
                      Use 0.0.0.0 to allow other machines on the network.
  -h, --help          Show this help`;

function localUrls(port) {
  const urls = [];
  for (const addresses of Object.values(os.networkInterfaces())) {
    for (const addr of addresses ?? []) {
      if (addr.family === 'IPv4' && !addr.internal) {
        urls.push(`http://${addr.address}:${port}`);
      }
    }
  }
  return urls;
}

function parseArgs(argv) {
  const args = { port: 47821, host: '127.0.0.1', help: false };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    const [flag, inline] = arg.split('=');
    const value = () => (inline !== undefined ? inline : argv[++i]);
    if (flag === '-h' || flag === '--help') args.help = true;
    else if (flag === '-p' || flag === '--port') args.port = Number(value());
    else if (flag === '-H' || flag === '--host') args.host = value();
    else throw new Error(`Unknown argument: ${arg}`);
  }
  if (!Number.isInteger(args.port) || args.port < 1 || args.port > 65535) {
    throw new Error('Invalid port.');
  }
  if (typeof args.host !== 'string' || args.host.trim() === '') {
    throw new Error('Invalid host.');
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

  server.listen(args.port, args.host, () => {
    const loopback = args.host === '127.0.0.1' || args.host === 'localhost';
    if (loopback) {
      console.error(`Form available at http://localhost:${args.port}`);
      return;
    }
    console.error(`Form available at http://${args.host}:${args.port}`);
    if (args.host === '0.0.0.0' || args.host === '::') {
      const urls = localUrls(args.port);
      if (urls.length > 0) {
        console.error('Reachable at:');
        for (const url of urls) console.error(`  ${url}`);
      }
    }
    console.error('Listening on all interfaces — only use this on a trusted network.');
  });
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
