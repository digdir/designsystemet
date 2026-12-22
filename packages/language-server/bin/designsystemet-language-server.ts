#!/usr/bin/env node
import { startServer } from '../src/server.ts';

// An editor says how it talks to the server. Without that, it is over stdin and stdout.
const hasTransport = process.argv.some((argument) =>
  /^--(stdio|node-ipc|socket|pipe)\b/.test(argument),
);
if (!hasTransport) process.argv.push('--stdio');

startServer();
