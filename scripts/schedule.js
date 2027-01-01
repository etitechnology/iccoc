import { dayFor, orangeCountyDate, prayers, timeZone } from '../assets/prayer-times.js';

export function scheduleMonths(now = new Date()) {
    const [year, month] = orangeCountyDate(now).split('-').map(Number);
    return [month - 1, month].map(index => new Date(Date.UTC(year, index, 1)).toISOString().slice(0, 7));
}

const pacificHour = new Intl.DateTimeFormat('en-US', { timeZone, hour: '2-digit', hourCycle: 'h23' });

function minutes(time) {
    const [hour, minute] = time.split(':').map(Number);
    return hour * 60 + minute;
}

// IslamicAPI can apply the clock change one day late. All five Orange County
// prayers occur after the change. Only adjust when all five jump the next day.
function checkClockChange(days, date) {
    const noonUTC = Date.parse(date + 'T12:00:00Z');
    const dayMs = 86400000;
    const shift = (pacificHour.format(noonUTC) - pacificHour.format(noonUTC - dayMs)) * 60;
    if (!shift) return;

    const today = days[date].times;
    const tomorrow = days[new Date(noonUTC + dayMs).toISOString().slice(0, 10)].times;
    const changes = prayers.map(name => minutes(tomorrow[name]) - minutes(today[name]));
    if (changes.every(change => Math.abs(change) <= 5)) return;
    if (!changes.every(change => Math.abs(change - shift) <= 5)) {
        throw new Error(`Inconsistent daylight saving times on ${date}`);
    }
    for (const name of prayers) {
        const adjusted = minutes(today[name]) + shift;
        today[name] = String(Math.floor(adjusted / 60)).padStart(2, '0') + ':' + today[name].slice(3);
    }
}

// Reject the entire update if either month is incomplete or from the wrong zone.
export function buildSchedule(months, responses) {
    const schedule = { timeZone, days: {} };
    for (const [index, month] of months.entries()) {
        const result = responses[index];
        const [year, number] = month.split('-').map(Number);
        const count = new Date(Date.UTC(year, number, 0)).getUTCDate();
        if (result.timezone?.name !== timeZone || !Array.isArray(result.data) || result.data.length !== count) {
            throw new Error(`Invalid prayer calendar for ${month}`);
        }
        for (const { date, times, hijri_date } of result.data) {
            const h = hijri_date?.hijri;
            if (!h?.day || !h.month?.en || !h.year || hijri_date.gregorian?.date !== date) {
                throw new Error(`Invalid calendar date for ${month}`);
            }
            schedule.days[date] = {
                times: Object.fromEntries(prayers.map(name => [name, times?.[name]])),
                hijri: `${h.day} ${h.month.en} ${h.year} AH`
            };
        }
        for (let i = 1; i <= count; i++) {
            const date = `${month}-${String(i).padStart(2, '0')}`;
            if (!dayFor(schedule, date)) throw new Error(`Missing or invalid prayer times for ${date}`);
        }
    }
    for (const date of Object.keys(schedule.days)) checkClockChange(schedule.days, date);
    const { direction, distance } = responses[0].qibla;
    if (!Number.isFinite(direction.degrees) || !Number.isFinite(distance.value) || distance.unit !== 'km') {
        throw new Error('Invalid Qibla data');
    }
    schedule.qibla = `${direction.degrees}° from North (${distance.value} km to Makkah)`;
    return schedule;
}
