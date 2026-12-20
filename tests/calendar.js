import {adjacentDate, buildPage, dayInView, digits, jalali, monthView, sameDay, shift} from '../calendar.js';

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
console.log('Passed 1,200 months and date fixtures');
