#!/usr/bin/env bash
# Stop hook: block ending the turn if app source changed without a matching doc update.
SRC=$(git status --porcelain -- lib public db/schema.sql scripts 2>/dev/null | grep -v "curator-state.json" | wc -l)
DOC=$(git status --porcelain -- CHANGELOG.md DESIGN.md PRODUCT.md README.md 2>/dev/null | wc -l)

if [ "$SRC" -gt 0 ] && [ "$DOC" -eq 0 ]; then
  cat <<'JSON'
{"decision":"block","reason":"Source files changed under lib/, public/, db/schema.sql, or scripts/ but no documentation file (CHANGELOG.md, DESIGN.md, PRODUCT.md, README.md) has been touched yet this session. Add an entry under CHANGELOG.md's [Unreleased] section describing the change, and update DESIGN.md or PRODUCT.md if it affects the design system or product description, before stopping."}
JSON
else
  echo "{}"
fi
