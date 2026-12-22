import { type ExtensionContext, type TextDocument, workspace } from 'vscode';
import {
  LanguageClient,
  type ServerOptions,
  TransportKind,
} from 'vscode-languageclient/node';

let client: LanguageClient | undefined;
let last: Promise<unknown> = Promise.resolve();

/** Starts and stops one at a time, as a server that is starting can not be stopped */
const inTurn = (task: () => Promise<unknown>) => {
  last = last.then(task).catch((error) => console.error(error));
  return last;
};

/** The languages to give suggestions in, which is a setting */
const getLanguages = () =>
  workspace.getConfiguration('designsystemet').get<string[]>('languages') ?? [];

function createClient(context: ExtensionContext) {
  const module = context.asAbsolutePath('dist/server.js');
  const server: ServerOptions = {
    run: { module, transport: TransportKind.ipc },
    debug: { module, transport: TransportKind.ipc },
  };

  return new LanguageClient('designsystemet', 'Designsystemet', server, {
    // Without a scheme, also files that are not saved yet get suggestions
    documentSelector: getLanguages().map((language) => ({ language })),
    initializationOptions: {
      manifest: workspace.getConfiguration('designsystemet').get('manifest'),
      validate: workspace.getConfiguration('designsystemet').get('validate'),
      fallbackManifest: context.asAbsolutePath('dist/manifest.json'),
      variables: workspace.getConfiguration('designsystemet').get('variables'),
      fallbackVariables: [context.asAbsolutePath('dist/designsystemet.css')],
      fallbackComponents: [context.asAbsolutePath('dist/index.css')],
    },
  });
}

export function activate(context: ExtensionContext) {
  const isForServer = ({ languageId }: TextDocument) =>
    getLanguages().includes(languageId);
  // The server is started when the first file it is for is opened, as most windows have none
  const start = async () => {
    if (client || !workspace.textDocuments.some(isForServer)) return;

    client = createClient(context);
    await client.start();
  };
  const restart = async () => {
    const running = client;

    client = undefined;
    await running?.stop();
    await start();
  };

  context.subscriptions.push(
    workspace.onDidOpenTextDocument(() => inTurn(start)),
    workspace.onDidChangeConfiguration(
      (event) =>
        event.affectsConfiguration('designsystemet') && inTurn(restart),
    ),
  );

  return inTurn(start);
}

export function deactivate() {
  return inTurn(async () => client?.stop());
}
