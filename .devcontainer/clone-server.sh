#!/usr/bin/env bash
# devcontainer 起動前にホスト側で実行される（initializeCommand）。
# server のビルド元として対向サーバ reception-server を取得する。
# RECEPTION_SERVER_REF でブランチ/タグを指定できる（未指定ならデフォルトブランチ）。
set -euo pipefail

REPO_URL="https://github.com/RTAinJapan/reception-server.git"
DIR="$(cd "$(dirname "$0")" && pwd)/.cache/reception-server"

if [ -d "$DIR/.git" ]; then
  echo "[clone-server] reception-server is already present. Pulling latest..."
  git -C "$DIR" pull --ff-only || echo "[clone-server] pull skipped (continuing with existing copy)"
else
  echo "[clone-server] Cloning reception-server into $DIR ..."
  if [ -n "${RECEPTION_SERVER_REF:-}" ]; then
    git clone --depth 1 --branch "$RECEPTION_SERVER_REF" "$REPO_URL" "$DIR"
  else
    git clone --depth 1 "$REPO_URL" "$DIR"
  fi
fi
