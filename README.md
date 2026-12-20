# Jalali Calendar for GNOME Shell 50

The GNOME clock menu opens on the Jalali month. Weeks run from Saturday on the right to Friday on the left. Each day shows a large Persian date above a smaller Gregorian date. The calendar inherits the GNOME Shell font and uses the system accent color.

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

## License

Licensed under the [Apache License, Version 2.0](LICENSE).
