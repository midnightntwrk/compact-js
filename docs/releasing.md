# Releasing

Versions, changelogs and GitHub Releases all come from
[Changesets](https://github.com/changesets/changesets). **CD** (`.github/workflows/cd.yaml`)
runs on every push to `main`:

- it opens or updates the **Version Packages** pull request from whatever changesets are
  pending;
- and it publishes when `main`'s version is one npm has never seen — which is exactly what
  merging that pull request produces.

So the release is cut by *merging a pull request*, not by dispatching a workflow.

CD asks the registry rather than reading the push event. That means an unrelated merge is
never mistaken for a release, and a publish that failed half-way is finished by pushing
again rather than being stuck.

## 1. Describe the change (every PR)

```bash
yarn changeset
```

Pick the semver bump, write the summary a consumer will read, and commit the generated
`.changeset/*.md` file with your change.

`check-changeset.yml` enforces one rule: **a PR that changes a published package needs a
changeset.** A PR touching only docs, CI, `scripts/` or the repository root passes without
one. When a package did change but nothing changes for consumers — a test, a comment —
record that with `yarn changeset --empty`.

The summary is the release note: it is what appears under **Minor Changes** / **Major
Changes** in the package CHANGELOG and in the body of the GitHub Release. Write it for
someone upgrading, not for the reviewer.

The three packages are a `fixed` group, so they always publish at the same version — a bump
to any of them bumps all three, at the largest bump any of them asked for.

That last clause is where the bump you write can turn into a larger one than you expect.
`compact-js-node` declares `compact-js` as a **peerDependency**, and Changesets bumps a peer
dependent by a *major* when its dependency takes anything above a patch — a changed peer
range is breaking for whoever is satisfying it. Left alone, a `minor` on `compact-js` would
make `compact-js-node` major, and the `fixed` group would carry both the other packages to
the same major. `.changeset/config.json` therefore sets

```json
"___experimentalUnsafeOptions_WILL_CHANGE_IN_PATCH": { "onlyUpdatePeerDependentsWhenOutOfRange": true }
```

which restricts that major to the case where it is true: the peer range is `workspace:^`,
so a minor stays inside it and only a real major leaves it. The option name is Changesets'
own, and unflattering, but it is the documented way to express this. Verify a surprising
bump against the Version Packages PR rather than against the changeset alone.

## 2. Merge the Version Packages PR

CD keeps that PR up to date. It runs `yarn release:prepare`, which is
`changeset version` plus a lockfile refresh — bumping every workspace `package.json`,
writing each package's `CHANGELOG.md` and deleting the changesets it consumed.

Review it like any other PR. Edits to the CHANGELOG entries land in the published Release
body, so this is where release-note wording gets fixed.

## 3. Approve the publish

Merging that PR bumps `main` to a version npm has never seen, which is the signal CD
publishes on. It runs CI, then waits on the **`npm-publish-stable`** environment. The
publish ships the `dist/` directories that CI job built for the same commit rather than
rebuilding them, so what reaches npm is what the tests ran against. Approve it and
`changeset publish`:

- publishes each package **to npmjs** under `@midnightntwrk`, skipping any version already
  on the registry, so a re-run is a no-op rather than a failure;
- pushes a `@midnightntwrk/<package>@<version>` tag per package;
- creates one GitHub Release per package, with the body taken from its `CHANGELOG.md`.
  A version carrying a prerelease part is flagged as a prerelease, so an `rc` never
  becomes the repository's "Latest" release.

CD then adds one aggregate **`compact-js-v<version>`** tag and a matching GitHub Release.
The three packages are a `fixed` group and always share a version, so this is the release
as a whole — the form the QA test evidence and the component release note cite, and the
one to link when a single URL is wanted. It is in addition to the per-package tags and
Releases, not instead of them. Its body is the same `compact-js/CHANGELOG.md` section, and
re-running leaves the tag in place and refreshes the notes.

The npm dist-tag follows the version: a plain `3.0.3` publishes under `latest`, and while
pre mode is on, `3.0.3-rc.1` publishes under `rc`. One exception matters while the
`@midnightntwrk` names are still new: a package npm has never seen takes `latest` on its
**first** publish whatever the version, and Changesets agrees with it — a package it finds
no regular release for is published to `latest` even in pre mode. Nothing downstream can
repair that, because OIDC cannot move a dist-tag, so CD refuses to publish a prerelease
under a name that has no stable version on npm rather than reporting it afterwards.

## 4. QA test evidence (stable releases only)

**Every CI run checks its own test results** (`scripts/evidence/check-results.mjs`), against the
list of test groups in `scripts/evidence/groups.mjs`:

- **A run that does not publish** (pull requests, pushes, the nightly run) is strict: every
  listed group needs a readable result file with at least one test and no failure, and a result
  file the list does not name fails too. If you add, rename or remove a test group (a new ledger
  era, for example), update `EXPECTED_GROUPS` in the same pull request. A group that only newer
  releases have (ledger era 10, for example) names the package script that runs it in `when`: a
  release whose source lacks that script is not asked for the group, so the evidence and the
  re-run of an older release still pass. These runs may replay turbo's cache, so there is no
  cache rule here.
- **A run that will publish** (stable, rc and canary) has a gate before Publish. It blocks when a
  group did not run, when something failed, or when a test task replayed a cached turbo result.
  When a group's result file is missing or unreadable but the test output shows the group ran,
  with totals and no failure, it only warns: the evidence then counts that group from the log and
  says so on the page. It is an automatic gate with no human wait; if it blocks, the CI job fails
  and Publish, which needs it, does not run. There is no manual way to publish a stable release,
  so the recovery is to fix forward: merge the fix to `main`, and the next push runs CD again,
  which publishes because the version is still not on npm. A fix that changes a published
  package needs a changeset, and CD publishes nothing while a changeset is pending, so then the
  publish happens when the refreshed Version Packages pull request is merged.

After Publish, CD's **Test evidence** job builds the QA test evidence of the release from the
same run, with no manual step. A release candidate or a canary gets none.

1. It collects, from the GitHub API and npm only: the result file of every test group (the
   `Test results compact-js` artifact), the test job's log as the API returns it, the three
   tarballs CI packed, the coverage report, each package's npm entry and provenance, and the
   compactc release the build fetched.
2. It checks them, and the job fails on any problem: a missing test group, a failed test,
   result files that disagree with the log, a test task turbo replayed from its cache, a tarball
   that is not what npm serves, npm provenance that names another run, a version npm still does
   not list after 30 minutes, or anything that looks like a token.
3. It packs `test-evidence-v<version>.tar.gz` and its summary page `test-evidence-v<version>.md`
   and attaches both to the three `@midnightntwrk/<package>@<version>` Releases. Release assets do
   not expire. Under its results table, the page's "Where the results are" block links the bundle
   with two digests and says which file in the bundle holds each row: the sha256 of the
   `.tar.gz` (to check a download) and its content sha256, the sha256 of the uncompressed archive.
   The page also says who built the evidence; the bundle itself does not, and its archive depends
   on nothing about the machine (fixed modes, owner, times and order), so the same run always gives
   the same content sha256. The `.tar.gz` around it is byte-identical too when built with the same
   Node.js build (CI pins it in `.nvmrc`); zlib does not promise that across versions.
4. It opens a pull request from `qa/evidence-<version>` that adds
   `qa/tests/evidence/<version>/README.md` — the same page, with the sign-off line
   `**QA sign-off:** ⏳ Awaiting QA` — and asks `mn-qa` for a review.

The job runs outside the `npm-publish-stable` environment, with no `id-token` and no npm token,
so it can never publish. If it fails, the run is red but nothing Publish did is changed: fix the
cause and use **Re-run failed jobs**. Do not use *Re-run all jobs* — `assess` then finds the
version on npm and skips the evidence. A re-run gives the same bundle content (the same content
sha256) and replaces the assets under the same names.

### QA's step

Read the README in the pull request: the status line at the top, the counts per package and
ledger era, "Where the results are", the tarball and provenance checks, and "What is not tested".
The bundle on the Release holds every file the page names. Then change the sign-off line to
exactly one of:

```markdown
**QA sign-off:** ✅ Approved
**QA sign-off:** ❌ Not approved — <reason>
```

and merge. A `❌` is merged as it is, because the record must exist — unless the evidence is
reworked in the same pull request until it can be approved. `qa-signoff-check` fails while the
line says `⏳ Awaiting QA`, when it is in neither form, and when the bundle sha256 the README
names is not the digest of the asset on the Releases. Once merged, `link-evidence` adds one
line to each of the three release notes, pointing at the package's section of the README at the
merge commit. It changes nothing else in a release note, and refuses a README that still awaits
QA. `qa-signoff-check` is advisory: it is not a required check, so a pull request that still
says `⏳ Awaiting QA` can be merged by someone with write access; `link-evidence` then refuses
to link it.

Evidence that QA signed is never replaced by accident: if `main` already has a signed README for
the version, a run with the same bundle content uploads nothing, and a run with different content
stops.

### Regenerating evidence

For a stable release that is already on npm — one made before this flow existed, or one whose
evidence must be made again — dispatch **Test evidence (backfill)**
(`evidence-backfill.yaml`) with the id of the CD run that published it, the version, and the
mode: `full` if that run uploaded `Test results compact-js`, `old-run` if it did not (the page
then counts the groups from the log and says so). It refuses a version npm does not list, or
whose provenance names another run. To replace evidence QA already signed, tick
`replace-signed-evidence`; the new pull request says that it replaces signed evidence, and QA
signs again.

### Reproducing a release's results

```bash
scripts/evidence/reproduce.sh <version>
```

Needs Docker, git, curl and Node, and no token. GitHub limits calls without a token to 60 an
hour from one IP address; a run that hits the limit stops and says so: wait up to an hour, or
add `--github-token-env GITHUB_TOKEN` to pass that variable (by name, never its value) into the
test container only. It checks the bundle against the Release's
asset digest, clones the release commit, runs the same test sequence as CI
(`scripts/evidence/run-tests.sh`, which `ci-base.yaml` calls step by step) with turbo `--force`
in a container pinned by digest to the Node version in `.nvmrc`
(`scripts/evidence/node-images.txt`), and prints PASS or FAIL for: the same tests and statuses
(the same counts per group, for an old-run bundle, which has no test names), and tarballs
byte-identical to npm. Some tests use random ledger sample values, so inputs differ between
runs; durations, timestamps and coverage decimals are not compared. Each summary page ends with
the same command as a block to paste, always at a pinned commit: clone, check out the release
commit (or, for a release older than these scripts, the commit of the scripts that built the
page; the script then checks out the release commit itself), run `reproduce.sh`.

### The dry-run job

**Test evidence (dry run)** runs on pull requests that change the evidence scripts, the action
or the workflows that use them. It collects, checks and packs the evidence of the latest stable
release and keeps it as a workflow artifact; it uploads nothing and opens no pull request. When
that release's artifacts have expired, it runs on the checked-in fixture
(`scripts/evidence/fixture/`, made-up data) and says so on the run page.

## How publishing is authenticated

CD publishes to npmjs with **Trusted Publishing**: GitHub mints a short-lived OIDC token
and npm exchanges it for publish rights. There is no npm *publish* token anywhere in the
workflow, and each package gets a SLSA provenance attestation.

That means three things have to agree exactly, or the exchange fails:

| | |
| --- | --- |
| Repository | `midnightntwrk/compact-js` |
| Workflow filename | `cd.yaml` |
| Environment | `npm-publish-stable` |

A mismatch fails with `403 OIDC token exchange failed`; a missing or expired publisher
config fails with `404`. One further trap: `setup-node` with a `registry-url` **always**
writes an `_authToken=${NODE_AUTH_TOKEN}` line into `~/.npmrc`, so the rule is not to keep
that line out of the file but to keep a **real token out of `NODE_AUTH_TOKEN`** — one in
the environment shadows OIDC. Trusted Publishing also needs npm ≥ 11.5.1, which the Node
pinned in `.nvmrc` already bundles.

Installing is separate and needs no token: every dependency, upstream `@midnight-ntwrk`
ones included, resolves anonymously from npmjs
([#56](https://github.com/midnightntwrk/compact-js/issues/56)).

Naming an `environment:` is not by itself a human gate: GitHub creates a missing
environment on first use with **no** protection rules, so configuring the Trusted
Publishers before the environment exists would let the next push publish unreviewed. The
publish job's first step therefore refuses to run unless `npm-publish-stable` has required
reviewers.

## Two prerelease channels

They differ in what the version is *on the way to*.

| | rc | canary |
| --- | --- | --- |
| Version | `5.0.0-rc.0` — becomes `5.0.0` | `0.0.0-canary-<sha>` — becomes nothing |
| dist-tag | `rc` | `canary`, or whatever was dispatched |
| Changelog, tags, Releases | yes, as for a stable release | none |
| Cut by | merging a Version Packages PR | dispatching CD on a branch |
| Afterwards | graduated to the stable version | discarded |

Neither is reachable from a stable range, so a consumer on `^4.0.0` resolves to neither.

### Release candidates

```bash
yarn changeset pre enter rc   # in its own PR
```

While pre mode is on, every Version Packages PR yields `X.Y.Z-rc.N` and CD publishes it
under the `rc` dist-tag, leaving `latest` where it is. Graduate the line with
`yarn changeset pre exit` in its own PR; the next Version Packages PR then carries the
stable version, which is built from *every* changeset the line accumulated — pre mode keeps
the changeset files rather than consuming them, and `pre.json` records which have been
applied so far. That is also how CD tells an rc that is ready to publish from one that is
still waiting on a version bump.

### Canaries

Dispatch **CD** from the branch, with a dist-tag (`canary` by default):

```bash
gh workflow run cd.yaml --ref my-branch -f dist-tag=canary
```

That builds and tests the branch as `0.0.0-<tag>-<commit sha>` and publishes it under that
dist-tag. The `0.0.0` base is deliberate: it keeps a canary out of every range, which is
also why a canary is never promoted — the change lands on `main` and is released normally.
Install one by exact version, or by tag:

```bash
npm install @midnightntwrk/compact-js@canary
```

A canary needs a pending changeset to version, and it goes through the same
`npm-publish-stable` reviewer gate as a release, because it reaches the same registry. It
writes no changelog entry, no git tag and no GitHub Release.

## Notes

- A package's `CHANGELOG.md` is written by the first `changeset version` that bumps it.
  `CHANGELOG.md` at the repository root is frozen history from the pre-Changesets flow.
- CD *releases* only from `main`. Maintenance releases from a `release/compact-js/*` branch
  are not supported; a 2.x patch would otherwise be able to take the `latest` dist-tag. A
  canary is the one thing CD will publish from another branch, and it is version-fenced out
  of `latest` rather than trusted not to take it.
- The canary jobs live in `cd.yaml` rather than a workflow of their own because npm binds a
  Trusted Publisher to a workflow **filename** — a `canary.yaml` would need three more
  publisher entries before it could publish at all.
- The packages are `@midnightntwrk/*`. They were `@midnight-ntwrk/*` up to and including
  `3.0.2`, which is where that scope stops: those versions stay on npmjs as history, are
  deprecated in favour of the new names, and receive no further releases.
- **We do not mirror to the old scope**, which is where this differs from midnight-wallet —
  its `cd.yml` still runs `publish-alias.mjs` after every publish because it kept both
  scopes live. We are retiring the dashed scope instead, so there is no alias step to port.
