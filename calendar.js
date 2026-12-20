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

const gregorian = new Intl.DateTimeFormat('en-US', {
    month: 'long', year: 'numeric', timeZone: 'UTC',
});
export function formatPanelDate(date, format) {
    const {year, month, day} = jalali(date);
    const fields = {
        M: gregorian.formatToParts(civilStamp(date)).find(part => part.type === 'month').value,
        m: date.getMonth() + 1,
        d: date.getDate(),
        Y: date.getFullYear(),
        jM: months[month - 1],
        jm: digits(month),
        jd: digits(day),
        jY: digits(year),
        '%': '%',
    };
    return format.replace(/%(j?[MmdY]|%)/g, (_, key) => fields[key]);
}

let hijri;
let lunarDay;

function monthRange(format, first, last) {
    const parts = date => Object.fromEntries(
        format.formatToParts(civilStamp(date)).map(({type, value}) => [type, value]));
    const a = parts(first);
    const b = parts(last);
    if (a.year !== b.year)
        return `${a.month} ${a.year} – ${b.month} ${b.year}`;
    const span = a.month === b.month ? a.month : `${a.month} – ${b.month}`;
    return `${span} ${a.year}`;
}

function prepareLunar(showLunar) {
    if (showLunar) {
        hijri ??= new Intl.DateTimeFormat('fa-IR-u-ca-islamic-civil', {
            month: 'long', year: 'numeric', timeZone: 'UTC',
        });
        lunarDay ??= new Intl.DateTimeFormat('fa-IR-u-ca-islamic-civil', {
            day: 'numeric', timeZone: 'UTC',
        });
    }
}

const shortDate = new Intl.DateTimeFormat('en-US', {
    month: 'short', day: 'numeric', timeZone: 'UTC',
});

export function buildThreeDays(date, showLunar = false) {
    prepareLunar(showLunar);
    const cells = [-1, 0, 1].map(delta => {
        const current = shift(date, delta);
        const {day, month, year} = jalali(current);
        return {
            date: current,
            primary: digits(day),
            title: `${months[month - 1]} ${digits(year)}`,
            gregorian: shortDate.format(civilStamp(current)),
            lunar: showLunar ? lunarDay.format(civilStamp(current)) : null,
        };
    });
    return {cells, title: cells[1].title};
}

export function buildPage(date, showLunar = false) {
    prepareLunar(showLunar);
    const view = monthView(date);
    const {first, length, offset, month, year} = view;
    const last = shift(first, length - 1);
    const count = offset + length > 35 ? 42 : 35;
    const previous = offset ? jalali(shift(first, -1)).day : 0;
    const cells = Array.from({length: count}, (_, i) => {
        const n = i - offset + 1;
        const current = shift(first, n - 1);
        const number = n < 1 ? previous + n : n > length ? n - length : n;
        return {
            date: current,
            primary: digits(number),
            gregorian: String(current.getDate()).padStart(2, '0'),
            lunar: showLunar ? lunarDay.format(civilStamp(current)) : null,
            outside: n < 1 || n > length,
            friday: i % 7 === 6,
        };
    });
    return {
        ...view, cells,
        title: `${months[month - 1]} ${digits(year)}`,
        gregorian: monthRange(gregorian, first, last),
        lunar: showLunar ? monthRange(hijri, first, last) : null,
    };
}
