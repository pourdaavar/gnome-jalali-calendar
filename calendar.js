export const months = [
    'فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور',
    'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند',
];

export function digits(number) {
    return String(number).replace(/[0-9]/g, n => '۰۱۲۳۴۵۶۷۸۹'[n]);
}

// Encode local civil dates at UTC noon so the cached formatter remains valid
// across system time zone changes. Never add 24 hours to a local timestamp.
const formatter = new Intl.DateTimeFormat('en-u-ca-persian', {
    timeZone: 'UTC', year: 'numeric', month: 'numeric', day: 'numeric',
});

function civilStamp(date) {
    return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate(), 12);
}

export function dayInView(view, date) {
    if (!view)
        return 0;
    const day = (civilStamp(date) - civilStamp(view.first)) / 86400000 + 1;
    return day > 0 && day <= view.length ? day : 0;
}

export function jalali(date) {
    const stamp = civilStamp(date);
    const result = {};
    for (const {type, value} of formatter.formatToParts(stamp)) {
        if (type === 'year' || type === 'month' || type === 'day')
            result[type] = Number(value);
    }
    return result;
}

export function shift(date, days) {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days, 12);
}

export function sameDay(a, b) {
    return a?.getFullYear() === b.getFullYear() &&
        a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

export function monthView(date) {
    const {year, month, day} = jalali(date);
    const first = shift(date, 1 - day);
    const offset = (first.getDay() + 1) % 7;
    // Only Esfand has variable length. Probe its possible 30th day.
    let length = month <= 6 ? 31 : 30;
    if (month === 12 && jalali(shift(first, 29)).month === 1)
        length = 29;
    return {year, month, first, offset, length};
}

export function adjacentDate(view, day, direction) {
    const boundary = shift(view.first, direction < 0 ? -1 : view.length);
    const target = monthView(boundary);
    return shift(target.first, Math.min(day, target.length) - 1);
}
