#!/usr/bin/env bash
# Re-runs a compact-js release's tests from scratch and checks by itself that the results are
# the same as its published test evidence.
#
#   1. fetches the evidence bundle attached to the release (or uses --bundle) and checks its
#      sha256 against the release asset's digest (or --sha256), then its SHA256SUMS
#   2. clones the commit the bundle names
#   3. runs CI's test sequence on it in a clean, pinned container (rerun.sh)
#   4. compares the two (verify.mjs) and prints PASS or FAIL per item
#
# Needs git, curl, Docker and Node, and no token: the repository, its releases and npm are
# public. GitHub limits calls without a token to 60 an hour from one IP address; if a run hits
# that limit it stops and says so. --github-token-env NAME then passes the value of $NAME (by
# the variable's name, never its value) into the test container and into this script's one API
# call. It is never written to a file or printed.
#
# Usage: scripts/evidence/reproduce.sh <version> [--bundle <file>] [--sha256 <hex>] [--work <dir>]
#          [--github-token-env NAME]
# shellcheck source-path=SCRIPTDIR
set -euo pipefail

here=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
# shellcheck source=rate-limit.sh
. "${here}/rate-limit.sh"
repo=midnightntwrk/compact-js
usage='usage: reproduce.sh <version> [--bundle <file>] [--sha256 <hex>] [--work <dir>] [--github-token-env NAME]'
version=${1:?$usage}
shift
bundle='' expected='' work='' token_env=''
while [[ $# -gt 0 ]]; do
  case "$1" in
    --bundle) bundle=${2:?$usage}; shift 2 ;;
    --sha256) expected=${2:?$usage}; shift 2 ;;
    --work) work=${2:?$usage}; shift 2 ;;
    --github-token-env) token_env=${2:?$usage}; shift 2 ;;
    *) echo "reproduce.sh: unknown option $1" >&2; echo "$usage" >&2; exit 2 ;;
  esac
done
[[ "$version" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]] || { echo "reproduce.sh: ${version} is not a stable version" >&2; exit 2; }
token_args=()
if [[ -n "$token_env" ]]; then
  if [[ ! "$token_env" =~ ^[A-Za-z_][A-Za-z0-9_]*$ || -z "${!token_env:-}" ]]; then
    echo "reproduce.sh: --github-token-env needs the name of a set, non-empty environment variable" >&2
    exit 2
  fi
  token_args=(--github-token-env "$token_env")
fi
work=${work:-$(mktemp -d)}
mkdir -p "$work"
echo "reproduce.sh: working in ${work}"

# One GitHub API call; with a token, its header goes to curl on stdin, not on the command line.
api_get() {
  local out=$1 url=$2 code
  if [[ -n "$token_env" ]]; then
    code=$(printf 'Authorization: Bearer %s\n' "${!token_env}" | curl -sSL -H @- -o "$out" -w '%{http_code}' "$url")
  else
    code=$(curl -sSL -o "$out" -w '%{http_code}' "$url")
  fi
  if [[ "$code" == 403 || "$code" == 429 ]] && is_rate_limited "$out"; then
    echo "reproduce.sh: GitHub answered ${code} for ${url}." >&2
    rate_limit_message >&2
    exit 1
  fi
  if [[ "$code" != 200 ]]; then
    echo "reproduce.sh: GitHub answered ${code} for ${url}" >&2
    exit 1
  fi
}

name="test-evidence-v${version}.tar.gz"
if [[ -z "$bundle" ]]; then
  tag="@midnightntwrk/compact-js@${version}"
  enc=$(node -p 'encodeURIComponent(process.argv[1])' "$tag")
  bundle="${work}/${name}"
  curl -fsSL -o "$bundle" "https://github.com/${repo}/releases/download/${enc}/${name}"
  if [[ -z "$expected" ]]; then
    api_get "${work}/release.json" "https://api.github.com/repos/${repo}/releases/tags/${enc}"
    expected=$(node -e "const a=require(process.argv[1]).assets.find((x)=>x.name===process.argv[2]);console.log((a?.digest??'').replace(/^sha256:/,''))" "${work}/release.json" "$name")
  fi
fi

actual=$(sha256sum "$bundle" | cut -d' ' -f1)
if [[ -n "$expected" ]]; then
  if [[ "$actual" == "$expected" ]]; then echo "PASS  bundle sha256 ${actual}"
  else echo "FAIL  bundle sha256 ${actual}, expected ${expected}"; exit 1; fi
else
  echo "NOTE  bundle sha256 ${actual} (no published digest given, so not compared)"
fi

rm -rf "${work:?}/bundle" && mkdir -p "${work}/bundle"
tar -xzf "$bundle" -C "${work}/bundle"
if (cd "${work}/bundle" && sha256sum --quiet -c SHA256SUMS); then echo "PASS  SHA256SUMS inside the bundle"
else echo "FAIL  SHA256SUMS inside the bundle"; exit 1; fi

commit=$(node -e "console.log(require(process.argv[1]).run.headSha)" "${work}/bundle/manifest.json")
echo "reproduce.sh: release commit ${commit}"
rm -rf "${work:?}/source"
git clone --quiet "https://github.com/${repo}.git" "${work}/source"
git -C "${work}/source" -c advice.detachedHead=false checkout --quiet "$commit"

rm -rf "${work:?}/rerun"
"${here}/rerun.sh" "${token_args[@]}" "${work}/source" "${work}/rerun"

node "${here}/verify.mjs" --bundle "${work}/bundle" --rerun "${work}/rerun"
