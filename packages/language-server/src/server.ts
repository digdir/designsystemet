import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  complete,
  completeVariables,
  createManifestLoader,
  createVariablesLoader,
  hover,
  hoverVariable,
  type Range,
  validate,
} from '@digdir/designsystemet/manifest';
import {
  type CodeAction,
  CodeActionKind,
  type CompletionItem,
  CompletionItemKind,
  CompletionItemTag,
  type Connection,
  createConnection,
  DiagnosticSeverity,
  DiagnosticTag,
  InsertTextFormat,
  MarkupKind,
  ProposedFeatures,
  TextDocumentSyncKind,
  TextDocuments,
} from 'vscode-languageserver/node.js';
import { TextDocument } from 'vscode-languageserver-textdocument';
import pkg from '../package.json' with { type: 'json' };

const KINDS = {
  variable: CompletionItemKind.Variable,
  color: CompletionItemKind.Color,
  attribute: CompletionItemKind.Property,
  value: CompletionItemKind.EnumMember,
  class: CompletionItemKind.Class,
};

const SOURCE = 'designsystemet'; // What editors show as where a warning is from

const readFile = (file: string) => {
  try {
    return fs.readFileSync(file, 'utf8');
  } catch {}
};

/**
 * Starts a language server that suggests class names, attributes and values from a manifest.
 * The editor decides which files it is asked about. In its initialization options it can give the path
 * of a manifest to use for all files as `manifest`, and of one to use where none is found as `fallbackManifest`.
 * With `validate` as false there, it gives no warnings. `variables` are CSS files to read the variables
 * of the theme from. `fallbackVariables` are CSS files to use where no theme is found, and `fallbackComponents`
 * where the CSS of the components is not found.
 */
