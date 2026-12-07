import process from 'node:process';
import type { ChangelogFunctions } from '@changesets/types';
import { getCommitInfo, getPullRequestInfo } from '@changesets/get-github-info';

const GITHUB_SERVER_URL = process.env.GITHUB_SERVER_URL || 'https://github.com';

/**
 * GitHub logins of core maintainers. Their changelog entries, and those of
 * bots (renovate, dependabot, ...), are written without the
 * `(thanks @user)` author attribution.
 */
const SKIP_AUTHOR_LOGINS = new Set(
	['barsnes', 'mimarz', 'eirikbacker', 'mrosvik', 'unekinn', 'febakke', 'thunear']
);

type Author = { login: string; url?: string; markdownLink: string };

/**
 * The GraphQL API used by `@changesets/get-github-info` returns bot logins
 * without the `[bot]` suffix (e.g. `renovate`, not `renovate[bot]`), so also
 * detect bots by their profile URL, which is always `https://github.com/apps/<name>`.
 */
const isBot = (author: Author) =>
	author.login.endsWith('[bot]') || author.url?.includes('github.com/apps');

const getRepo = (options: Record<string, unknown> | null): string => {
	const repo = options?.repo;
	if (typeof repo !== 'string') {
		throw new Error(
			'Please provide a repo to this changelog generator like this:\n"changelog": ["./changelog-generator.ts", { "repo": "org/repo" }]'
		);
	}
	return repo;
};

const isSkippedAuthor = (author: Author) =>
	isBot(author) || SKIP_AUTHOR_LOGINS.has(author.login.toLowerCase());

const profileLink = (login: string) => `[@${login}](${GITHUB_SERVER_URL}/${login})`;

/** `(thanks @user)` written in a changeset by hand, e.g. `(thanks @a, @b)` */
const THANKS_HINT = /\(thanks [^)]*\)/gi;
const HANDLE = /(?<!\[)@([\w-]+)/g;

const changelogFunctions: ChangelogFunctions = {
	// All published packages are in one fixed group (see config.json), so they are
	// always released together with the same version. An "Updated dependencies"
	// entry would only ever list sibling packages at the version being released,
	// which documents nothing useful.
	getDependencyReleaseLine: async () => '',
	getReleaseLine: async (changeset, type, options) => {
		const repo = getRepo(options);
		let prFromSummary: number | undefined;
		let commitFromSummary: string | undefined;
		const usersFromSummary: string[] = [];

		const replacedChangelog = changeset.summary
			.replace(/^\s*(?:pr|pull|pull\s+request):\s*#?(\d+)/im, (_, pr) => {
				const num = Number(pr);
				if (!isNaN(num)) prFromSummary = num;
				return '';
			})
			.replace(/^\s*commit:\s*([^\s]+)/im, (_, commit) => {
				commitFromSummary = commit;
				return '';
			})
			.replace(/^\s*(?:author|user):\s*@?([^\s]+)/gim, (_, user) => {
				usersFromSummary.push(user);
				return '';
			})
			.trim();

		// People already thanked by hand are not thanked again
		const thankedInSummary = new Set(
			[...replacedChangelog.matchAll(THANKS_HINT)].flatMap((hint) =>
				[...hint[0].matchAll(HANDLE)].map((handle) => handle[1].toLowerCase())
			)
		);
		// (thanks @user) => (thanks [@user](https://github.com/user))
		const linkifyThanksHints = (line: string) =>
			line.replace(THANKS_HINT, (hint) => hint.replace(HANDLE, (_, login) => profileLink(login)));

		// add links to issue hints (fix #123) => (fix [#123](https://....))
		const linkifyIssueHints = (line: string) =>
			line.replace(/(?<=\( ?(?:fix|fixes|see) )(#\d+)(?= ?\))/g, (issueHash) => {
				return `[${issueHash}](https://github.com/${repo}/issues/${issueHash.substring(1)})`;
			});
		const [firstLine, ...futureLines] = replacedChangelog
			.split('\n')
			.map((l) => linkifyThanksHints(linkifyIssueHints(l.trimEnd())));

		const links = await (async () => {
			if (prFromSummary !== undefined) {
				const info = await getPullRequestInfo({
					repo,
					pull: prFromSummary
				});
				let commit = info?.commit?.markdownLink;
				if (commitFromSummary) {
					commit = `[\`${commitFromSummary.slice(
						0,
						7
					)}\`](https://github.com/${repo}/commit/${commitFromSummary})`;
				}
				return { pull: info?.pull.markdownLink, commit, author: info?.author };
			}
			const commitToFetchFrom = commitFromSummary || changeset.commit;
			if (commitToFetchFrom) {
				const info = await getCommitInfo({
					repo,
					commit: commitToFetchFrom
				});
				return {
					pull: info?.pull?.markdownLink,
					commit: info?.commit.markdownLink,
					author: info?.author
				};
			}
			return {
				commit: undefined,
				pull: undefined,
				author: undefined
			};
		})();

		// `author:`/`user:` hints in the changeset summary win over the PR/commit author
		const authors: Author[] = usersFromSummary.length
			? usersFromSummary.map((login) => ({ login, markdownLink: profileLink(login) }))
			: links.author
				? [links.author]
				: [];

		// only link PR or merge commit not both
		const suffix = links.pull ? ` (${links.pull})` : links.commit ? ` (${links.commit})` : '';
		// Before the link, as `(thanks @user)` is written by hand
		const thanked = authors.filter(
			(author) => !isSkippedAuthor(author) && !thankedInSummary.has(author.login.toLowerCase())
		);
		const thanks = thanked.length
			? ` (thanks ${new Intl.ListFormat('en').format(thanked.map((author) => author.markdownLink))})`
			: '';

		return `\n- ${firstLine}${thanks}${suffix}\n${futureLines.map((l) => `  ${l}`).join('\n')}`;
	}
};

export default changelogFunctions;
