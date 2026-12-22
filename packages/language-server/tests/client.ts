import { type ChildProcess, spawn } from 'node:child_process';

type Message = {
  id?: number;
  method?: string;
  params?: unknown;
  result?: unknown;
  error?: unknown;
};

/** A minimal editor: starts the server and talks to it over stdin and stdout, as the Language Server Protocol says */
export function startClient(command: string, args: string[]) {
  const server: ChildProcess = spawn(command, args, {
    stdio: ['pipe', 'pipe', 'pipe'],
  });
  const waiting = new Map<number, (message: Message) => void>();
  const notifications: Message[] = [];
  let buffer = Buffer.alloc(0);
  let errors = '';
  let lastId = 0;

  server.stderr?.on('data', (data) => (errors += data));
  server.stdout?.on('data', (data: Buffer) => {
    buffer = Buffer.concat([buffer, data]);

    // Each message is "Content-Length: <bytes>", an empty line, and that many bytes of JSON
    for (;;) {
      const headerEnd = buffer.indexOf('\r\n\r\n');
      const length = Number(
        buffer
          .subarray(0, Math.max(headerEnd, 0))
          .toString()
          .match(/Content-Length: (\d+)/)?.[1],
      );
      const end = headerEnd + 4 + length;

      if (headerEnd === -1 || Number.isNaN(length) || buffer.length < end)
        break;

      const message: Message = JSON.parse(
        buffer.subarray(headerEnd + 4, end).toString(),
      );
      buffer = buffer.subarray(end);

      if (message.id !== undefined && !message.method)
        waiting.get(message.id)?.(message);
      else notifications.push(message);
    }
  });

  const send = (message: Message) => {
    const json = JSON.stringify({ jsonrpc: '2.0', ...message });
    server.stdin?.write(
      `Content-Length: ${Buffer.byteLength(json)}\r\n\r\n${json}`,
    );
  };

  return {
    notifications,
    errors: () => errors,
    notify: (method: string, params: unknown) => send({ method, params }),
    // biome-ignore lint/suspicious/noExplicitAny: What the server answers is checked by the tests
    request: (method: string, params: unknown): Promise<any> =>
      new Promise((resolve, reject) => {
        const id = ++lastId;
        const timeout = setTimeout(
          () => reject(new Error(`No answer to ${method}. ${errors}`)),
          5000,
        );

        waiting.set(id, ({ result, error }) => {
          clearTimeout(timeout);
          if (error) reject(new Error(JSON.stringify(error)));
          else resolve(result);
        });
        send({ id, method, params });
      }),
    stop: () => server.kill(),
  };
}
