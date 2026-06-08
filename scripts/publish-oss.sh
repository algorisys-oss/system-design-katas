#!/usr/bin/env bash
set -euo pipefail

#
# publish-oss.sh — Publish a cleaned, LLM-free copy to the public OSS repo.
#
# Takes the current HEAD, strips internal / AI-assistant artifacts (CLAUDE.md,
# plan.md, HANDOFF.md, .claude/, etc. — see .ossignore), and syncs the result to
# the OSS remote as a single snapshot commit (no upstream history is carried, so
# no internal commit messages leak either).
#
# Usage:
#   ./scripts/publish-oss.sh                 # dry-run (default): show the OSS tree, push nothing
#   ./scripts/publish-oss.sh --push          # actually push to the OSS remote
#   OSS_REMOTE=git@github.com:algorisys-oss/system-design-katas.git ./scripts/publish-oss.sh --push
#

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"

# --- Configuration -----------------------------------------------------------

OSS_REMOTE="${OSS_REMOTE:-https://github.com/algorisys-oss/system-design-katas.git}"
OSS_BRANCH="${OSS_BRANCH:-main}"                  # branch to push to on the OSS remote
OSS_MESSAGE="${OSS_MESSAGE:-}"                    # custom commit message (optional)
OSSIGNORE_FILE="$REPO_ROOT/.ossignore"           # list of paths to exclude
DRY_RUN=true

if [[ "${1:-}" == "--push" ]]; then
    DRY_RUN=false
fi

# --- Helpers ------------------------------------------------------------------

info()  { printf "\033[1;34m=> %s\033[0m\n" "$*"; }
warn()  { printf "\033[1;33m=> %s\033[0m\n" "$*"; }
error() { printf "\033[1;31m=> %s\033[0m\n" "$*"; exit 1; }

# --- Validate -----------------------------------------------------------------

if [[ "$DRY_RUN" == false && -z "$OSS_REMOTE" ]]; then
    error "OSS_REMOTE is not set. Export it or pass it inline:\n  OSS_REMOTE=git@github.com:algorisys-oss/system-design-katas.git $0 --push"
fi

if [[ ! -f "$OSSIGNORE_FILE" ]]; then
    error ".ossignore not found at $OSSIGNORE_FILE"
fi

# --- Create temp working copy ------------------------------------------------

WORK_DIR="$(mktemp -d)"
trap 'rm -rf "$WORK_DIR"' EXIT

info "Creating working copy in $WORK_DIR"
# git archive of HEAD => clean copy of TRACKED files only (no .git, no untracked,
# no gitignored build output like node_modules/ or frontend/dist/).
git -C "$REPO_ROOT" archive HEAD | tar -x -C "$WORK_DIR"

# --- Read .ossignore and remove listed paths ----------------------------------

info "Removing paths listed in .ossignore (internal / LLM artifacts)"
while IFS= read -r line || [[ -n "$line" ]]; do
    # Skip blank lines and comments
    [[ -z "$line" || "$line" == \#* ]] && continue
    target="$WORK_DIR/$line"
    if [[ -e "$target" ]]; then
        rm -rf "$target"
        info "  removed: $line"
    else
        warn "  not found (skipped): $line"
    fi
done < "$OSSIGNORE_FILE"

# --- Sanitize links to excluded internal files --------------------------------

# The private README/meta keep markdown links to plan.md / CLAUDE.md / HANDOFF.md
# (useful for contributors there). Those files are excluded from OSS, so convert
# any such link "[text](…plan.md…)" to plain "text" in the OSS copy — no broken
# links, and the private repo is untouched.
info "De-linking references to excluded internal files in markdown"
find "$WORK_DIR" -name '*.md' -type f -print0 | xargs -0 sed -i -E \
    's#\[([^]]*)\]\([^)]*(plan\.md|CLAUDE\.md|HANDOFF\.md)[^)]*\)#\1#g'

# --- Safety check: nothing LLM-ish slipped through ----------------------------

info "Scanning for stray internal artifacts in the OSS tree"
STRAY="$(cd "$WORK_DIR" && find . \( -iname 'CLAUDE.md' -o -name 'plan.md' -o -name 'HANDOFF.md' -o -name '.ossignore' \) -o -path './.claude' -prune -a -name .claude 2>/dev/null || true)"
if [[ -n "$STRAY" ]]; then
    warn "Potential internal files still present (add to .ossignore?):"
    printf '%s\n' "$STRAY" | sed 's/^/    /'
fi

# --- Summary ------------------------------------------------------------------

info "OSS tree contents (top levels):"
(cd "$WORK_DIR" && find . -maxdepth 2 \
    -not -path '*/node_modules/*' -not -path './.git/*' -not -path '*/dist/*' | sort)

# --- Push to OSS remote -------------------------------------------------------

if [[ "$DRY_RUN" == true ]]; then
    echo ""
    warn "DRY RUN — no changes pushed."
    warn "Review the tree above. To push for real:"
    warn "  $0 --push"
    exit 0
fi

info "Syncing cleaned snapshot to $OSS_REMOTE ($OSS_BRANCH)"

OSS_CLONE="$(mktemp -d)"
# Clone existing history (shallow) so we add a sync commit; if the branch doesn't
# exist yet, initialize a fresh repo.
if git clone --depth=1 --branch "$OSS_BRANCH" "$OSS_REMOTE" "$OSS_CLONE" 2>/dev/null; then
    info "Cloned existing $OSS_BRANCH branch"
else
    warn "Branch $OSS_BRANCH not found on remote — initializing fresh repo"
    git init -b "$OSS_BRANCH" "$OSS_CLONE"
    git -C "$OSS_CLONE" remote add origin "$OSS_REMOTE"
fi

# Replace all tracked content with the new snapshot.
find "$OSS_CLONE" -mindepth 1 -maxdepth 1 -not -name '.git' -exec rm -rf {} +
cp -a "$WORK_DIR"/. "$OSS_CLONE"/

cd "$OSS_CLONE"
git add -A

if git diff --cached --quiet 2>/dev/null; then
    warn "No changes detected — nothing to push."
else
    SOURCE_SHA="$(git -C "$REPO_ROOT" rev-parse --short HEAD)"
    if [[ -n "$OSS_MESSAGE" ]]; then
        COMMIT_MSG="$OSS_MESSAGE"$'\n\n'"Source: $SOURCE_SHA"
    else
        COMMIT_MSG="chore: sync from upstream $(date +%Y-%m-%d)"$'\n\n'"Source: $SOURCE_SHA"
    fi
    git commit -m "$COMMIT_MSG"
    git push origin "$OSS_BRANCH"
    info "Done. Pushed to $OSS_REMOTE ($OSS_BRANCH)"
fi

rm -rf "$OSS_CLONE"
