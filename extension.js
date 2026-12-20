import Clutter from 'gi://Clutter';
import St from 'gi://St';
import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';

import {adjacentDate, dayInView, digits, months, monthView, sameDay, shift} from './calendar.js';

const weekdays = ['شنبه', 'یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه'];

export default class JalaliCalendar extends Extension {
    enable() {
        const dateMenu = Main.panel.statusArea.dateMenu;
        this._native = dateMenu._calendar;
        this._menu = dateMenu.menu;
        this._toggle = new St.Button({style_class: 'button', can_focus: true});
        this._toggle.connect('clicked', () => this._showJalali(!this._grid.visible));
        this._buildGrid();

        const column = this._native.get_parent();
        column.insert_child_below(this._toggle, this._native);
        column.insert_child_above(this._grid, this._native);
        this._selectionId = this._native.connect('selected-date-changed', () => {
            if (this._grid.visible)
                this._refresh();
        });
        this._openId = this._menu.connect('open-state-changed', (_, open) => {
            if (open && this._grid.visible)
                this._refresh();
        });
        this._showJalali(true);
    }

    _showJalali(active) {
        this._native.visible = !active;
        this._grid.visible = active;
        this._toggle.label = active ? 'Switch to Gregorian' : 'تقویم هجری شمسی';
        if (active)
            this._refresh();
    }

    _buildGrid() {
        const layout = new Clutter.GridLayout();
        this._grid = new St.Widget({style_class: 'calendar', layout_manager: layout});
        const header = new St.BoxLayout({style_class: 'calendar-month-header'});
        layout.attach(header, 0, 0, 7, 1);
        this._title = new St.Label({
            style_class: 'calendar-month-label', x_expand: true,
            x_align: Clutter.ActorAlign.CENTER, y_align: Clutter.ActorAlign.CENTER,
        });
        header.add_child(this._arrow(-1));
        header.add_child(this._title);
        header.add_child(this._arrow(1));

        // Match Shell's explicit grid positioning. Saturday is on the right.
        weekdays.forEach((name, i) => {
            const label = new St.Label({text: name[0], style_class: 'calendar-day-heading'});
            label.accessible_name = name;
            layout.attach(label, 6 - i, 1, 1, 1);
        });
        this._cells = Array.from({length: 42}, (_, i) => {
            const button = new St.Button({can_focus: true});
            button.connect('clicked', () => {
                this._native.setDate(shift(this._view.first, i - this._view.offset));
            });
            layout.attach(button, 6 - i % 7, 2 + Math.floor(i / 7), 1, 1);
            return button;
        });
    }

    _arrow(direction) {
        const prev = direction < 0;
        const button = new St.Button({
            style_class: `calendar-change-month-${prev ? 'back' : 'forward'} pager-button`,
            icon_name: prev ? 'pan-start-symbolic' : 'pan-end-symbolic',
            accessible_name: prev ? 'ماه قبل' : 'ماه بعد',
            can_focus: true,
        });
        button.connect('clicked', () => {
            this._native.setDate(adjacentDate(this._view, this._day, direction));
        });
        return button;
    }

    _refresh() {
        const date = this._native._selectedDate;
        const today = new Date();
        // A selection within the rendered month only moves the highlight.
        const day = dayInView(this._view, date);
        if (day && sameDay(this._today, today)) {
            this._select(day);
            return;
        }

        this._today = today;
        this._view = monthView(date);
        const {year, month, offset, length} = this._view;
        this._title.text = `${months[month - 1]} ${digits(year)}`;
        const todayIndex = dayInView(this._view, today) - 1;
        this._cells.forEach((button, i) => {
            const index = i - offset;
            const current = index >= 0 && index < length;
            button.reactive = button.can_focus = current;
            button.label = current ? digits(index + 1) : '';
            button.accessible_name = current ? `${button.label} ${this._title.text}` : '';
            let style = i % 7 === 6 ? 'calendar-weekend' : 'calendar-weekday';
            if (current && index === todayIndex)
                style += ' calendar-today';
            button.style_class = `calendar-day ${style}`;
        });
        this._select(dayInView(this._view, date));
    }

    _select(day) {
        const button = this._cells[this._view.offset + day - 1];
        if (this._selected !== button) {
            this._selected?.remove_style_pseudo_class('selected');
            button.add_style_pseudo_class('selected');
            this._selected = button;
        }
        this._day = day;
    }

    disable() {
        this._menu.disconnect(this._openId);
        this._native.disconnect(this._selectionId);
        this._native.show();
        this._grid.destroy();
        this._toggle.destroy();
        this._menu = this._native = this._grid = this._toggle = null;
        this._cells = this._selected = this._title = null;
        this._today = this._view = null;
    }
}
