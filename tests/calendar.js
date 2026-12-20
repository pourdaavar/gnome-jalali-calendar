import {adjacentDate, buildPage, buildThreeDays, dayInView, digits, formatPanelDate, jalali, monthView, sameDay, shift} from '../calendar.js';

function check(condition, message) {
    if (!condition)
        throw new Error(message);
}

function expectDate(date, expected) {
    const {year, month, day} = jalali(date);
    check(`${year}/${month}/${day}` === expected, `${date} expected ${expected}`);
}

check(digits(1405) === '۱۴۰۵', 'Persian digits');
expectDate(new Date(2026, 11, 20, 0, 1), '1405/9/29');
expectDate(new Date(2024, 2, 20, 23, 59), '1403/1/1');
expectDate(new Date(2025, 2, 20), '1403/12/30');
expectDate(new Date(2025, 2, 21), '1404/1/1');
expectDate(new Date(2026, 2, 21), '1405/1/1');
expectDate(adjacentDate(monthView(new Date(2026, 2, 21)), 31, -1), '1404/12/29');
expectDate(adjacentDate(monthView(new Date(2025, 8, 22)), 31, 1), '1404/7/30');

let first = new Date(2000, 2, 20);
for (let i = 0; i < 1200; i++) {
    const view = buildPage(first);
    check([35, 42].includes(view.cells.length), 'week count');
    for (const cell of view.cells) {
        check(cell.primary === digits(jalali(cell.date).day), 'day ' + cell.date);
        check(cell.friday === (cell.date.getDay() === 5), 'Friday');
        check(cell.outside === !dayInView(view, cell.date), 'spillover');
    }
    check(sameDay(view.first, first), 'month start ' + first);
    check(shift(first, -view.offset).getDay() === 6, 'Saturday start');
    check(view.offset + view.length <= 42, 'grid overflow');
    const last = shift(first, view.length - 1);
    expectDate(last, `${view.year}/${view.month}/${view.length}`);
    const next = shift(last, 1);
    check(dayInView(view, last) === view.length, 'last day');
    check(dayInView(view, next) === 0, 'next month');
    check(dayInView(view, shift(first, -1)) === 0, 'previous month');
    check(sameDay(adjacentDate(view, 1, 1), next), 'forward');
    check(sameDay(adjacentDate(monthView(next), 1, -1), first), 'back');
    first = next;
}

const date = new Date(2026, 11, 20);
check(formatPanelDate(date, '%M %d | %jM %jd') === 'December 20 | آذر ۲۹', 'mixed panel date');
check(formatPanelDate(new Date(2025, 2, 21, 0, 1), '%Y/%m/%d | %jY/%jm/%jd') ===
    '2025/3/21 | ۱۴۰۴/۱/۱', 'local Nowruz panel date');
check(formatPanelDate(date, '%%M %x %jd %jd %') === '%M %x ۲۹ ۲۹ %', 'literal and repeated tokens');
check(formatPanelDate(date, '') === '', 'empty format');
const standard = buildPage(date);
check(standard.lunar === null && standard.cells.every(c => c.lunar === null), 'hidden by default');
const azar = buildPage(date, true);
check(JSON.stringify(buildPage(date, false)) === JSON.stringify(standard), 'toggle off');
check(azar.cells.every((c, i) => c.lunar && c.gregorian === standard.cells[i].gregorian &&
    c.primary === standard.cells[i].primary), 'lunar dates preserve other calendars');
check(azar.title === 'آذر ۱۴۰۵', 'Azar title');
check(azar.gregorian === 'November – December 2026', 'Gregorian range');
check(azar.lunar === 'جمادی‌الثانی – رجب ۱۴۴۸', 'Hijri range');
check(azar.cells.length === 35, 'five week Azar');
const sunday = azar.cells[29];
check(sunday.primary === '۲۹' && sunday.lunar === '۱۰' && sunday.gregorian === '20', 'reference cell');
check(buildPage(new Date(2027, 0, 1)).gregorian === 'December 2026 – January 2027', 'year boundary');
const strip = buildThreeDays(date);
check(strip.cells.length === 3 && strip.title === azar.title, 'three-day heading');
check(strip.cells.map(c => c.primary).join() === '۲۸,۲۹,۳۰', 'centered Persian dates');
check(strip.cells.every(c => !c.lunar), 'lunar hidden on cards by default');
check(buildThreeDays(date, true).cells[1].lunar === '۱۰', 'optional lunar card date');
for (const year of [2025, 2026]) {
    const nowruz = new Date(year, 2, 21);
    const cards = buildThreeDays(nowruz).cells;
    check(cards[0].primary === (year === 2025 ? '۳۰' : '۲۹'), 'last day of Esfand');
    check(cards[1].primary === '۱' && cards[2].primary === '۲', 'start of Farvardin');
    check(cards[0].title.startsWith('اسفند') && cards[1].title.startsWith('فروردین'), 'new year');
}
for (const day of [new Date(2026, 0, 1), new Date(2026, 2, 8), new Date(2026, 10, 1)]) {
    const cards = buildThreeDays(day).cells;
    check(cards.every((c, i) => sameDay(c.date, shift(day, i - 1))), 'local day sequence');
    check(sameDay(buildThreeDays(cards[2].date).cells[0].date, day), 'move one day');
}
console.log('Passed 1,200 months and three-day view fixtures');
