# Jalali Calendar for GNOME Shell

See Persian (Jalali) and Gregorian dates in the GNOME Shell 50 clock menu, with optional lunar Hijri dates.

![Jalali Calendar showing Azar 1405 in the GNOME clock menu](docs/jalali-calendar.png)

## Install

[Download the latest extension ZIP](https://github.com/pourdaavar/gnome-jalali-calendar/releases/latest/download/jalali-calendar@pourdaavar.github.io.shell-extension.zip) and save it to your Downloads folder. Leave it zipped.

```sh
gnome-extensions install --force ~/Downloads/jalali-calendar@pourdaavar.github.io.shell-extension.zip
```

Log out and back in, then enable the extension.

```sh
gnome-extensions enable jalali-calendar@pourdaavar.github.io
```

Click the clock to open the calendar. Click the month name to switch between the full calendar and three-day view. Scroll up for the previous day or down for the next. The arrows move by month in the full calendar and by day in the three-day view.

Change the Persian font or show lunar dates in **Extensions → Jalali Calendar → Settings**.

Layout inspired by [time.ir](https://www.time.ir/) · [Apache 2.0](LICENSE)
