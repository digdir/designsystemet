import { describe, expect, it } from 'vitest';

const tick = async (_?: unknown) =>
  await new Promise((resolve) => setTimeout(resolve)); // Let MutationObserver run Loop

const createDescription = (text: string) => {
  const description = document.createElement('p');
  description.setAttribute('data-field', 'description');
  description.textContent = text;
  return description;
};

describe('Fieldset behavior', () => {
  it('should set aria-labelledby from legend and description', async () => {
    document.body.innerHTML = `
			<fieldset>
				<legend>Delivery method</legend>
				<p data-field="description">Choose one option</p>
				<label><input type="radio" name="delivery" /> Mail</label>
			</fieldset>`;

    const fieldset = document.querySelector('fieldset');
    const legend = fieldset?.querySelector('legend');
    const description = fieldset?.querySelector('[data-field="description"]');

    await tick(); // Let mutation observer run
    expect(fieldset).toBeInTheDocument();
    expect(legend?.id).toBeTruthy();
    expect(description?.id).toBeTruthy();
    expect(fieldset).toHaveAttribute(
      'aria-labelledby',
      `${legend?.id} ${description?.id}`,
    );
  });

  it('should set aria-labelledby from legend and multiple descriptions', async () => {
    document.body.innerHTML = `
			<fieldset>
				<legend>Delivery method</legend>
				<p data-field="description">Choose one option</p>
				<label><input type="radio" name="delivery" /> Mail</label>
				<p data-field="description">You can change this later</p>
			</fieldset>`;

    const fieldset = document.querySelector('fieldset');
    const legend = fieldset?.querySelector('legend');
    const [first, second] =
      fieldset?.querySelectorAll('[data-field="description"]') || [];

    await tick(); // Let mutation observer run
    expect(fieldset).toHaveAttribute(
      'aria-labelledby',
      `${legend?.id} ${first.id} ${second.id}`,
    );
  });

  it('should set aria-labelledby from description when no legend exists', async () => {
    document.body.innerHTML = `
			<fieldset>
				<p data-field="description">Choose one option</p>
			</fieldset>`;

    const fieldset = document.querySelector('fieldset');
    const description = fieldset?.querySelector('[data-field="description"]');

    await tick(); // Let mutation observer run
    expect(description?.id).toBeTruthy();
    expect(fieldset).toHaveAttribute('aria-labelledby', description?.id);
  });

  it('should set aria-labelledby from legend when no description exists', async () => {
    document.body.innerHTML = `
			<fieldset>
				<legend>Address type</legend>
				<p>Not a description</p>
				<label><input type="radio" name="address" /> Home</label>
			</fieldset>`;

    const fieldset = document.querySelector('fieldset');
    const legend = document.querySelector('legend');

    await tick(); // Let mutation observer run
    expect(legend?.id).toBeTruthy();
    expect(document.querySelector('p')?.id).toBe('');
    expect(fieldset).toHaveAttribute('aria-labelledby', legend?.id);
  });

  it('should not set aria-labelledby when fieldset is empty', async () => {
    document.body.innerHTML = `
			<fieldset>
				<label><input type="radio" name="address" /> Home</label>
			</fieldset>`;

    await tick(); // Let mutation observer run
    expect(document.querySelector('fieldset')).not.toHaveAttribute(
      'aria-labelledby',
    );
  });

  it('should not use descriptions that are not direct children', async () => {
    document.body.innerHTML = `
			<fieldset>
				<legend>Address type</legend>
				<div><p data-field="description">Belongs to a field</p></div>
			</fieldset>`;

    const legend = document.querySelector('legend');

    await tick(); // Let mutation observer run
    expect(document.querySelector('p')?.id).toBe('');
    expect(document.querySelector('fieldset')).toHaveAttribute(
      'aria-labelledby',
      legend?.id,
    );
  });

  // aria-labelledby overrules aria-label, so the fieldset references itself to keep its aria-label in the name,
  // and aria-label natively overrules legend, so the legend is skipped
  it('should reference itself instead of legend when aria-label and description exists', async () => {
    document.body.innerHTML = `
			<fieldset aria-label="Payment method">
				<legend>Payment</legend>
				<p data-field="description">Select one</p>
				<p data-field="description">You can change this later</p>
			</fieldset>`;

    const fieldset = document.querySelector('fieldset');
    const [first, second] = document.querySelectorAll('p');

    await tick(); // Let mutation observer run
    expect(fieldset?.id).toBeTruthy();
    expect(document.querySelector('legend')?.id).toBe('');
    expect(fieldset).toHaveAttribute(
      'aria-labelledby',
      `${fieldset?.id} ${first.id} ${second.id}`,
    );
  });

  it('should respect existing id when referencing itself', async () => {
    document.body.innerHTML = `
			<fieldset id="my-fieldset" aria-label="Payment method">
				<p data-field="description">Select one</p>
			</fieldset>`;

    const description = document.querySelector('p');

    await tick(); // Let mutation observer run
    expect(document.querySelector('fieldset')).toHaveAttribute(
      'aria-labelledby',
      `my-fieldset ${description?.id}`,
    );
  });

  it('should not set aria-labelledby when aria-label exists without description', async () => {
    document.body.innerHTML = `
			<fieldset aria-label="Payment method">
				<legend>Payment</legend>
				<label><input type="radio" name="payment" /> Card</label>
			</fieldset>`;

    const fieldset = document.querySelector('fieldset');

    await tick(); // Let mutation observer run
    expect(fieldset).not.toHaveAttribute('aria-labelledby');
    expect(fieldset?.id).toBe('');
    expect(document.querySelector('legend')?.id).toBe('');
  });

  it('should ignore empty aria-label', async () => {
    document.body.innerHTML = `
			<fieldset aria-label=" ">
				<legend>Payment</legend>
				<p data-field="description">Select one</p>
			</fieldset>`;

    const fieldset = document.querySelector('fieldset');
    const legend = document.querySelector('legend');
    const description = document.querySelector('p');

    await tick(); // Let mutation observer run
    expect(fieldset?.id).toBe('');
    expect(fieldset).toHaveAttribute(
      'aria-labelledby',
      `${legend?.id} ${description?.id}`,
    );
  });

  it('should sync when aria-label changes', async () => {
    document.body.innerHTML = `
			<fieldset>
				<legend>Payment</legend>
				<p data-field="description">Select one</p>
			</fieldset>`;

    const fieldset = document.querySelector('fieldset');
    const legend = document.querySelector('legend');
    const description = document.querySelector('p');

    await tick(); // Let mutation observer run
    const withLegend = `${legend?.id} ${description?.id}`;
    expect(fieldset).toHaveAttribute('aria-labelledby', withLegend);

    fieldset?.setAttribute('aria-label', 'Payment method');
    await tick(); // Let mutation observer run
    expect(fieldset).toHaveAttribute(
      'aria-labelledby',
      `${fieldset?.id} ${description?.id}`,
    );

    description?.remove();
    await tick(); // Let mutation observer run
    expect(fieldset).not.toHaveAttribute('aria-labelledby');

    fieldset?.append(description as Node);
    fieldset?.removeAttribute('aria-label');
    await tick(); // Let mutation observer run
    expect(fieldset).toHaveAttribute('aria-labelledby', withLegend);
  });

  it('should not overwrite existing aria-labelledby', async () => {
    document.body.innerHTML = `
			<fieldset aria-labelledby="custom-id">
				<legend>Payment</legend>
				<p data-field="description">Select one</p>
			</fieldset>`;

    await tick(); // Let mutation observer run

    const fieldset = document.querySelector('fieldset');

    expect(fieldset).toHaveAttribute('aria-labelledby', 'custom-id');

    fieldset?.append(createDescription('Another description'));
    await tick(); // Let mutation observer run
    expect(fieldset).toHaveAttribute('aria-labelledby', 'custom-id');
  });

  it('should respect aria-labelledby changed by consumer', async () => {
    document.body.innerHTML = `
			<fieldset>
				<legend>Payment</legend>
				<p data-field="description">Select one</p>
			</fieldset>`;

    const fieldset = document.querySelector('fieldset');

    await tick(); // Let mutation observer run
    expect(fieldset).toHaveAttribute('aria-labelledby');

    fieldset?.setAttribute('aria-labelledby', 'custom-id');
    fieldset?.append(createDescription('Another description'));
    await tick(); // Let mutation observer run
    expect(fieldset).toHaveAttribute('aria-labelledby', 'custom-id');
  });

  it('should keep aria-labelledby in sync when legend and descriptions are added and removed', async () => {
    document.body.innerHTML = `
			<fieldset>
				<legend>Notifications</legend>
				<label><input type="checkbox" /> Email</label>
			</fieldset>`;

    const fieldset = document.querySelector('fieldset');
    const legend = document.querySelector('legend');
    const first = createDescription('Pick the channels you want updates on');
    const second = createDescription('You can change this later');

    await tick(); // Let mutation observer run
    expect(legend?.id).toBeTruthy();
    expect(fieldset).toHaveAttribute('aria-labelledby', legend?.id);

    legend?.after(first);
    await tick(); // Let mutation observer run
    expect(fieldset).toHaveAttribute(
      'aria-labelledby',
      `${legend?.id} ${first.id}`,
    );

    fieldset?.append(second);
    await tick(); // Let mutation observer run
    expect(fieldset).toHaveAttribute(
      'aria-labelledby',
      `${legend?.id} ${first.id} ${second.id}`,
    );

    first.remove();
    await tick(); // Let mutation observer run
    expect(fieldset).toHaveAttribute(
      'aria-labelledby',
      `${legend?.id} ${second.id}`,
    );

    second.remove();
    await tick(); // Let mutation observer run
    expect(fieldset).toHaveAttribute('aria-labelledby', legend?.id);

    legend?.remove();
    await tick(); // Let mutation observer run
    expect(fieldset).not.toHaveAttribute('aria-labelledby');
  });

  // aria-labelledby announces referenced elements even when they are hidden,
  // so hidden descriptions are included and the value does not change with [hidden]
  it('should include hidden descriptions', async () => {
    document.body.innerHTML = `
			<fieldset>
				<legend>Notifications</legend>
				<p data-field="description" hidden>Pick the channels</p>
			</fieldset>`;

    const fieldset = document.querySelector('fieldset');
    const legend = document.querySelector('legend');
    const description = document.querySelector<HTMLElement>('p');

    await tick(); // Let mutation observer run
    const labelledby = `${legend?.id} ${description?.id}`;
    expect(legend?.id).toBeTruthy();
    expect(description?.id).toBeTruthy();
    expect(fieldset).toHaveAttribute('aria-labelledby', labelledby);

    description?.removeAttribute('hidden');
    await tick(); // Let mutation observer run
    expect(fieldset).toHaveAttribute('aria-labelledby', labelledby);

    description?.setAttribute('hidden', '');
    await tick(); // Let mutation observer run
    expect(fieldset).toHaveAttribute('aria-labelledby', labelledby);
  });

  it('should sync when data-field changes', async () => {
    document.body.innerHTML = `
			<fieldset>
				<legend>Notifications</legend>
				<p>Pick the channels</p>
			</fieldset>`;

    const fieldset = document.querySelector('fieldset');
    const legend = document.querySelector('legend');
    const description = document.querySelector('p');

    await tick(); // Let mutation observer run
    expect(fieldset).toHaveAttribute('aria-labelledby', legend?.id);

    description?.setAttribute('data-field', 'description');
    await tick(); // Let mutation observer run
    expect(fieldset).toHaveAttribute(
      'aria-labelledby',
      `${legend?.id} ${description?.id}`,
    );

    description?.removeAttribute('data-field');
    await tick(); // Let mutation observer run
    expect(fieldset).toHaveAttribute('aria-labelledby', legend?.id);
  });

  it('should set aria-labelledby on fieldsets inside an added subtree', async () => {
    document.body.innerHTML = '<main></main>';
    await tick(); // Let mutation observer run

    const section = document.createElement('section');
    section.innerHTML = `
			<div>
				<fieldset>
					<legend>Delivery method</legend>
					<p data-field="description">Choose one option</p>
				</fieldset>
			</div>`;
    document.querySelector('main')?.append(section);

    const legend = section.querySelector('legend');
    const description = section.querySelector('p');

    await tick(); // Let mutation observer run
    expect(section.querySelector('fieldset')).toHaveAttribute(
      'aria-labelledby',
      `${legend?.id} ${description?.id}`,
    );
  });

  it('should not update fieldsets that are not affected by a mutation', async () => {
    document.body.innerHTML = `
			<fieldset>
				<legend>Payment</legend>
			</fieldset>
			<div></div>`;

    const fieldset = document.querySelector('fieldset');
    const legend = document.querySelector('legend');

    await tick(); // Let mutation observer run
    const labelledby = legend?.id;
    expect(fieldset).toHaveAttribute('aria-labelledby', labelledby);

    legend?.removeAttribute('id'); // Not observed, so only a new run would give the legend a new id
    document.querySelector('div')?.append(document.createElement('span'));
    await tick(); // Let mutation observer run
    expect(legend?.id).toBe('');
    expect(fieldset).toHaveAttribute('aria-labelledby', labelledby);
  });
});
