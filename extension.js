import Clutter from 'gi://Clutter';
import GLib from 'gi://GLib';
import St from 'gi://St';
import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';

import {adjacentDate, buildPage, dayInView, sameDay} from './calendar.js';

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
        this._build();
        const column = this._native.get_parent();
        // GNOME 50 measures only the actors on this list for the menu width.
        this._measured = column.layout_manager._colActors;
        this._measured.push(this._root);
        column.insert_child_above(this._root, this._native);
        this._visibility = [menu._date.visible, this._native.visible];
        menu._date.hide();
        this._native.hide();

        this._fontChanged = this._settings.connect('changed::persian-font', () => this._applyFont());
        this._applyFont();
        this._changed = this._settings.connect('changed::show-lunar', () => {
            this._page = null;
            this._sync();
        });
        this._selection = this._native.connect('selected-date-changed', () => this._sync());
        this._opened = menu.menu.connect('open-state-changed', (_, open) => {
            if (open)
                this._sync();
        });
        this._sync();
    }

    _build() {
        this._root = new St.BoxLayout({orientation: vertical, style_class: 'jalali-panel'});
        this._title = label('jalali-title');
        this._root.add_child(this._title);
        this._gregorian = label('jalali-range');
        this._lunar = label('jalali-lunar');
        this._root.add_child(this._gregorian);
        this._root.add_child(this._lunar);

        this._persian = [this._title, this._lunar];
        const sheet = new St.BoxLayout({orientation: vertical, style_class: 'jalali-sheet'});
        const week = grid('jalali-week');
        weekdays.forEach((name, i) => {
            const day = label('jalali-weekday', name[0]);
            this._persian.push(day);
            day.accessible_name = name;
            week.layout_manager.attach(day, 6 - i, 0, 1, 1);
        });
        sheet.add_child(week);
        const body = grid('jalali-body', true);
        this._cells = Array.from({length: 42}, (_, i) => {
            const content = new St.BoxLayout({
                orientation: vertical, x_align: center, y_align: center,
            });
            const primary = label('jalali-number');
            this._persian.push(primary);
            const secondary = label('jalali-secondary');
            content.add_child(primary);
            content.add_child(secondary);
            const button = new St.Button({child: content, x_expand: true, y_expand: true, can_focus: true});
            button.connect('clicked', () => this._native.setDate(this._page.cells[i].date));
            body.layout_manager.attach(button, 6 - i % 7, Math.floor(i / 7), 1, 1);
            return {button, primary, secondary};
        });
        sheet.add_child(body);
        this._root.add_child(sheet);
        const footer = grid('jalali-footer');
        const today = action('امروز', 'jalali-return', () => {
            this._native.setDate(new Date());
            this._sync();
        });
        footer.layout_manager.attach(today, 1, 0, 1, 1);
        for (const direction of [-1, 1]) {
            const prev = direction < 0;
            const text = prev ? '\u2066ماه قبل  →\u2069' : '\u2066←  ماه بعد\u2069';
            const arrow = action(text, 'jalali-arrow', () => {
                this._native.setDate(adjacentDate(this._page, this._day, direction));
            });
            footer.layout_manager.attach(arrow, prev ? 2 : 0, 0, 1, 1);
        }
        this._root.add_child(footer);
        this._persian.push(footer);
    }

    _applyFont() {
        const family = this._settings.get_string('persian-font');
        this._font = family.replace(/["\\\x00-\x1f]/g, '');
        const style = this._font ? `font-family: "${this._font}";` : null;
        for (const actor of this._persian)
            actor.style = style;
        if (this._page?.lunar)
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
        let day = dayInView(this._page, date);
        if (!day) {
            this._page = buildPage(date, this._settings.get_boolean('show-lunar'));
            day = dayInView(this._page, date);
            this._render();
        }
        if (!sameDay(this._today, today)) {
            this._today = today;
            this._markToday();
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
        this._title.text = page.title;
        this._gregorian.text = page.gregorian;
        this._lunar.visible = page.lunar !== null;
        this._lunar.text = page.lunar ?? '';
        this._cells.forEach(({button, primary, secondary}, i) => {
            const cell = page.cells[i];
            button.visible = Boolean(cell);
            if (!cell)
                return;
            primary.text = cell.primary;
            this._secondary(secondary, cell);
            button.accessible_name = `${weekdays[i % 7]}، ${cell.primary}، ${cell.date.toDateString()}`;
            if (cell.lunar)
                button.accessible_name += `، ${cell.lunar} قمری`;
            button.style_class = cell.friday ? 'jalali-cell jalali-friday' : 'jalali-cell';
            button.opacity = cell.outside ? 110 : 255;
        });
        this._today = null;
    }

    _markToday() {
        this._todayButton?.remove_style_class_name('jalali-today');
        const index = this._page.cells.findIndex(cell => sameDay(cell.date, this._today));
        this._todayButton = this._cells[index]?.button;
        this._todayButton?.add_style_class_name('jalali-today');
    }

    disable() {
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
        this._title = this._gregorian = this._lunar = this._cells = null;
        this._selected = this._todayButton = this._page = this._today = null;
    }
}
