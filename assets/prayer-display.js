import { dayFor, orangeCountyDate, timeZone, to12Hour } from './prayer-times.js';

const status = document.querySelector('[data-prayer-status]');
const fields = document.querySelectorAll('[data-prayer-time]');
const details = document.getElementById('prayer-details');
const cacheKey = 'iccoc.prayer-times.v1';
const label = new Intl.DateTimeFormat('en-US', {
    timeZone, month: 'short', day: 'numeric', year: 'numeric', timeZoneName: 'short'
});
let schedule;
let displayedDate;
let loading = false;

function render(now) {
    const date = orangeCountyDate(now);
    const day = dayFor(schedule, date);
    displayedDate = day ? date : null;
    for (const field of fields) {
        field.textContent = day ? to12Hour(day.times[field.dataset.prayerTime]) : '—';
    }
    if (details) {
        details.hidden = !day;
        details.querySelector('[data-hijri]').textContent = day?.hijri || '';
        details.querySelector('[data-qibla]').textContent = day ? schedule.qibla : '';
    }
    status.textContent = day ? label.format(now) : 'Prayer times are temporarily unavailable. Please try again shortly.';
}

async function update() {
    const now = new Date();
    if (displayedDate === orangeCountyDate(now) || loading) return;

    // Show a cached entry right away, but only if it covers today's Pacific date.
    if (!schedule) {
        try { schedule = JSON.parse(localStorage.getItem(cacheKey)); } catch { /* Storage may be disabled. */ }
    }
    render(now);
    if (!displayedDate) status.textContent = 'Loading prayer times…';

    loading = true;
    try {
        const response = await fetch('/assets/prayer-times.json', {
            cache: 'no-cache', signal: AbortSignal.timeout(10000)
        });
        if (!response.ok) throw new Error('Schedule unavailable');
        const fresh = await response.json();
        if (!dayFor(fresh, orangeCountyDate())) throw new Error('Missing today’s schedule');
        schedule = fresh;
        try { localStorage.setItem(cacheKey, JSON.stringify(schedule)); } catch { /* In-memory copy still works. */ }
    } catch (error) {
        console.warn('Could not refresh prayer times.', error);
    } finally {
        loading = false;
        render(new Date());
    }
}

// Check on minute boundaries, including Pacific midnight. Fetch only on a new day or after failure.
function tick() {
    if (!document.hidden) update();
    setTimeout(tick, 60000 - Date.now() % 60000);
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) update(); });
window.addEventListener('pageshow', update);
window.addEventListener('online', update);
tick();
