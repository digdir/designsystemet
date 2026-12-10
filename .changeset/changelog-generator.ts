import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { parseEnv } from 'node:util';
import type { ChangelogFunctions } from '@changesets/types';
import { getCommitInfo, getPullRequestInfo } from '@changesets/get-github-info';

/** `.env` in the folder it runs from, which `@changesets/get-github-info` also reads */
const envFile = (() => {
	try {
		return parseEnv(readFileSync(path.resolve(process.cwd(), '.env'), 'utf8'));
	} catch {
		return {};
	}
})();
/** Like in `@changesets/get-github-info`: from the environment, or else from `.env` */
const env = (name: string): string | undefined => process.env[name] || envFile[name];

const GITHUB_SERVER_URL = env('GITHUB_SERVER_URL') || 'https://github.com';
const GITHUB_API_URL = env('GITHUB_API_URL') || 'https://api.github.com';
const GITHUB_TOKEN = env('GITHUB_TOKEN');

// From 4 characters, the shortest abbreviation git accepts
const SHA = /^[0-9a-f]{4,40}$/i;

/** The subject of a commit, or undefined when it is not in this clone */
const commitSubject = (commit: string): string | undefined => {
	// Only a SHA, so it is never read as a git option
	if (!SHA.test(commit)) return undefined;
	try {
		// `^{commit}` and `--`, so it is never read as a branch or a file path
		return execFileSync('git', ['log', '-1', '--format=%s', `${commit}^{commit}`, '--'], {
			encoding: 'utf8',
			stdio: ['ignore', 'pipe', 'ignore']
		}).trim();
	} catch {
		return undefined;
	}
};

/** Per pull request, as the release line of a changeset is made once for each of its packages */
const pullRequestChecks = new Map<string, Promise<boolean>>();

/**
 * Whether a number is a pull request in the repo, and not an issue. Asked through the REST API,
 * as `getPullRequestInfo` throws for an issue, and also fails the other lookups it is batched with.
 *
 * Throws when GitHub can't answer, e.g. when rate limited, like the lookups in
 * `@changesets/get-github-info` do, instead of linking the wrong pull request.
 */
const isPullRequest = (repo: string, pull: number): Promise<boolean> => {
	const key = `${repo}#${pull}`;
	let check = pullRequestChecks.get(key);
	if (!check) {
		check = (async () => {
			const response = await fetch(`${GITHUB_API_URL}/repos/${repo}/pulls/${pull}`, {
				headers: {
					Accept: 'application/vnd.github+json',
					...(GITHUB_TOKEN && { Authorization: `Bearer ${GITHUB_TOKEN}` })
				},
				// A stalled connection stops the release with this pull request named, not at the job's timeout
				signal: AbortSignal.timeout(30_000)
			});
			if (!response.ok && response.status !== 404) {
				// The start of the body, as it can be a whole HTML error page
				const body = (await response.text()).slice(0, 200);
				throw new Error(`${response.status} ${body}`);
			}
			// Only the status is needed
			await response.body?.cancel();
			return response.ok;
		})().catch((error: unknown) => {
			// The reason in the message, as changesets only prints the message
			const reason = error instanceof Error ? error.message : String(error);
			throw new Error(`Could not check if #${pull} is a pull request: ${reason}`, { cause: error });
		});
		pullRequestChecks.set(key, check);
	}
	return check;
};

/** Per commit, as the release line of a changeset is made once for each of its packages */
const pullsFromCommitSubjects = new Map<string, Promise<number | undefined>>();

/**
 * The pull request a commit came from, from the `(#1234)` that a squash merge adds to the end of
 * its subject, e.g. `fix(Pagination): cleanup (#5581)`.
 *
 * GitHub only links a commit to the pull requests whose branch contains it. A branch that is
 * rebased onto main, like feat-v2, gets new commits with new SHAs, which GitHub links to the pull
 * request of that branch instead of the pull requests they came from.
 */
const pullFromCommitSubject = (repo: string, commit: string): Promise<number | undefined> => {
	const key = `${repo}@${commit}`;
	let pull = pullsFromCommitSubjects.get(key);
	if (!pull) {
		pull = (async () => {
			const match = /\(#(\d+)\)$/.exec(commitSubject(commit) ?? '');
			if (!match) return undefined;
			const number = Number(match[1]);
			return (await isPullRequest(repo, number)) ? number : undefined;
		})();
		pullsFromCommitSubjects.set(key, pull);
	}
	return pull;
};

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
				// Anything else stops the release, as GitHub fails all lookups sent with it
				if (SHA.test(commit)) commitFromSummary = commit;
				else console.warn(`Ignored "commit: ${commit}" in .changeset/${changeset.id}.md, as it is not a commit SHA`);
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
			// An issue or a missing number stops the release in `getPullRequestInfo`, see isPullRequest
			const pullFromSummary =
				prFromSummary !== undefined && (await isPullRequest(repo, prFromSummary))
					? prFromSummary
					: undefined;
			if (prFromSummary !== undefined && pullFromSummary === undefined) {
				console.warn(`Ignored "pr: ${prFromSummary}" in .changeset/${changeset.id}.md, as GitHub found no pull request with that number. If it is one, check that GITHUB_TOKEN can read the repo`);
			}
			if (pullFromSummary !== undefined) {
				const info = await getPullRequestInfo({
					repo,
					pull: pullFromSummary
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
				const pullFromSubject = await pullFromCommitSubject(repo, commitToFetchFrom);
				const pullInfo =
					pullFromSubject !== undefined
						? await getPullRequestInfo({ repo, pull: pullFromSubject })
						: undefined;
				// Without a pull request in the subject: the pull request GitHub links to the commit
				if (pullInfo) {
					return {
						pull: pullInfo.pull.markdownLink,
						commit: pullInfo.commit?.markdownLink,
						author: pullInfo.author
					};
				}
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
