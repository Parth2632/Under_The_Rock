#!/usr/bin/env bash
# Stops when a run changed something it may not: a proven story, or the list of today or a past day. A coming day may change, because major news goes first.
# Every story that was on a coming day must still be on one. Run: bash scripts/only-coming-days.sh <today>
set -eu
today=$1
for file in $(git diff --name-only -- public/tales maker/facts); do
  day=$(basename "$file" .json)
  if [[ $file != public/tales/* || ! -f $file || ! $day > $today ]]; then echo "$file may not change"; exit 1; fi
  for story in $(git show "HEAD:$file" | tr -d ' \n\r' | sed -E 's/.*"stories":\[([^]]*)\].*/\1/' | tr -d '"' | tr ',' ' '); do
    grep -lE "\"$story\"" public/tales/*.json | while read -r f; do tr -d ' \n\r' < "$f" | grep -qE "\"stories\":\[[^]]*\"$story\"" && echo yes; done | grep -q yes || { echo "$story was lost"; exit 1; }
  done
done
