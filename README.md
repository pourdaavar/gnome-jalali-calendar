# Jalali Calendar for GNOME Shell

View the Persian (Solar Hijri) calendar in the GNOME Shell 50 clock menu. Each day shows its Gregorian equivalent, with optional Qamary (civil Hijri) dates. All date conversions run locally.

<p align="center">
  <img src="docs/jalali-calendar.png" width="533" alt="GNOME clock menu showing آذر ۱۴۰۵ in dark mode, with Persian days above Gregorian dates and ۲۹ آذر outlined">
</p>

The month layout takes inspiration from [time.ir](https://www.time.ir/). This independent extension uses GNOME’s system colors and fonts. It does not fetch data from time.ir.

[Installation](#build-and-install) · [Preferences](#preferences) · [Releases](https://github.com/pourdaavar/gnome-jalali-calendar/releases) · [Report an issue](https://github.com/pourdaavar/gnome-jalali-calendar/issues) · [Apache 2.0](LICENSE)

## Using the calendar

Weeks run from Saturday on the right to Friday on the left. The screenshot shows ۲۹ آذر ۱۴۰۵, which falls on December 20, 2026.

- Use ماه قبل and ماه بعد on either side of امروز in the bottom row to move by Jalali month. A shorter month selects its last day when necessary.
- Select a date to see its events below the grid. Muted dates take you to the adjacent month.
- The accent outline marks today. امروز returns to it.

A tinted background marks Fridays. The custom grid omits public holidays, week numbers and event dots. It leaves GNOME's event list and panel clock in place.

## Build and install

Run these commands from the repository root with GNOME Shell 50 and GJS installed.

```sh
gnome-extensions pack --force --extra-source=calendar.js --extra-source=LICENSE .
gnome-extensions install --force jalali-calendar@pourdaavar.github.io.shell-extension.zip
```

Log out and back in, then enable the extension.

```sh
gnome-extensions enable jalali-calendar@pourdaavar.github.io
```

To restore the stock menu, run `gnome-extensions disable jalali-calendar@pourdaavar.github.io`.

## Preferences

Open **Extensions → Jalali Calendar → Settings** or run the following command.

```sh
gnome-extensions prefs jalali-calendar@pourdaavar.github.io
```

**Persian font** selects an installed font family for Persian headings, weekdays, controls and digits. Gregorian text keeps the system font. Use the undo button to return to the system default.

**Show Qamary (lunar) dates** is off by default. Turn it on to add the civil Hijri month range below the Gregorian range and a lunar number to the left of each Gregorian day. For example, ۲۹ آذر ۱۴۰۵ corresponds to ۱۰ رجب ۱۴۴۸ and December 20, 2026. Civil Hijri dates can differ from locally observed dates. Changes apply immediately and persist across sessions.

## Implementation

The extension uses GJS's built-in calendar formatters and native St widgets. It builds 42 reusable day buttons and hides the last row in five-week months. Selecting within the same month moves the highlight without reformatting the grid. There are no timers, network calls or third-party packages.

GNOME caches extension code for the session. To test a new build on GNOME 50 without closing your apps, install the ZIP and start a separate Shell window with `dbus-run-session gnome-shell --devkit --wayland` (requires the Mutter development kit). The main session picks up the upgrade at the next login.

The extension uses private Shell fields in the date menu. Check those fields and the menu layout before adding new Shell versions to metadata.json.

## Test

```sh
for zone in Asia/Tehran America/New_York Pacific/Kiritimati UTC; do
    TZ="$zone" gjs -m tests/calendar.js || exit 1
done
```

For a desktop smoke test, check the two default headings, switch lunar dates on and off, select a day with a known event, then cross a month boundary. Check that six-week months fit without clipping. Return to today and disable the extension to verify the original calendar and heading return.

## GitHub Actions

Pull requests and pushes to `main` run Calendar CI. It tests four time zones, checks the JavaScript and schema, and compares every packaged file with its source. The run provides a downloadable `jalali-calendar` artifact. Run `bash .github/package.sh` locally with Bash, Node.js, Python 3, GJS, GNOME Shell 50 and GLib tools to build the same ZIP under `dist/`.

A stable tag such as `v1.0.0` runs the same build and creates a GitHub Release with generated notes. A separate job can submit the identical ZIP to GNOME for review. Both jobs check the ZIP digest before publishing. Ordinary commits never publish.

### Enable GNOME submission

1. Review the [GNOME developer agreement](https://extensions.gnome.org/upload/) and [review guidelines](https://gjs.guide/extensions/review-guidelines/review-guidelines.html), including licensing and authorship. Confirm that the extension qualifies before enabling uploads.
2. In GitHub **Settings → Environments**, create `gnome-extensions`. Restrict deployment to trusted release tags and protect tag creation with a repository ruleset. Add the environment secrets `GNOME_USERNAME` and `GNOME_PASSWORD` for your extensions.gnome.org account.
3. Under **Settings → Secrets and variables → Actions → Variables**, set the **repository** variable `GNOME_ACCEPT_TOS` to `true` only if you authorize the CLI to accept the terms on each upload. Leave it unset for GitHub releases only. The workflow checks this before accessing the environment.
4. After the workflow is on GitHub, tag the tested commit on main and push the tag. Choose a new version each time.

```sh
git tag v1.0.0
git push origin v1.0.0
```

The GNOME job submits for review. GNOME controls approval. If upload fails, check the website for a pending version before retrying. If no submission was received, use **Re-run failed jobs** to reuse the release artifact. Re-running all jobs would try to recreate the GitHub Release. Never put credentials in the repository.

## License

Licensed under the [Apache License, Version 2.0](LICENSE).
