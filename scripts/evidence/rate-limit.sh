# shellcheck shell=bash
# Shared by reproduce.sh and rerun.sh: what to tell a reader whose run hit GitHub's limit for
# anonymous API calls. Sourced, not run.

rate_limit_message() {
  cat <<'MESSAGE'
GitHub refused an anonymous request: its limit for calls without a token (60 an hour from one
IP address) is used up. Nothing is wrong with the release or with this run's results so far.
To go on, either:
  - wait up to an hour, until GitHub resets the limit, and run the same command again; or
  - pass a token from your environment, by the variable's name (never its value):
      --github-token-env GITHUB_TOKEN
    Any token that can read public repositories works. It goes only into the test container,
    as GITHUB_TOKEN, and is never written to a file or printed.
MESSAGE
}

# True when the file names GitHub's rate limit (the compiler download prints "403 rate limit exceeded").
is_rate_limited() {
  grep -qiE 'rate limit exceeded|API rate limit' "$1" 2>/dev/null
}
