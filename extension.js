import Clutter from 'gi://Clutter';
import GLib from 'gi://GLib';
import St from 'gi://St';
import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';

import {adjacentDate, buildPage, buildThreeDays, dayInView, formatPanelDate, sameDay, shift} from './calendar.js';

const weekdays = ['شنبه', 'یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه'];
const vertical = Clutter.Orientation.VERTICAL;
const center = Clutter.ActorAlign.CENTER;

function label(style_class, text = '') {
    return new St.Label({style_class, text, x_expand: true, x_align: center, y_align: center});
}

function action(text, style_class, clicked) {
    const button = new St.Button({label: text, style_class, x_expand: true, can_focus: true});
    button.connect('clicked', clicked);
    return button;
}

function grid(style_class, rowHomogeneous = false) {
    return new St.Widget({
        style_class,
        text_direction: Clutter.TextDirection.LTR,
        layout_manager: new Clutter.GridLayout({
            column_homogeneous: true, row_homogeneous: rowHomogeneous,
        }),
    });
}

export default class JalaliCalendar extends Extension {
    enable() {
        const menu = Main.panel.statusArea.dateMenu;
        this._menu = menu;
        this._native = menu._calendar;
        this._settings = this.getSettings();
        this._root = new St.BoxLayout({orientation: vertical, reactive: true});
        this._root.connect('scroll-event', (_, event) => this._scroll(event));
        this._build();
        const column = this._native.get_parent();
        // GNOME Shell measures only the actors on this list for the menu width.
        this._measured = column.layout_manager._colActors;
        this._measured.push(this._root);
        column.insert_child_above(this._root, this._native);
        this._visibility = [menu._date.visible, this._native.visible];
        menu._date.hide();
        this._native.hide();

        this._originalTimeOnly = menu._clock.time_only;
        this._formatChanged = this._settings.connect('changed::panel-date-format', () => this._setFormat());
        this._setFormat();

        this._viewChanged = this._settings.connect('changed::three-day-view', () => {
            const focused = this._monthButton.has_key_focus();
            // Shell freezes the menu size for dates other than today. Let the
            // new view measure itself before the next selection freezes it.
            const layout = column.get_parent()?.get_parent()?.layout_manager;
            if (layout?._frozen)
                layout.frozen = false;
            this._root.destroy_all_children();
            this._selected = this._todayButton = this._page = this._today = null;
            this._gregorian = this._lunar = null;
            this._build();
            this._applyFont();
            this._sync();
            if (focused)
                this._monthButton.grab_key_focus();
        });
        this._fontChanged = this._settings.connect('changed::persian-font', () => this._applyFont());
        this._applyFont();
        this._changed = this._settings.connect('changed::show-lunar', () => {
            this._page = null;
            this._sync();
        });
        this._selection = this._native.connect('selected-date-changed', () => this._sync());
        this._opened = menu.menu.connect('open-state-changed', (_, open) => {
            this._scrollDelta = 0;
            if (open)
                this._sync();
        });
        this._sync();
    }

    _setFormat() {
        this._restoreClock();
        const format = this._settings.get_string('panel-date-format');
        if (!format.trim())
            return;

        const clock = this._menu._clock;
        clock.time_only = true;
        const update = () => {
            const date = formatPanelDate(new Date(), format);
            // Isolate the mixed-direction date from the localized time.
            this._menu._clockDisplay.text = `\u2066${date}\u2069 \u2068${clock.clock}\u2069`;
        };
        // Run after Shell's binding writes the native time to the label.
        this._clockChanged = clock.connect_after('notify::clock', update);
        update();
    }

    _restoreClock() {
        if (!this._clockChanged)
            return;
        const clock = this._menu._clock;
        clock.disconnect(this._clockChanged);
        this._clockChanged = null;
        clock.time_only = this._originalTimeOnly;
        this._menu._clockDisplay.text = clock.clock;
    }

    _scroll(event) {
        const direction = event.get_scroll_direction();
        let days;
        if (direction === Clutter.ScrollDirection.UP || direction === Clutter.ScrollDirection.DOWN) {
            days = direction === Clutter.ScrollDirection.UP ? -1 : 1;
            this._scrollDelta = 0;
        } else if (direction === Clutter.ScrollDirection.SMOOTH) {
            // Wheel devices also emit discrete notches. Count those only once.
            if (event.get_scroll_source() === Clutter.ScrollSource.WHEEL)
                return Clutter.EVENT_STOP;
            const [dx, dy] = event.get_scroll_delta();
            if (event.get_scroll_finish_flags() & Clutter.ScrollFinishFlags.VERTICAL) {
                this._scrollDelta = 0;
                return Clutter.EVENT_STOP;
            }
            if (!dy || Math.abs(dx) > Math.abs(dy))
                return Clutter.EVENT_PROPAGATE;
            if (this._scrollDelta * dy < 0)
                this._scrollDelta = 0;
            this._scrollDelta += dy;
            days = Math.trunc(this._scrollDelta);
            this._scrollDelta -= days;
        } else {
            return Clutter.EVENT_PROPAGATE;
        }
        if (days)
            this._native.setDate(shift(this._native._selectedDate, days));
        return Clutter.EVENT_STOP;
    }

