#!/usr/bin/env bash
# Runs the CI test sequence on a source tree in a clean container, and writes what verify.mjs
# compares:
#
#   <out>/test.log     everything the sequence printed
#   <out>/results/     the result files, at their repository paths
#   <out>/packages/    the tarballs it packed
#
# The test sequence is this directory's run-tests.sh, mounted into the container, so an older
# release commit is tested exactly as today's CI would test it.
#
# The container gets no token and no variable from this shell, unless asked with
# --github-token-env NAME: then the value of $NAME, and only that, goes in as GITHUB_TOKEN (for
# GitHub's limit on anonymous calls). It is passed through the environment, never on a command
# line, and never written to a file or printed.
#
# Usage: scripts/evidence/rerun.sh [--github-token-env NAME] <source tree> <out dir>
# shellcheck source-path=SCRIPTDIR
set -euo pipefail

here=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
# shellcheck source=rate-limit.sh
. "${here}/rate-limit.sh"
usage='usage: rerun.sh [--github-token-env NAME] <source tree> <out dir>'

token_env=''
positional=()
while [[ $# -gt 0 ]]; do
  case "$1" in
    --github-token-env)
      token_env=${2:?$usage}
      shift 2
      ;;
    -*)
      echo "rerun.sh: unknown option $1" >&2
      echo "$usage" >&2
      exit 2
      ;;
    *)
      positional+=("$1")
      shift
      ;;
  esac
done
if [[ ${#positional[@]} -ne 2 ]]; then
  echo "$usage" >&2
  exit 2
fi

docker_env=()
if [[ -n "$token_env" ]]; then
  if [[ ! "$token_env" =~ ^[A-Za-z_][A-Za-z0-9_]*$ ]]; then
    echo "rerun.sh: --github-token-env takes the name of an environment variable, not '${token_env}'" >&2
    exit 2
  fi
  if [[ -z "${!token_env:-}" ]]; then
    echo "rerun.sh: --github-token-env ${token_env}: that variable is not set or is empty" >&2
    exit 2
  fi
  # `docker run -e NAME` (no `=value`) takes the value from this environment, so it never
  # appears in a process listing.
  export GITHUB_TOKEN="${!token_env}"
  docker_env=(-e GITHUB_TOKEN -e EVIDENCE_TOKEN_OPT_IN=1)
  echo "rerun.sh: passing \$${token_env} into the container as GITHUB_TOKEN, as asked"
fi

tree=$(cd "${positional[0]}" && pwd)
out=${positional[1]}
mkdir -p "$out"
out=$(cd "$out" && pwd)

nvmrc=$(tr -d '[:space:]' < "${tree}/.nvmrc")
image=$(awk -v v="$nvmrc" '$1 == v { print $2 }' "${here}/node-images.txt")
if [[ -z "$image" ]]; then
  echo "rerun.sh: no pinned image for Node ${nvmrc} in node-images.txt" >&2
  exit 1
fi
echo "rerun.sh: Node ${nvmrc} -> ${image}"

set +e
docker run --rm \
  --user "$(id -u):$(id -g)" \
  -e HOME=/tmp/home \
  "${docker_env[@]}" \
  -v "${tree}:/src:ro" \
  -v "${here}:/evidence:ro" \
  -v "${out}:/out" \
  "$image" \
  bash -c '
    set -euo pipefail
    mkdir -p /tmp/home /tmp/bin /tmp/work
    tar -C /src --exclude=./node_modules -cf - . | tar -C /tmp/work -xf -
    cd /tmp/work
    corepack enable --install-directory /tmp/bin
    export PATH=/tmp/bin:$PATH
    # Without the opt-in, no token at all may reach the container; with it, only GITHUB_TOKEN.
    tokens="GITHUB_TOKEN|GH_TOKEN|NPM_TOKEN|NODE_AUTH_TOKEN"
    if [[ "${EVIDENCE_TOKEN_OPT_IN:-}" == 1 ]]; then tokens="GH_TOKEN|NPM_TOKEN|NODE_AUTH_TOKEN"; fi
    if env | grep -qiE "^(${tokens})="; then
      echo "rerun.sh: a token reached the container" >&2
      exit 1
    fi
    {
      # The same header lines a GitHub runner log carries, so the summary can read them.
      echo "Image: '"${image}"'"
      echo "Version: '"${nvmrc}"'"
      echo "node: $(node --version)"
      echo "npm: $(npm --version)"
      echo "yarn: $(cd /tmp/work && yarn --version)"
      echo "=== run-tests.sh install"
      bash /evidence/run-tests.sh install
      bash /evidence/run-tests.sh all --force
    } 2>&1 | tee /out/test.log
    bash /evidence/run-tests.sh results /out/results
    bash /evidence/run-tests.sh tarballs /out/packages
  '
status=$?
set -e
if [[ $status -ne 0 ]] && is_rate_limited "${out}/test.log"; then
  echo >&2
  echo "rerun.sh: the test run stopped at a GitHub download." >&2
  rate_limit_message >&2
fi
exit $status
