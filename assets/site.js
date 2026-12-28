// Shared script for every page: Tailwind theme, mobile menu and IslamicAPI access.
// Must be loaded in <head> right after the Tailwind CDN script, without defer/async,
// so the theme is in place before Tailwind generates any CSS.

if (window.tailwind) {
    tailwind.config = {
        darkMode: "class",
        theme: {
            extend: {
                colors: {
                    "primary": "#ecb613",
                    "background-light": "#f8f8f6",
                    "background-dark": "#181611",
                    "surface-dark": "#27241c",
                    "surface-darker": "#1f1d16",
                    "border-dark": "#393528",
                    "muted-dark": "#b9b29d"
                },
                fontFamily: {
                    "display": ["Noto Serif", "serif"],
                    "sans": ["Noto Sans", "sans-serif"]
                },
                borderRadius: {"DEFAULT": "0.25rem", "lg": "0.5rem", "xl": "0.75rem", "full": "9999px"},
            },
        },
    };
}

const ICCOC = {
    API_BASE: 'https://islamicapi.com/api/v1',
    // Public by necessity: a static site has nowhere to hide it.
    API_KEY: 'MIkf5FQ4gqNCuxOON2tCkTVrod4DTzNhpauxgJmom8orbQ5y',
    PRAYER_PARAMS: {
        lat: '33.676926',
        lon: '-117.776764',
        method: '2', // Islamic Society of North America
        school: '1'  // Shafi
    },

    // Calls an IslamicAPI endpoint (e.g. 'zakat-nisab') and returns the parsed JSON response
    async api(endpoint, params = {}) {
        const query = new URLSearchParams({ ...params, api_key: ICCOC.API_KEY });
        const response = await fetch(`${ICCOC.API_BASE}/${endpoint}/?${query}`);
        return response.json();
    },

    prayerTimes() {
        return ICCOC.api('prayer-time', ICCOC.PRAYER_PARAMS);
    },

    // '18:05' -> '6:05 PM'
    to12Hour(time24) {
        const [hours, minutes] = time24.split(':');
        let hour = parseInt(hours, 10);
        const ampm = hour >= 12 ? 'PM' : 'AM';
        hour = hour % 12 || 12;
        return `${hour}:${minutes} ${ampm}`;
    }
};

document.addEventListener('DOMContentLoaded', async function () {
    const menuBtn = document.getElementById('mobile-menu-btn');
    const menu = document.getElementById('mobile-menu');
    if (menuBtn && menu) {
        menuBtn.addEventListener('click', () => menu.classList.toggle('hidden'));
    }

    // Any element marked data-prayer-time="Fajr" (etc.) gets filled with today's time
    const prayerEls = document.querySelectorAll('[data-prayer-time]');
    if (prayerEls.length) {
        try {
            const data = await ICCOC.prayerTimes();
            if (data.status === 'success') {
                prayerEls.forEach(el => {
                    const time = data.data.times[el.dataset.prayerTime];
                    if (time) el.textContent = ICCOC.to12Hour(time);
                });
            }
        } catch (error) {
            console.error('Error loading prayer times:', error);
        }
    }
});
