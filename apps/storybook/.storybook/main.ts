import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineMain } from '@storybook/react-vite/node';
import type { PropItem } from 'react-docgen-typescript';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dirname =
  typeof __dirname !== 'undefined'
    ? __dirname
    : path.dirname(fileURLToPath(import.meta.url));

export default defineMain({
  typescript: {
    check: true,
    /* If in prod, use docgen-typescript, locally use docgen */
    reactDocgen: 'react-docgen-typescript',
    reactDocgenTypescriptOptions: {
      include: [path.resolve(dirname, '../../../packages/react/**/**.tsx')], // <- This is the important line.
      // Use a tsconfig without project references: with references, TypeScript
      // resolves imports to referenced projects' declaration outputs, which no
      // longer exist since tsdown took over declaration emit from tsc.
      tsconfigPath: path.resolve(
        dirname,
        '../../../packages/react/tsconfig.lib.json',
      ),
      shouldExtractLiteralValuesFromEnum: true,
      shouldRemoveUndefinedFromOptional: true,
      propFilter: (prop: PropItem) => {
        // Keep the default filter logic from storybook:
        // https://github.com/storybookjs/storybook/blob/40523765403480c4065373664553bb6cbdf9543d/code/core/src/core-server/presets/common-preset.ts#L169C5-L169C98
        const defaultLogicFromStorybook = prop.parent
          ? !/node_modules/.test(prop.parent.fileName)
          : true;
        return defaultLogicFromStorybook && prop.name !== 'popovertarget'; // Skip popovertarget @types/react-dom patch}
      },
    },
  },
  stories: [
    '../../../packages/*/!(node_modules)/**/*.@(stories|chromatic).@(ts|tsx)',
  ],
  features: {
    developmentModeForBuild: true, // Make axe not run too early (see https://storybook.js.org/docs/writing-tests/accessibility-testing#the-addon-panel-does-not-show-expected-violations)
  },
  experimental_indexers: (existingIndexers) => {
    /*
     * The following is required in order to process .chromatic.tsx with the default indexer
     */
    if (!existingIndexers) {
      return [];
    }
    // find the default `.stories.tsx` indexer
    const storiesIndexer = existingIndexers.find((x) =>
      x.test.test('stories.tsx'),
    );
    if (!storiesIndexer) {
      throw new Error("Couldn't find the default indexer");
    }
    const customIndexer = {
      test: /\.chromatic\.tsx?$/,
      createIndex: storiesIndexer?.createIndex,
    };
    return [...existingIndexers, customIndexer];
  },
  addons: [
    '@storybook/addon-a11y',
    '@storybook/addon-themes',
    'storybook-addon-pseudo-states',
    '@storybook/addon-vitest',
    {
      name: '@storybook/addon-docs',
    },
  ],
  staticDirs: ['../assets'],
  framework: {
    name: '@storybook/react-vite',
    options: {
      strictMode: true,
      builder: {
        viteConfigPath: path.resolve(dirname, '../../../vite.config.ts'),
      },
    },
  },
  tags: (tagOptions, options) => {
    return {
      ...tagOptions,
      // Configure stories with the 'chromatic' tag to only be visible in development.
      // In production, they will be picked up by snapshot tests etc but not be visible.
      chromatic: {
        excludeFromDocsStories: true,
        excludeFromSidebar: options.configType === 'PRODUCTION',
        exitOnceUploaded: true, // Exit Storybook once Chromatic stories are uploaded, to speed up CI builds.
        ...tagOptions?.chromatic,
      },
    };
  },
  core: {
    disableTelemetry: true,
  },
  storySorts: [
    {
      method: 'alphabetical',
      order: ['Komponenter', 'Utilities', 'Experimental', 'Avviklet'],
    },
  ],
});
