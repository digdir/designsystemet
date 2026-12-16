import { ToggleGroup } from '@digdir/designsystemet-react';
import { useState } from 'react';
import shared from '../shared.module.css';

// TEST ONLY: switches how change lines are marked, to compare the styles in Figma. Once one is chosen, remove this
// file and, unless the chosen style needs them: its import and render in app.tsx, the `data-change-style` rules in
// value.module.css, the `valueText` spans in value.tsx, and the header `gap` in layout.module.css.
const STYLES = {
  mark: 'Mark',
  line: 'Whole line',
  'line-fit': 'Line, fit',
  value: 'Value, mark after',
  'value-start': 'Value, mark before',
} as const;

type ChangeStyle = keyof typeof STYLES;

export function ChangeStyleToggle(): React.JSX.Element {
  const root = document.documentElement;
  const [style, setStyle] = useState<ChangeStyle>(
    (root.dataset.changeStyle as ChangeStyle | undefined) ?? 'mark',
  );
  return (
    <ToggleGroup
      data-size='sm'
      aria-label='Change line style (test)'
      className={shared.devOnly}
      value={style}
      onChange={(value) => {
        root.dataset.changeStyle = value;
        setStyle(value as ChangeStyle);
      }}
    >
      {Object.entries(STYLES).map(([value, label]) => (
        <ToggleGroup.Item key={value} value={value}>
          {label}
        </ToggleGroup.Item>
      ))}
    </ToggleGroup>
  );
}
