#!/usr/bin/env bash
# The test sequence CI runs, in one place: `ci-base.yaml` calls each step from here, and
# `reproduce.sh` calls `all`, so the reproduce guide cannot drift from what CI ran.
#
# Run from the repository root.
#
#   run-tests.sh install                yarn install --immutable
#   run-tests.sh build [--force]        yarn build
#   run-tests.sh lint                   yarn lint
#   run-tests.sh test [--force]         yarn test (every package, every ledger era, type tests)
#   run-tests.sh test-scripts           yarn test-scripts
#   run-tests.sh package                yarn package && yarn check-packaging
#   run-tests.sh all [--force]          build, lint, test, test-scripts, package, in that order
#   run-tests.sh results <dir>          copy the result files to <dir>, at their repository paths
#   run-tests.sh tarballs <dir>         pack the packages (as CI does) and copy the tarballs to <dir>
#
# `--force` makes turbo run the tasks instead of replaying a cached result.
set -euo pipefail

here=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
step=${1:?usage: run-tests.sh <step> [--force] | results <dir> | tarballs <dir>}
shift
force=()
if [[ "${1:-}" == --force ]]; then force=(--force); shift; fi

# What CI's "Load environment variables" step exports; the compactc fetch reads it.
load_env() {
  set -a
  # shellcheck disable=SC1091
  . .github/env/global.env
  set +a
}

run_step() {
  case "$1" in
    install) yarn install --immutable ;;
    build) load_env && yarn build --cache-dir ./turbo "${force[@]}" ;;
    # `yarn lint` compiles the test contracts first, which fetches compactc.
    lint) load_env && yarn lint ;;
    # `--continue`: without it turbo stops at the first failing package, and the packages after it
    # never run or report.
    test) load_env && yarn test --concurrency 1 --cache-dir ./turbo --continue=dependencies-successful "${force[@]}" ;;
    test-scripts) yarn test-scripts ;;
    package) yarn package && yarn check-packaging ;;
    *) echo "run-tests.sh: unknown step '$1'" >&2; return 2 ;;
  esac
}

case "$step" in
  all)
    for s in build lint test test-scripts package; do
      echo "=== run-tests.sh ${s}"
      run_step "$s"
    done
    ;;
  results)
    out=${1:?usage: run-tests.sh results <dir>}
    # The list of result files lives in groups.mjs only; a release made before a group existed
    # is not asked for it (expectedGroups).
    node --input-type=module -e "
      import { expectedGroups } from '${here}/groups.mjs';
      for (const g of expectedGroups('.')) console.log(g.junit);
    " | while read -r file; do
      if [[ -f "$file" ]]; then
        mkdir -p "${out}/$(dirname "$file")"
        cp "$file" "${out}/${file}"
      else
        echo "run-tests.sh: no result file ${file}" >&2
      fi
    done
    ;;
  tarballs)
    out=${1:?usage: run-tests.sh tarballs <dir>}
    # Packed again, as CI's create-package-artifacts action does: after `check-packaging`
    # (`attw --pack` packs and cleans up the same file name) no tarball is left in dist/.
    yarn package
    mkdir -p "$out"
    find compact-js*/dist -maxdepth 1 -name '*.tgz' -exec cp {} "$out"/ \;
    ;;
  *) run_step "$step" ;;
esac
