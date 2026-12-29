#!/bin/bash
# Is there a real person's address in anything we are about to publish?
#
# This repository is public and it holds one student's thesis. The thing that
# must never end up in it is a real email address or institutional account -
# theirs or their supervisor's.
#
# The obvious way to check is to grep for the actual addresses. That does not
# work here: the check itself would have to contain them, and the check is
# committed, so writing the check publishes exactly what it is meant to keep
# out. So this looks for the SHAPE of an address instead, in every text file
# git is tracking, and allows the handful of invented ones the tests use.
#
#   bash scripts/privacy-check.sh
#
# Exit 0 means nothing was found. Exit 1 prints what to look at.
set -uo pipefail
cd "$(dirname "$0")/.."

allowed='@(example|uni|test|localhost)\.(com|edu|org|net)|noreply@anthropic\.com|@example\.|your\.name@|name@domain'

hits=$(git grep -InE "[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}" -- \
         . ':!public/dict' ':!package-lock.json' ':!*.webp' ':!*.png' ':!*.jpg' \
         ':!*.glb' ':!*.bin' ':!*.docx' ':!*.pdf' 2>/dev/null \
       | grep -vE "$allowed")

if [ -n "$hits" ]; then
  echo "PRIVACY CHECK FAILED - an address that is not a placeholder:"
  echo "$hits"
  exit 1
fi

echo "privacy check passed - no real address in any tracked text file"
