#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"

# Give each service its own process group so cleanup reaches npm's children.
set -m
cleanup() {
  for pid in "$api" "$client"; do
    kill -TERM -- "-$pid" 2>/dev/null || true
  done
  wait
}

npm --prefix api run start:dev &
api=$!
npm --prefix client start &
client=$!
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM

# macOS ships Bash 3, which lacks wait -n.
while kill -0 "$api" 2>/dev/null && kill -0 "$client" 2>/dev/null; do
  sleep 1
done
if kill -0 "$api" 2>/dev/null; then
  wait "$client"
else
  wait "$api"
fi
