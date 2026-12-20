#!/usr/bin/env bash
# Run locally once. Never pass passwords as command-line arguments.
set +x
set -euo pipefail
repo=pourdaavar/gnome-jalali-calendar
environment=gnome-extensions
gh api "repos/$repo" --silent
echo "Configure automatic submissions from $repo to extensions.gnome.org."
echo 'Read https://extensions.gnome.org/upload/ and https://gjs.guide/extensions/review-guidelines/review-guidelines.html'
read -r -p 'Do you confirm licensing compliance and authorize accepting GNOME terms for each upload? [yes/no] ' answer
[[ "$answer" == yes ]] || exit 1

# Do not overwrite protection rules on an existing environment.
names=$(gh api --paginate "repos/$repo/environments" --jq '.environments[].name')
if ! grep -Fxq "$environment" <<< "$names"; then
    gh api --method PUT "repos/$repo/environments/$environment" --silent
fi
gh secret set GNOME_USERNAME --repo "$repo" --env "$environment"
gh secret set GNOME_PASSWORD --repo "$repo" --env "$environment"
gh variable set GNOME_ACCEPT_TOS --repo "$repo" --body true
echo 'Configured. Push to main or re-run the failed submit job in GitHub Actions.'
