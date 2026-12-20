# Jalali Calendar for GNOME Shell 50

Open the clock menu to see a Saturday-first Jalali month with Persian digits and Fridays marked as weekends. Use the arrows to change months or switch to the standard Gregorian grid. Selecting a day calls GNOME's calendar so the existing event list follows the selection. The clock and Gregorian date heading stay unchanged. Event dots are available in the Gregorian view only.

## Build and install

Run these commands from the repository root with GNOME Shell 50 and GJS installed.

```sh
gnome-extensions pack --force --extra-source=calendar.js .
gnome-extensions install --force jalali-calendar@pourdaavar.github.io.shell-extension.zip
```

Log out and back in, then enable the extension.

```sh
gnome-extensions enable jalali-calendar@pourdaavar.github.io
```

To restore the stock menu, run `gnome-extensions disable jalali-calendar@pourdaavar.github.io`.

## Implementation

The extension uses GNOME's St and Clutter widgets and GJS's built-in Persian calendar formatter. It has no third-party dependencies, polling, or network calls. It creates 42 day buttons once per enable. Within the same month, selection uses a civil-day offset and moves the highlight without reformatting the grid. GNOME still performs its own event and calendar updates.

The extension uses private Shell fields in the date menu. Check those fields and the menu layout before adding new Shell versions to metadata.json.

## Test

```sh
for zone in Asia/Tehran America/New_York Pacific/Kiritimati UTC; do
    TZ="$zone" gjs -m tests/calendar.js || exit 1
done
```

For a desktop smoke test, open the menu, select a day with a known event and switch calendars. Verify the same day remains selected. Click the date heading to return to today. Disable the extension and verify that only the original calendar remains.
