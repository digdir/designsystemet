import { describe, expect, it } from 'vitest';

const tick = async (_?: unknown) =>
  await new Promise((resolve) => setTimeout(resolve)); // Let MutationObserver run Loop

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

  it('should use legend + next paragraph as description fallback', async () => {
    document.body.innerHTML = `
			<fieldset>
				<legend>Notifications</legend>
				<p>Pick the channels you want updates on</p>
				<label><input type="checkbox" /> Email</label>
			</fieldset>`;

    const fieldset = document.querySelector('fieldset');
    const legend = document.querySelector('legend');
    const fallbackDescription = document.querySelector('legend + p');

    await tick(); // Let mutation observer run
    expect(legend?.id).toBeTruthy();
    expect(fallbackDescription?.id).toBeTruthy();
    expect(fieldset).toHaveAttribute(
      'aria-labelledby',
      `${legend?.id} ${fallbackDescription?.id}`,
    );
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
  });

  it('should set aria-labelledby to legend id when no description exists', async () => {
    document.body.innerHTML = `
			<fieldset>
				<legend>Address type</legend>
				<label><input type="radio" name="address" /> Home</label>
			</fieldset>`;

    const fieldset = document.querySelector('fieldset');
    const legend = document.querySelector('legend');

    await tick(); // Let mutation observer run
    expect(legend?.id).toBeTruthy();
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
