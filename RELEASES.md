# Release

We currently use [changesets](https://github.com/changesets/changesets) and [Changeset bot](https://github.com/apps/changeset-bot) for tracking changes, generating changelogs, and publishing releases.

## Publishing a new package version

_**Make sure there are no changesets for `private: true` or ignored packages/apps, as this will break changesets publish.**_
Otherwise you will get an `Error: Validation Failed: {"resource":"PullRequest","code":"custom","message":"No commits between main and changeset-release/main"}` error in the GitHub action.

1. Once a changeset is in `main`, the [Release workflow](https://github.com/digdir/designsystemet/actions/workflows/release.yml) picks up the changesets (inside `.changeset/`) and opens a PR with bumped versions and changelogs.

   The PR also adds the new version to [`changelog.json`](changelog.json), where each change is listed once with the packages it affects. The GitHub release and the changelog page on www (`/en/changelog`) are built from it, so edit the version there:
   - If two entries describe the same change, for example one for code and one for Figma, merge them into one, with the packages of both.
   - To introduce the release, write notes in markdown in the version's `notes` field, without headings.

   Make the edits in the release PR right before you merge it. The Release workflow makes the PR again each time something is merged to `main`, and that removes edits made to it. The description of the PR is not updated when you edit the file, so it keeps showing the changes as they were. The GitHub release and www use the file. Versions already in `changelog.json` on `main` are not rebuilt, so edits there are kept. The page on www reads `changelog.json`, so edits reach it the next time www is deployed, but the GitHub release is only made once, when the version is published.

2. Approve and merge the PR.

3. The Release workflow will now publish the new package versions to npm and create a [GitHub release](https://github.com/digdir/designsystemet/releases), with the version's changes from `changelog.json` as its notes. After the packages have been published, new versions of `www`, `themebuilder` and `storybook` will be published.

4. Verify that the new version is available on [npm](https://www.npmjs.com/package/@digdir/designsystemet) (under the `latest` tag) and on [GitHub releases](https://github.com/digdir/designsystemet/releases).

## Publishing snapshots

When working on new changes, you can publish a snapshot of your branch to npm for testing downstream.

1. Make sure your branch has at least one changeset. Snapshots are versioned from changesets, so nothing is published without one.

2. Manually trigger the [Release workflow](https://github.com/digdir/designsystemet/actions/workflows/release.yml): select your branch under "Use workflow from", keep "Create snapshot release" checked, and choose the npm tag `test` (default) or `next`.

3. The packages are published under the chosen tag, versioned from the branch's changesets. The version format is set by `snapshot` in `.changeset/config.json`. If the branch has an open PR, the workflow comments the published versions on it. Install with, for example, `npm install @digdir/designsystemet-react@test`.

## Patching older versions

Backporting a fix to an earlier version is rarely necessary and should generally be avoided. However, if required, the following steps outline how to proceed.

### Backporting

Say we have released `1.1.0` and `2.0.0` on `main`, and we want to backport a patch to 1.1.x.

1. Fetch the latest tags: `git fetch --tags`

2. Create a branch for the backport from the target version's tag. For clarity, name the branch after the tagged version in the form `backport/major.minor.x`:

   ```sh
   git switch -c backport/1.1.x v1.1.0
   ```

3. Apply your changes by making new commits or cherry-picking commits from `main`. If you changed versioned code (the published packages):
   1. Generate a changeset: `pnpm changeset`
   2. Verify that the changeset is a patch bump.

4. Push: `git push origin backport/1.1.x`

5. Release or deploy your changes:
   - **If you changed versioned code:** Trigger the [Release workflow](https://github.com/digdir/designsystemet/actions/workflows/release.yml) manually on your branch (`backport/1.1.x` in this example) with "Create snapshot release" unchecked, both to open the release PR and again after merging it to publish. This also deploys `www`, `themebuilder` and `storybook`.
   - **If you only changed unversioned code:** Skip the release and deploy only what you changed. Trigger [Deploy www](https://github.com/digdir/designsystemet/actions/workflows/deploy-www.yml), [Deploy themebuilder](https://github.com/digdir/designsystemet/actions/workflows/deploy-themebuilder.yml) or [Deploy storybook](https://github.com/digdir/designsystemet/actions/workflows/deploy-storybook.yml) manually on your branch with the environment set to `production`.

6. Continue making patches if needed. You can keep working on the branch if you need to make new patches to 1.1.x.

### Should I merge the backport into main?

It depends. Changes to parts that are not versioned, such as blog posts or patterns, may also be needed on `main`, so review whether they should be merged.

Fixes to versioned code are usually not merged, because they are meant for older versions and might be incompatible with `main` (which may already have breaking changes). Instead:

- Ensure the original fix exists in `main` before backporting.
- If `main` is missing the fix, apply it separately in a way that aligns with the new changes.
