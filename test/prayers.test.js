import test from 'node:test';
import assert from 'node:assert/strict';
import { dayFor, orangeCountyDate, timeZone, to12Hour } from '../assets/prayer-times.js';
import { buildSchedule, scheduleMonths } from '../scripts/schedule.js';

test('Pacific midnight changes the date at 08:00 UTC in winter and 07:00 in summer', () => {
    assert.equal(orangeCountyDate(new Date('2027-01-01T07:59:59Z')), '2026-12-31');
    assert.equal(orangeCountyDate(new Date('2027-01-01T08:00:00Z')), '2027-01-01');
    assert.equal(orangeCountyDate(new Date('2027-07-01T06:59:59Z')), '2027-06-30');
    assert.equal(orangeCountyDate(new Date('2027-07-01T07:00:00Z')), '2027-07-01');
});

test('current and following months roll over together at local New Year', () => {
    assert.deepEqual(scheduleMonths(new Date('2027-01-01T05:00:00Z')), ['2026-12', '2027-01']);
    assert.deepEqual(scheduleMonths(new Date('2027-01-01T08:00:00Z')), ['2027-01', '2027-02']);
});

test('midnight, noon and afternoon display in 12-hour time', () => {
    assert.equal(to12Hour('00:01'), '12:01 AM');
    assert.equal(to12Hour('12:05'), '12:05 PM');
    assert.equal(to12Hour('18:08'), '6:08 PM');
});

function calendar(month, length) {
    return {
        timezone: { name: timeZone },
        qibla: { direction: { degrees: 24.42 }, distance: { value: 13444.77, unit: 'km' } },
        data: Array.from({ length }, (_, i) => {
            const date = month + '-' + String(i + 1).padStart(2, '0');
            return {
                date,
                times: { Fajr: '05:42', Dhuhr: '11:55', Asr: '14:35', Maghrib: '16:54', Isha: '18:08' },
                hijri_date: { gregorian: { date }, hijri: { day: '23', month: { en: 'Rajab' }, year: '1448' } }
            };
        })
    };
}

const months = ['2028-02', '2028-03'];
const calendars = () => [calendar(months[0], 29), calendar(months[1], 31)];

test('both months, including leap day, are available without falling back to another date', () => {
    const data = buildSchedule(months, calendars());
    assert.equal(Object.keys(data.days).length, 60);
    assert.equal(dayFor(data, '2028-02-29').times.Isha, '18:08');
    assert.equal(dayFor(data, '2028-03-01').hijri, '23 Rajab 1448 AH');
    assert.equal(dayFor(data, '2028-04-01'), null);
    assert.equal(dayFor({ ...data, timeZone: 'UTC' }, '2028-03-01'), null);
});

test('incomplete, duplicate, malformed or non-Pacific data cannot replace a good calendar', () => {
    for (const corrupt of [
        month => month.data.pop(),
        month => { month.data[5] = month.data[4]; },
        month => { delete month.data[2].times.Asr; },
        month => { month.data[2].times.Asr = '24:65'; },
        month => { month.timezone.name = 'UTC'; }
    ]) {
        const responses = calendars();
        corrupt(responses[1]);
        assert.throws(() => buildSchedule(months, responses));
    }
});

test('corrects the delayed Pacific clock change in either direction, once only', () => {
    const standard = { Fajr: '04:55', Dhuhr: '12:00', Asr: '15:23', Maghrib: '17:58', Isha: '19:06' };
    const daylight = { Fajr: '05:55', Dhuhr: '13:00', Asr: '16:23', Maghrib: '18:58', Isha: '20:06' };
    for (const [month, count, transition, before, after] of [
        ['2027-03', 31, 14, standard, daylight],
        ['2027-11', 30, 7, daylight, standard],
        ['2026-11', 30, 1, daylight, standard]
    ]) {
        const calendarData = calendar(month, count);
        const date = calendarData.data[transition - 1].date;
        calendarData.data.forEach((row, index) => { row.times = index < transition ? before : after; });
        assert.deepEqual(buildSchedule([month], [calendarData]).days[date].times, after);
        calendarData.data[transition - 1].times = after;
        assert.deepEqual(buildSchedule([month], [calendarData]).days[date].times, after);
        calendarData.data[transition - 1].times = { ...after, Fajr: before.Fajr };
        assert.throws(() => buildSchedule([month], [calendarData]), /Inconsistent daylight saving/);
    }
});
