import { writeFile } from 'node:fs/promises';
import { setTimeout as wait } from 'node:timers/promises';
import { buildSchedule, scheduleMonths } from './schedule.js';

const apiKey = process.env.ISLAMIC_API_KEY?.trim();
if (!apiKey) throw new Error('Set ISLAMIC_API_KEY before refreshing site data.');

async function request(endpoint, params) {
    const query = new URLSearchParams({ ...params, api_key: apiKey });
    for (let attempt = 1; attempt <= 3; attempt++) {
        try {
            const response = await fetch(`https://islamicapi.com/api/v1/${endpoint}/?${query}`, {
                signal: AbortSignal.timeout(15000)
            });
            if (response.ok) {
                const result = await response.json();
                if (result.status === 'success') return result;
            }
        } catch {
            // Never log a URL or fetch exception containing the API key.
        }
        if (attempt < 3) await wait(attempt * 2000);
    }
    throw new Error(`Unable to fetch ${endpoint} after three attempts`);
}

// Keep ICCOC's existing location, ISNA calculation method and Shafi Asr setting.
const months = scheduleMonths();
const calendars = await Promise.all(months.map(date => request('prayer-time', {
    lat: '33.676926', lon: '-117.776764', method: '2', school: '1', date
})));
const schedule = buildSchedule(months, calendars);
await writeFile('assets/prayer-times.json', JSON.stringify(schedule, null, 2) + '\n');
console.log(`Saved ${Object.keys(schedule.days).length} days of prayer times for ${months.join(' and ')}.`);

// Nisab prices change daily. A pricing outage must not block the prayer calendar.
try {
    const result = await request('zakat-nisab', { standard: 'classical', currency: 'usd', unit: 'g' });
    const { gold, silver } = result.data.nisab_thresholds;
    const updated = new Date(result.updated_at).toLocaleDateString('en-US', {
        timeZone: schedule.timeZone, dateStyle: 'medium'
    });
    if (![gold, silver].every(metal => [metal.weight, metal.unit_price, metal.nisab_amount].every(Number.isFinite))
        || updated === 'Invalid Date') throw new Error('Invalid Nisab response');
    await writeFile('src/_data/nisab.json', JSON.stringify({ updated, gold, silver }, null, 2) + '\n');
} catch {
    console.warn('::warning::Using the dated Nisab snapshot because the price refresh failed.');
}