export function startServer(
  connection: Connection = createConnection(ProposedFeatures.all),
) {
  const documents = new TextDocuments(TextDocument);
  let loadManifest = createManifestLoader();
  let loadVariables = createVariablesLoader();
  let snippets = false;
  let isValidating = true;
  let root = process.cwd();

  /** The text, the manifest and the options for a file the editor asks about */
  const open = (uri: string) => {
    const document = documents.get(uri);
    const file = uri.startsWith('file:') ? fileURLToPath(uri) : undefined;
    const dir = file ? path.dirname(file) : root;
    const manifest = document && loadManifest(dir);
    const variables = document ? loadVariables(dir) : [];
    const toRange = ({ start, end }: Range) => ({
      start: document?.positionAt(start) ?? { line: 0, character: 0 },
      end: document?.positionAt(end) ?? { line: 0, character: 0 },
    });

    return {
      document,
      manifest,
      variables,
      toRange,
      options: { file, readFile, snippets },
    };
  };

  /** Sends the warnings for a file to the editor, which shows them until the next ones are sent */
  const sendDiagnostics = (uri: string) => {
    const { document, manifest, toRange, options } = open(uri);
    const found =
      document && manifest && isValidating
        ? validate(manifest, document.getText(), options)
        : [];

    connection.sendDiagnostics({
      uri,
      version: document?.version,
      diagnostics: found.map(({ kind, message, range }) => ({
        source: SOURCE,
        code: kind,
        message,
        range: toRange(range),
        // A deprecated attribute is struck through, as editors do for deprecated code
        severity:
          kind === 'deprecated'
            ? DiagnosticSeverity.Hint
            : DiagnosticSeverity.Warning,
        tags: kind === 'deprecated' ? [DiagnosticTag.Deprecated] : undefined,
      })),
    });
  };
  // A manifest is read when it is asked for, which can be while warnings are made
  const sendAllDiagnostics = () =>
    setImmediate(() => {
      for (const { uri } of documents.all()) sendDiagnostics(uri);
    });

  connection.onInitialize(
    ({ capabilities, initializationOptions, workspaceFolders, rootUri }) => {
      const folder = workspaceFolders?.[0]?.uri ?? rootUri;
      const toPath = (file: unknown) =>
        typeof file === 'string' && file ? path.resolve(root, file) : undefined;

      if (folder?.startsWith('file:')) root = fileURLToPath(folder);
      snippets =
        capabilities.textDocument?.completion?.completionItem?.snippetSupport ??
        false;
      // Node has globs from version 22. An editor with an older one gets paths as they are.
      const glob = (pattern: string) =>
        typeof fs.globSync === 'function'
          ? fs.globSync(pattern, { cwd: root })
          : fs.existsSync(path.resolve(root, pattern))
            ? [pattern]
            : [];
      const toPaths = (files: unknown) =>
        Array.isArray(files)
          ? files.flatMap((file) =>
              typeof file !== 'string'
                ? []
                : path.isAbsolute(file)
                  ? [file]
                  : glob(file).map((found) => path.resolve(root, found)),
            )
          : undefined;

      isValidating = initializationOptions?.validate !== false;
      loadVariables = createVariablesLoader({
        files: toPaths(initializationOptions?.variables),
        fallback: {
          theme: toPaths(initializationOptions?.fallbackVariables),
          components: toPaths(initializationOptions?.fallbackComponents),
        },
      });
      loadManifest = createManifestLoader({
        file: toPath(initializationOptions?.manifest),
        fallback: toPath(initializationOptions?.fallbackManifest),
        onLoad: (file, error) => {
          if (error)
            connection.console.error(
              `Could not read the manifest ${file}: ${error}`,
            );
          else connection.console.info(`Read the manifest ${file}`);
          sendAllDiagnostics(); // Also for the files that are open already
        },
      });

      return {
        serverInfo: { name: pkg.name, version: pkg.version },
        capabilities: {
          textDocumentSync: TextDocumentSyncKind.Incremental,
          completionProvider: { triggerCharacters: ['"', "'", '=', '-'] },
          hoverProvider: true,
          codeActionProvider: { codeActionKinds: [CodeActionKind.QuickFix] },
        },
      };
    },
  );

  connection.onCompletion(({ textDocument, position }): CompletionItem[] => {
    const { document, manifest, variables, toRange, options } = open(
      textDocument.uri,
    );
    const [text, offset] = document
      ? [document.getText(), document.offsetAt(position)]
      : ['', 0];
    const inVariable = completeVariables(variables, text, offset);
    // Where a variable is written, nothing else is
    const suggestions =
      inVariable.length || !manifest
        ? inVariable
        : complete(manifest, text, offset, options);

    return suggestions.map((suggestion) => ({
      label: suggestion.label,
      kind: KINDS[suggestion.kind],
      detail: suggestion.detail,
      // A color is given as text only, which editors show as a swatch
      documentation:
        suggestion.documentation && suggestion.kind !== 'color'
          ? { kind: MarkupKind.Markdown, value: suggestion.documentation }
          : suggestion.documentation,
      tags: suggestion.deprecated ? [CompletionItemTag.Deprecated] : undefined,
      sortText: suggestion.sort,
      // What is typed can have quotes around it, which the label has not
      filterText: suggestion.label,
      insertTextFormat: suggestion.isSnippet
        ? InsertTextFormat.Snippet
        : InsertTextFormat.PlainText,
      textEdit: {
        range: toRange(suggestion.range),
        newText: suggestion.insert,
      },
    }));
  });

  connection.onHover(({ textDocument, position }) => {
    const { document, manifest, variables, toRange, options } = open(
      textDocument.uri,
    );
    const [text, offset] = document
      ? [document.getText(), document.offsetAt(position)]
      : ['', 0];
    const found =
      hoverVariable(variables, text, offset) ??
      (manifest && hover(manifest, text, offset, options));

    return found
      ? {
          contents: { kind: MarkupKind.Markdown, value: found.contents },
          range: toRange(found.range),
        }
      : null;
  });

  connection.onCodeAction(({ textDocument, range, context }): CodeAction[] => {
    const { document, manifest, toRange, options } = open(textDocument.uri);
    const [start, end] = document
      ? [document.offsetAt(range.start), document.offsetAt(range.end)]
      : [0, 0];

    if (!document || !manifest || !isValidating) return [];

    return validate(manifest, document.getText(), options)
      .filter((found) => found.range.start <= end && found.range.end >= start)
      .flatMap((found) =>
        found.fixes.map((fix) => ({
          title: fix.title,
          kind: CodeActionKind.QuickFix,
          // The warnings the fix is for, so the editor can offer it from them
          diagnostics: context.diagnostics.filter(
            ({ source, range }) =>
              source === SOURCE &&
              document.offsetAt(range.start) === found.range.start,
          ),
          edit: {
            changes: {
              [textDocument.uri]: [
                { range: toRange(fix.range), newText: fix.insert },
              ],
            },
          },
        })),
      );
  });

  documents.onDidChangeContent(({ document }) => sendDiagnostics(document.uri));
  documents.onDidClose(({ document }) =>
    connection.sendDiagnostics({ uri: document.uri, diagnostics: [] }),
  );
  documents.listen(connection);
  connection.listen();

  return connection;
}
