#!/bin/sh
# Install the shared hooks.
#
# All 42 linked worktrees share one hooks directory (git's common dir), so
# this runs once and covers every branch, every worktree, and every agent.
# Verified: `git rev-parse --git-common-dir` from any worktree resolves to
# selva86.github.io/.git.
#
#   sh Scripts/hooks/install.sh          install
#   sh Scripts/hooks/install.sh --check  report what is installed, change nothing

set -e
here=$(cd "$(dirname "$0")" && pwd)
common=$(git rev-parse --git-common-dir)
case "$common" in /*|?:*) ;; *) common="$(git rev-parse --show-toplevel)/$common" ;; esac
dest="$common/hooks"

if [ "$1" = "--check" ]; then
	echo "hooks directory: $dest"
	for h in pre-commit pre-push; do
		if [ -f "$dest/$h" ]; then
			if cmp -s "$here/$h" "$dest/$h"; then
				echo "  $h: installed, current"
			else
				echo "  $h: installed, DIFFERS from Scripts/hooks/$h"
			fi
		else
			echo "  $h: not installed"
		fi
	done
	exit 0
fi

mkdir -p "$dest"
for h in pre-commit pre-push; do
	if [ -f "$dest/$h" ] && ! cmp -s "$here/$h" "$dest/$h"; then
		cp "$dest/$h" "$dest/$h.replaced-$(date +%Y%m%d%H%M%S)"
		echo "kept the previous $h beside it"
	fi
	cp "$here/$h" "$dest/$h"
	chmod +x "$dest/$h"
	echo "installed $h"
done
echo ""
echo "Active in every worktree now: $dest"
echo "Overrides, for the times the hook is wrong:"
echo "  ALLOW_TOOLS=1          commit real work under tools/"
echo "  ALLOW_WEBR=1           commit a quoted package error naming the runtime"
echo "  ALLOW_MASTER_PUSH=1    deliberate production release"
echo "  SKIP_ASSET_CHECK=1     skip the slow frozen-key check on push"
echo "  git commit --no-verify bypass everything (do not make this a habit)"
