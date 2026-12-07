// Run with: node --test .changeset/changelog-generator.test.ts
// Without a `pr:` or `commit:` line the generator makes no GitHub calls, so the authors come
// from `author:` lines here. Getting the author from a PR is not tested.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import generator from './changelog-generator.ts';

const OPTIONS = { repo: 'digdir/designsystemet' };
const link = (login: string) => `[@${login}](https://github.com/${login})`;

/** The release line for a changeset with this summary */
const releaseLine = (summary: string) =>
	generator.getReleaseLine({ id: 'test', summary, releases: [] }, 'patch', OPTIONS);

/** The first line of the change, without the leading `- ` */
const firstLine = async (summary: string) =>
	(await releaseLine(summary)).trim().split('\n')[0].replace(/^- /, '');

describe('thanks for the authors', () => {
	it('thanks nobody without an author', async () => {
		assert.equal(await firstLine('**Button**: Fixed.'), '**Button**: Fixed.');
	});

	it('thanks an external author, with a link to their profile', async () => {
		assert.equal(
			await firstLine('author: olros\n**Popover**: Fixed.'),
			`**Popover**: Fixed. (thanks ${link('olros')})`
		);
	});

	it('does not thank maintainers, in any case', async () => {
		assert.equal(await firstLine('author: mimarz\n**Button**: Fixed.'), '**Button**: Fixed.');
		assert.equal(await firstLine('author: Thunear\n**Button**: Fixed.'), '**Button**: Fixed.');
	});

	it('does not thank bots', async () => {
		assert.equal(
			await firstLine('author: renovate[bot]\nUpdate dependencies'),
			'Update dependencies'
		);
	});

	it('thanks two authors in one group', async () => {
		assert.equal(
			await firstLine('author: a\nauthor: b\n**Button**: Fixed.'),
			`**Button**: Fixed. (thanks ${link('a')} and ${link('b')})`
		);
	});

	it('thanks the same login given twice once, as first written', async () => {
		assert.equal(
			await firstLine('author: @olros\nuser: Olros\n**Popover**: Fixed.'),
			`**Popover**: Fixed. (thanks ${link('olros')})`
		);
	});

	it('leaves out maintainers among the authors', async () => {
		assert.equal(
			await firstLine('author: a\nauthor: unekinn\n**Button**: Fixed.'),
			`**Button**: Fixed. (thanks ${link('a')})`
		);
	});
});

describe('thanks written by hand', () => {
	it('links the handles in it', async () => {
		for (const [summary, expected] of [
			['Fixed (thanks @a)', `Fixed (thanks ${link('a')})`],
			['Fixed (Thanks @a!)', `Fixed (Thanks ${link('a')}!)`],
			['Fixed (thanks to @a)', `Fixed (thanks to ${link('a')})`],
			['Fixed (thanks @a,@b)', `Fixed (thanks ${link('a')},${link('b')})`],
			['Fixed (thanks @a & @b)', `Fixed (thanks ${link('a')} & ${link('b')})`],
			[
				'Fixed (thanks @a for reporting and @b for the fix)',
				`Fixed (thanks ${link('a')} for reporting and ${link('b')} for the fix)`
			]
		]) {
			assert.equal(await firstLine(summary), expected, summary);
		}
	});

	it('does not thank the author again', async () => {
		assert.equal(
			await firstLine('author: a\nFixed (thanks @a for reporting)'),
			`Fixed (thanks ${link('a')} for reporting)`
		);
	});

	it('leaves a link written by hand as it is, and does not thank the author again', async () => {
		const summary = 'author: a\nFixed (thanks [@a](https://github.com/a "A"))';
		assert.equal(await firstLine(summary), 'Fixed (thanks [@a](https://github.com/a "A"))');
	});

	it('links a thanks that goes over two lines', async () => {
		const line = await releaseLine('Fixed (thanks @a and\n@b)');
		assert.match(line, /\(thanks \[@a\]\(https:\/\/github\.com\/a\) and\n {2}\[@b\]/);
	});

	it('does not link handles in the next paragraphs when a thanks is left open', async () => {
		const line = await releaseLine('Fixed (thanks\n\nUse @b in code (like this))');
		assert.doesNotMatch(line, /\[@b\]/);
	});

	it('does not link handles in code or emails', async () => {
		for (const summary of ['Fixed (thanks to `@layer` rules)', 'Fixed (thanks a@example.com)']) {
			assert.equal(await firstLine(summary), summary);
		}
	});

	it('does not link handles outside a thanks, and still thanks the author', async () => {
		assert.equal(
			await firstLine('author: a\nFollow-up to @a and `@a`'),
			`Follow-up to @a and \`@a\` (thanks ${link('a')})`
		);
	});

	// Known gaps, from review. Rare in changesets, so not handled yet.
	it.todo('links a handle after a link written by hand: (thanks [@a](…) and @b)');
	it.todo('does not link a handle in ``double backticks``');
	it.todo('does not link a scoped package: (thanks to @floating-ui/dom)');
	it.todo('does not link a thanks in code: `(thanks @a)`');
	it.todo('links the handles after nested parentheses: (thanks (again) @a)');
});

describe('the rest of the line', () => {
	it('links issue hints', async () => {
		assert.equal(
			await firstLine('Fixed (fix #123)'),
			'Fixed (fix [#123](https://github.com/digdir/designsystemet/issues/123))'
		);
	});

	it('indents the lines after the first under the list item', async () => {
		assert.equal(
			await releaseLine('author: a\n**Button**: Fixed.\n\nMore about it.'),
			`\n- **Button**: Fixed. (thanks ${link('a')})\n  \n  More about it.`
		);
	});
});