    _build() {
        this._scrollDelta = 0;
        this._compact = this._settings.get_boolean('three-day-view');
        this._root.style_class = this._compact ? 'calendar jalali-panel jalali-compact' : 'calendar jalali-panel';
        this._monthButton = action('', 'calendar-month-label jalali-month', () => {
            this._settings.set_boolean('three-day-view', !this._compact);
        });
        this._persian = [this._monthButton];
        const header = new St.BoxLayout({
            style_class: 'calendar-month-header',
            text_direction: Clutter.TextDirection.LTR,
        });
        this._root.add_child(header);
        if (this._compact) {
            this._buildStrip(header);
            return;
        }
        this._monthButton.x_align = center;
        header.add_child(this._monthButton);
        this._gregorian = label('jalali-range');
        this._lunar = label('jalali-lunar');
        this._root.add_child(this._gregorian);
        this._root.add_child(this._lunar);

        this._persian.push(this._lunar);
        const sheet = new St.BoxLayout({orientation: vertical, style_class: 'jalali-sheet'});
        const week = grid('jalali-week');
        weekdays.forEach((name, i) => {
            const day = label('calendar-day-heading', name[0]);
            this._persian.push(day);
            day.accessible_name = name;
            week.layout_manager.attach(day, 6 - i, 0, 1, 1);
        });
        sheet.add_child(week);
        const body = grid('jalali-body', true);
        this._cells = Array.from({length: 42}, (_, i) => {
            const cell = this._buildCell(i);
            body.layout_manager.attach(cell.button, 6 - i % 7, Math.floor(i / 7), 1, 1);
            return cell;
        });
        sheet.add_child(body);
        this._root.add_child(sheet);
        const footer = new St.BoxLayout({
            style_class: 'jalali-footer', text_direction: Clutter.TextDirection.LTR,
        });
        const today = action('امروز', 'button jalali-return', () => this._native.setDate(new Date()));
        this._persian.push(today);
        footer.add_child(this._step(1));
        footer.add_child(today);
        footer.add_child(this._step(-1));
        this._root.add_child(footer);
    }

    _step(direction) {
        const next = direction === 1;
        const button = new St.Button({
            style_class: 'icon-button flat jalali-step', y_align: center,
            child: new St.Icon({
                icon_name: next ? 'go-previous-symbolic' : 'go-next-symbolic',
                text_direction: Clutter.TextDirection.LTR,
            }),
            can_focus: true,
            accessible_name: this._compact
                ? (next ? 'روز بعد' : 'روز قبل')
                : (next ? 'ماه بعد' : 'ماه قبل'),
        });
        button.connect('clicked', () => {
            const date = this._compact
                ? shift(this._native._selectedDate, direction)
                : adjacentDate(this._page, this._day, direction);
            this._native.setDate(date);
        });
        return button;
    }

    _buildStrip(header) {
        header.add_child(this._step(1));
        header.add_child(this._step(-1));
        header.add_child(this._monthButton);
        const today = action('امروز', 'button flat jalali-strip-today', () => this._native.setDate(new Date()));
        today.x_expand = false;
        this._persian.push(today);
        header.add_child(today);

        const strip = grid('jalali-strip');
        this._cells = [7, 3, 0].map((column, i) => {
            const cell = this._buildCell(i);
            strip.layout_manager.attach(cell.button, column, 0, i === 1 ? 4 : 3, 1);
            return cell;
        });
        this._root.add_child(strip);
    }

    _buildCell(i) {
        const content = new St.BoxLayout({
            orientation: vertical, x_align: center, y_align: center,
        });
        let weekday;
        if (this._compact) {
            weekday = label('jalali-card-weekday');
            this._persian.push(weekday);
            content.add_child(weekday);
        }
        const primary = label('jalali-number');
        const secondary = label('jalali-secondary');
        this._persian.push(primary);
        content.add_child(primary);
        content.add_child(secondary);
        const button = new St.Button({child: content, x_expand: true, y_expand: true, can_focus: true});
        button.connect('clicked', () => this._native.setDate(this._page.cells[i].date));
        return {button, primary, secondary, weekday};
    }

