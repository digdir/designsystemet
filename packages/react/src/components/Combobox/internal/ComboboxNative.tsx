import type { ComboboxProps } from '../Combobox';
import type { Option } from '../useCombobox';
import { removePrefix } from '../utilities';

type ComboboxNativeProps = {
  selectedOptions: {
    [key: string]: Option;
  };
  multiple: NonNullable<ComboboxProps['multiple']>;
  name: ComboboxProps['name'];
};

const ComboboxNative = ({
  selectedOptions,
  multiple,
  name,
}: ComboboxNativeProps) => {
  const VALUE = Object.keys(selectedOptions).map((key) => removePrefix(key));

  return (
    <select
      name={name}
      multiple={multiple}
      // biome-ignore lint/style/noInlineStyles: deprecated component, will not fix; inline style keeps the select hidden regardless of CSS targeting select elements
      style={{ display: 'none' }}
      value={multiple ? VALUE : VALUE[0]}
      onChange={() => {}}
    >
      {VALUE.map((value) => (
        <option key={value} value={value} />
      ))}
    </select>
  );
};

ComboboxNative.displayName = 'ComboboxNative';

export default ComboboxNative;
