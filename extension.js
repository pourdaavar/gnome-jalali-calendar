import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';

import {CalendarView} from './calendarView.js';
import {PanelClock} from './panelClock.js';

export default class JalaliCalendar extends Extension {
    enable() {
        const menu = Main.panel.statusArea.dateMenu;
        const settings = this.getSettings();
        this._calendar = new CalendarView(menu, settings);
        this._clock = new PanelClock(menu, settings);
    }

    disable() {
        this._clock.destroy();
        this._clock = null;
        this._calendar.destroy();
        this._calendar = null;
    }
}