    _applyFont() {
        const family = this._settings.get_string('persian-font');
        this._font = family.replace(/["\\\x00-\x1f]/g, '');
        const style = this._font ? `font-family: "${this._font}";` : null;
        for (const actor of this._persian)
            actor.style = style;
        if (this._page?.cells[0].lunar)
            this._page.cells.forEach((cell, i) => this._secondary(this._cells[i].secondary, cell));
    }

    _secondary(label, cell) {
        // Only the lunar half of the line uses the Persian font.
        if (cell.lunar && this._font) {
            const family = GLib.markup_escape_text(this._font, -1);
            label.clutter_text.set_markup(
                `\u2066<span font_family="${family}">${cell.lunar}</span>  ${cell.gregorian}\u2069`);
        } else {
            label.clutter_text.use_markup = false;
            label.text = cell.lunar ? `\u2066${cell.lunar}  ${cell.gregorian}\u2069` : cell.gregorian;
        }
    }

    _sync() {
        const date = this._native._selectedDate;
        const today = new Date();
        if (this._compact) {
            if (!sameDay(this._page?.cells[1].date, date)) {
                this._page = buildThreeDays(date, this._settings.get_boolean('show-lunar'));
                this._render();
            }
        } else {
            this._syncMonth(date);
        }
        if (!sameDay(this._today, today)) {
            this._today = today;
            this._markToday();
        }
    }

    _syncMonth(date) {
        let day = dayInView(this._page, date);
        if (!day) {
            this._page = buildPage(date, this._settings.get_boolean('show-lunar'));
            day = dayInView(this._page, date);
            this._render();
        }
        this._day = day;
        const selected = this._cells[this._page.offset + day - 1].button;
        if (this._selected !== selected) {
            this._selected?.remove_style_pseudo_class('selected');
            selected.add_style_pseudo_class('selected');
            this._selected = selected;
        }
    }

    _render() {
        const page = this._page;
        this._monthButton.label = page.title;
        const target = this._compact ? 'نمایش تقویم ماهانه' : 'نمایش سه‌روزه';
        this._monthButton.accessible_name = `${page.title}، ${target}`;
        if (!this._compact) {
            this._gregorian.text = page.gregorian;
            this._lunar.visible = page.lunar !== null;
            this._lunar.text = page.lunar ?? '';
        }
        this._cells.forEach(({button, primary, secondary, weekday}, i) => {
            const cell = page.cells[i];
            button.visible = Boolean(cell);
            if (!cell)
                return;
            primary.text = cell.primary;
            this._secondary(secondary, cell);
            const name = weekdays[(cell.date.getDay() + 1) % 7];
            const primaryDate = cell.title ? `${cell.primary} ${cell.title}` : cell.primary;
            button.accessible_name = `${name}، ${primaryDate}، ${cell.date.toDateString()}`;
            if (cell.lunar)
                button.accessible_name += `، ${cell.lunar} قمری`;
            if (weekday) {
                weekday.text = name;
                button.style_class = i === 1 ? 'button default jalali-card jalali-center' : 'button jalali-card';
                return;
            }
            button.style_class = 'calendar-day jalali-cell';
            if (cell.friday)
                button.add_style_class_name('calendar-weekend');
            if (cell.outside)
                button.add_style_class_name('calendar-other-month');
        });
        this._today = null;
    }

    _markToday() {
        const style = this._compact ? 'jalali-today' : 'calendar-today';
        this._todayButton?.remove_style_class_name(style);
        const index = this._page.cells.findIndex(cell => sameDay(cell.date, this._today));
        this._todayButton = this._cells[index]?.button;
        this._todayButton?.add_style_class_name(style);
    }

    disable() {
        this._settings.disconnect(this._formatChanged);
        this._restoreClock();
        this._settings.disconnect(this._viewChanged);
        this._settings.disconnect(this._fontChanged);
        this._settings.disconnect(this._changed);
        this._persian = this._font = null;
        this._settings = null;
        this._native.disconnect(this._selection);
        this._menu.menu.disconnect(this._opened);
        const index = this._measured.indexOf(this._root);
        if (index >= 0)
            this._measured.splice(index, 1);
        this._root.destroy();
        [this._menu._date.visible, this._native.visible] = this._visibility;
        this._menu = this._native = this._measured = this._root = null;
        this._monthButton = this._gregorian = this._lunar = this._cells = null;
        this._selected = this._todayButton = this._page = this._today = null;
    }
}
