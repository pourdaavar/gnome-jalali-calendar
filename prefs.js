import Adw from 'gi://Adw';
import Gio from 'gi://Gio';
import Gtk from 'gi://Gtk';
import Pango from 'gi://Pango';
import {ExtensionPreferences, gettext as _} from 'resource:///org/gnome/Shell/Extensions/js/extensions/prefs.js';

export default class JalaliPreferences extends ExtensionPreferences {
    fillPreferencesWindow(window) {
        const settings = this.getSettings();
        const page = new Adw.PreferencesPage({
            title: _('Calendar'),
            icon_name: 'x-office-calendar-symbolic',
        });
        const group = new Adw.PreferencesGroup({
            title: _('Date display'),
            description: _('The calendar follows your system colors.'),
        });
        const format = new Adw.EntryRow({
            title: _('Top bar date format'),
        });
        settings.bind('panel-date-format', format, 'text', Gio.SettingsBindFlags.DEFAULT);
        group.add(format);
        const help = new Adw.ActionRow({
            title: _('Date format guide'),
            subtitle: [
                // Translators: Keep the percent-prefixed date tokens unchanged.
                _('Gregorian  %M month name, %m month number, %d day, %Y year'),
                _('Jalali  %jM, %jm, %jd, %jY in the same order'),
                _('Leave blank for the system clock.'),
            ].join('\n'),
        });
        group.add(help);
        const compact = new Adw.SwitchRow({
            title: _('Three-day view'),
            subtitle: _('Center the selected day between the previous and next days.'),
        });
        settings.bind('three-day-view', compact, 'active', Gio.SettingsBindFlags.DEFAULT);
        group.add(compact);
        const lunar = new Adw.SwitchRow({
            title: _('Show Qamary (lunar) dates'),
            subtitle: _('Show civil Hijri months in the header and lunar days beside Gregorian days.'),
        });
        settings.bind('show-lunar', lunar, 'active', Gio.SettingsBindFlags.DEFAULT);
        group.add(lunar);
        const row = new Adw.ActionRow({
            title: _('Persian font'),
        });
        const picker = new Gtk.FontDialogButton({
            dialog: new Gtk.FontDialog({title: row.title}),
            level: Gtk.FontLevel.FAMILY,
            language: Pango.Language.from_string('fa'),
            valign: Gtk.Align.CENTER,
        });
        const reset = new Gtk.Button({
            icon_name: 'edit-undo-symbolic',
            tooltip_text: _('Restore system font'),
            valign: Gtk.Align.CENTER,
        });
        reset.add_css_class('flat');
        const systemFont = window.get_pango_context().get_font_description().copy();
        const updateRow = family => {
            reset.sensitive = Boolean(family);
            row.subtitle = family
                ? _('Persian text and digits only')
                : _('System default');
        };
        const saved = settings.get_string('persian-font');
        const initial = systemFont.copy();
        if (saved)
            initial.set_family(saved);
        picker.font_desc = initial;
        updateRow(saved);
        let resetting = false;
        picker.connect('notify::font-desc', () => {
            const family = picker.font_desc?.get_family();
            if (!resetting && family) {
                settings.set_string('persian-font', family);
                updateRow(family);
            }
        });
        reset.connect('clicked', () => {
            resetting = true;
            picker.font_desc = systemFont;
            resetting = false;
            settings.reset('persian-font');
            updateRow('');
        });
        row.add_suffix(picker);
        row.add_suffix(reset);
        row.activatable_widget = picker;
        group.add(row);
        page.add(group);
        window.add(page);
    }
}
