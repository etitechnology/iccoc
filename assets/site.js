// Shared script for every page: Tailwind theme, mobile menu, donation funds and IslamicAPI access.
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
    // Donation funds, shown in the header's Donate menu and as cards on the donate page.
    // Add a fund by adding an entry. The slug is the last part of its Zeffy link:
    // https://www.zeffy.com/en-US/donation-form/<slug>
    // The first fund is the default. Link straight to one with /donate?fund=<key>
    FUNDS: {
        general: {
            menuLabel: 'General Donation',
            label: 'General Fund',
            description: 'Support ICCOC and our community',
            slug: 'donate-to-make-a-difference-8425'
        },
        ramadan: {
            menuLabel: 'Ramadan',
            label: 'Ramadan 2027',
            description: 'Help fund nightly Taraweeh and weekend community iftars',
            slug: 'ramadan-2027-donations'
        }
    },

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

// Turns the header's Donate link into a menu of funds. Without JavaScript it stays a plain link.
function setupDonateMenu() {
    const link = document.querySelector('header a[href="/donate"]');
    if (!link) return;

    const wrapper = document.createElement('div');
    wrapper.className = 'relative';

    const button = document.createElement('button');
    button.type = 'button';
    button.className = `${link.className} gap-1`;
    button.innerHTML = 'Donate <span aria-hidden="true" class="material-symbols-outlined text-lg">expand_more</span>';
    button.setAttribute('aria-expanded', 'false');
    button.setAttribute('aria-controls', 'donate-menu');

    const menu = document.createElement('div');
    menu.id = 'donate-menu';
    menu.className = 'hidden absolute right-0 top-full mt-2 w-52 rounded-lg border border-gray-200 dark:border-border-dark bg-white dark:bg-surface-dark shadow-xl overflow-hidden';
    Object.entries(ICCOC.FUNDS).forEach(([key, { menuLabel }]) => {
        const item = document.createElement('a');
        item.href = `/donate?fund=${key}`;
        item.textContent = menuLabel;
        item.className = 'block px-5 py-3 text-sm font-medium text-gray-700 dark:text-gray-200 hover:bg-primary/10 hover:text-primary focus:bg-primary/10 focus:text-primary transition-colors';
        menu.append(item);
    });

    const setOpen = open => {
        menu.classList.toggle('hidden', !open);
        button.setAttribute('aria-expanded', open);
    };
    button.addEventListener('click', () => setOpen(menu.classList.contains('hidden')));
    document.addEventListener('click', event => {
        if (!wrapper.contains(event.target)) setOpen(false);
    });
    wrapper.addEventListener('keydown', event => {
        if (event.key === 'Escape') {
            setOpen(false);
            button.focus();
        }
    });
    wrapper.addEventListener('focusout', event => {
        if (event.relatedTarget && !wrapper.contains(event.relatedTarget)) setOpen(false);
    });

    link.replaceWith(wrapper);
    wrapper.append(button, menu);
}

document.addEventListener('DOMContentLoaded', async function () {
    setupDonateMenu();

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
