import process from 'node:process';
import type { ChangelogFunctions } from '@changesets/types';
import { getCommitInfo, getPullRequestInfo } from '@changesets/get-github-info';

const GITHUB_SERVER_URL = process.env.GITHUB_SERVER_URL || 'https://github.com';
const GITHUB_API_URL = process.env.GITHUB_API_URL || 'https://api.github.com';

/**
 * GitHub logins of core maintainers. Their changelog entries, and those of
 * bots (renovate, dependabot, ...), are written without the trailing
 * `by @user` author attribution.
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

const firstContributionCache = new Map<string, Promise<boolean>>();

/**
 * Checks if this is the author's first merged PR in the repo, by counting
 * their merged PRs via the GitHub search API. At changelog-generation time the
 * released PR is already merged, so a count of 1 means it was their first.
 * Fails open to `false` so a missing token or API hiccup never breaks a release.
 */
const isFirstContribution = (repo: string, author: Author): Promise<boolean> => {
	const { login } = author;
	let result = firstContributionCache.get(login);
	if (!result) {
		result = (async () => {
			if (isBot(author)) return false;

			const query = encodeURIComponent(`repo:${repo} type:pr is:merged author:${login}`);
			const response = await fetch(`${GITHUB_API_URL}/search/issues?q=${query}&per_page=1`, {
				headers: {
					Accept: 'application/vnd.github+json',
					...(process.env.GITHUB_TOKEN
						? { Authorization: `Token ${process.env.GITHUB_TOKEN}` }
						: {})
				}
			});
			if (!response.ok) return false;

			const data = (await response.json()) as { total_count?: number };
			return (data.total_count ?? 0) <= 1;
		})().catch(() => false);
		firstContributionCache.set(login, result);
	}
	return result;
};

/**
 * The changeset that thanks each first-time contributor, so they are thanked once per release.
 * By changeset, not by line: a changeset in several packages gets the same line in each, and
 * group-changelogs.ts lists it once. Which of their changesets it is depends on the order the
 * lines are written in.
 */
const thankedIn = new Map<string, string>();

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

		// add links to issue hints (fix #123) => (fix [#123](https://....))
		const linkifyIssueHints = (line: string) =>
			line.replace(/(?<=\( ?(?:fix|fixes|see) )(#\d+)(?= ?\))/g, (issueHash) => {
				return `[${issueHash}](https://github.com/${repo}/issues/${issueHash.substring(1)})`;
			});
		const [firstLine, ...futureLines] = replacedChangelog
			.split('\n')
			.map((l) => linkifyIssueHints(l.trimEnd()));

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
			? usersFromSummary.map((login) => ({
					login,
					markdownLink: `[@${login}](${GITHUB_SERVER_URL}/${login})`
				}))
			: links.author
				? [links.author]
				: [];

		// only link PR or merge commit not both
		const suffix = links.pull ? ` (${links.pull})` : links.commit ? ` (${links.commit})` : '';
		const creditedAuthors = authors.filter((author) => !isSkippedAuthor(author));
		const authorSuffix = creditedAuthors.length
			? ` by ${creditedAuthors.map((author) => author.markdownLink).join(', ')}`
			: '';

		// On the line of the change, so it is clear which change it is for
		const firstTimers = (
			await Promise.all(
				authors.map(async (author) => ((await isFirstContribution(repo, author)) ? author : null))
			)
		)
			.filter((author) => author !== null)
			.filter((author) => {
				const login = author.login.toLowerCase();
				if (!thankedIn.has(login)) thankedIn.set(login, changeset.id);
				return thankedIn.get(login) === changeset.id;
			});
		// Without the names when they are exactly the authors in `by @user` just before it
		const namesInBy =
			firstTimers.length === creditedAuthors.length &&
			firstTimers.every((author) => creditedAuthors.includes(author));
		const names = namesInBy
			? ''
			: ` ${new Intl.ListFormat('en').format(firstTimers.map((author) => author.markdownLink))}`;
		const thanksSuffix = firstTimers.length
			? ` - Thanks${names} for their first contribution${firstTimers.length > 1 ? 's' : ''}! 🎉`
			: '';

		return `\n- ${firstLine}${suffix}${authorSuffix}${thanksSuffix}\n${futureLines.map((l) => `  ${l}`).join('\n')}`;
	}
};

export default changelogFunctions;
