#!/usr/bin/env bash
# Prints the version to release, or nothing. See Releases in the README.
set -euo pipefail
last=$(git describe --tags --abbrev=0 --match 'v[0-9]*' --exclude '*-*' 2>/dev/null || true)
[[ $last ]] || { echo 0.1.0; exit; }

bump=0
for commit in $(git rev-list --first-parent "$last..HEAD"); do
  labels=$(gh api "repos/$GITHUB_REPOSITORY/commits/$commit/pulls" --jq '.[].labels[].name')
  case $'\n'$labels$'\n' in
    *$'\nmajor\n'*) level=3 ;;
    *$'\nminor\n'*) level=2 ;;
    *$'\nno release\n'*) level=0 ;;
    *) level=1 ;;
  esac
  if ((level > bump)); then bump=$level; fi
done

IFS=. read -r major minor patch <<<"${last#v}"
case $bump in
  3) echo "$((major + 1)).0.0" ;;
  2) echo "$major.$((minor + 1)).0" ;;
  1) echo "$major.$minor.$((patch + 1))" ;;
esac
