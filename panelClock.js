import {formatPanelDate} from './calendar.js';

export class PanelClock {
    constructor(menu, settings) {
        this._menu = menu;
        this._settings = settings;
        this._originalTimeOnly = menu._clock.time_only;
        this._formatChanged = settings.connect('changed::panel-date-format', () => this._setFormat());
        this._setFormat();
    }

    destroy() {
        this._settings.disconnect(this._formatChanged);
        this._restoreClock();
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
}
