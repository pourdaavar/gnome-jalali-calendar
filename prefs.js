import Adw from 'gi://Adw';
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import Gtk from 'gi://Gtk?version=4.0';
import Pango from 'gi://Pango';
import {ExtensionPreferences} from 'resource:///org/gnome/Shell/Extensions/js/extensions/prefs.js';

export default class JalaliPreferences extends ExtensionPreferences {
    fillPreferencesWindow(window) {
        const settings = this.getSettings();
        const fa = GLib.get_language_names()[0].startsWith('fa');
        const page = new Adw.PreferencesPage({
            title: fa ? 'تقویم' : 'Calendar',
            icon_name: 'x-office-calendar-symbolic',
        });
        const group = new Adw.PreferencesGroup({
            title: fa ? 'نمایش تاریخ' : 'Date display',
            description: fa
                ? 'رنگ‌ها از تنظیمات سیستم گرفته می‌شوند.'
                : 'The calendar follows your system colors.',
        });
        const format = new Adw.EntryRow({
            title: fa ? 'قالب تاریخ نوار بالا' : 'Top bar date format',
        });
        format.set_direction(Gtk.TextDirection.LTR);
        settings.bind('panel-date-format', format, 'text', Gio.SettingsBindFlags.DEFAULT);
        group.add(format);
        const help = new Adw.ActionRow({
            title: fa ? 'راهنمای قالب تاریخ' : 'Date format guide',
            subtitle: fa
                ? 'میلادی ⁦%M⁩ نام ماه، ⁦%m⁩ شمارهٔ ماه، ⁦%d⁩ روز، ⁦%Y⁩ سال\nشمسی ⁦%jM %jm %jd %jY⁩ به همین ترتیب\nبرای نمایش ساعت سیستم، کادر را خالی بگذارید.'
                : 'Gregorian  %M month name, %m month number, %d day, %Y year\nJalali  %jM, %jm, %jd, %jY in the same order\nLeave blank for the system clock.',
        });
        group.add(help);
        const compact = new Adw.SwitchRow({
            title: fa ? 'نمای سه‌روزه' : 'Three-day view',
            subtitle: fa
                ? 'روز انتخاب‌شده را بین روز قبل و روز بعد نشان می‌دهد.'
                : 'Center the selected day between the previous and next days.',
        });
        settings.bind('three-day-view', compact, 'active', Gio.SettingsBindFlags.DEFAULT);
        group.add(compact);
        const lunar = new Adw.SwitchRow({
            title: fa ? 'نمایش تاریخ هجری قمری' : 'Show Qamary (lunar) dates',
            subtitle: fa
                ? 'نام ماه‌های قمری و شمارهٔ روز قمری را کنار تاریخ میلادی نشان می‌دهد.'
                : 'Show civil Hijri months in the header and lunar days beside Gregorian days.',
        });
        settings.bind('show-lunar', lunar, 'active', Gio.SettingsBindFlags.DEFAULT);
        group.add(lunar);
        const row = new Adw.ActionRow({
            title: fa ? 'قلم فارسی' : 'Persian font',
        });
        const picker = new Gtk.FontDialogButton({
            dialog: new Gtk.FontDialog({title: row.title}),
            level: Gtk.FontLevel.FAMILY,
            language: Pango.Language.from_string('fa'),
            valign: Gtk.Align.CENTER,
        });
        const reset = new Gtk.Button({
            icon_name: 'edit-undo-symbolic',
            tooltip_text: fa ? 'بازگشت به قلم سیستم' : 'Restore system font',
            valign: Gtk.Align.CENTER,
        });
        reset.add_css_class('flat');
        const systemFont = window.get_pango_context().get_font_description().copy();
        const updateRow = family => {
            reset.sensitive = Boolean(family);
            row.subtitle = family
                ? (fa ? 'فقط برای متن و ارقام فارسی' : 'Persian text and digits only')
                : (fa ? 'قلم سیستم' : 'System default');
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
