export const timeZone = 'America/Los_Angeles';
export const prayers = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];

const dateFormat = new Intl.DateTimeFormat('sv-SE', {
    timeZone, year: 'numeric', month: '2-digit', day: '2-digit'
});

export function orangeCountyDate(now = new Date()) {
    return dateFormat.format(now);
}

export function dayFor(schedule, date) {
    const day = schedule?.days?.[date];
    if (schedule?.timeZone !== timeZone || !day ||
        !prayers.every(name => /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(day.times?.[name]))) {
        return null;
    }
    return day;
}

export function to12Hour(time) {
    const [hour, minutes] = time.split(':');
    return `${hour % 12 || 12}:${minutes} ${hour >= 12 ? 'PM' : 'AM'}`;
}
