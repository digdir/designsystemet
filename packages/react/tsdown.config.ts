import { defineConfig } from 'tsdown';

export default defineConfig({
  // TODO: @deprecated remove separate colors.ts entry. Ref. https://github.com/digdir/designsystemet/pull/3867
  entry: ['./src/index.ts', './src/colors.ts', './src/react-types.d.ts'],
  unbundle: true,
  sourcemap: false,
  tsconfig: './tsconfig.lib.json',
  format: {
    esm: { outDir: 'dist/esm' },
    cjs: { outDir: 'dist/cjs' },
  },
  banner: { js: "'use client';" },
  platform: 'browser',
  target: 'baseline-widely-available',
  dts: true,
  fixedExtension: false,
});
