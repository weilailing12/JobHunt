document.addEventListener('DOMContentLoaded', () => {
    const root = document.documentElement;
    const systemTheme = window.matchMedia('(prefers-color-scheme: dark)');
    let languageSwitchInProgress = false;

    const getSavedTheme = () => {
        try { return localStorage.getItem('jobhunt-theme'); } catch (error) { return null; }
    };

    const setTheme = (theme, save = false) => {
        if (theme === 'dark') root.dataset.theme = 'dark';
        else delete root.dataset.theme;

        const isDark = theme === 'dark';
        document.querySelector('.theme-toggle')?.setAttribute('aria-pressed', String(isDark));
        document.querySelector('.theme-toggle')?.setAttribute('aria-label', isDark ? 'Switch to light mode' : 'Switch to dark mode');
        if (save) {
            try { localStorage.setItem('jobhunt-theme', theme); } catch (error) { /* Theme still changes for this visit. */ }
        }
    };

    const closeNavigation = () => {
        const navToggle = document.querySelector('.nav-toggle');
        const navigation = document.querySelector('.primary-navigation');
        if (!navToggle || !navigation) return;
        navToggle.setAttribute('aria-expanded', 'false');
        navigation.classList.remove('is-open');
        document.body.classList.remove('nav-open');
    };

    const initialiseControls = () => {
        const themeToggle = document.querySelector('.theme-toggle');
        const navToggle = document.querySelector('.nav-toggle');
        const navigation = document.querySelector('.primary-navigation');

        setTheme(root.dataset.theme === 'dark' ? 'dark' : 'light');
        themeToggle?.addEventListener('click', () => setTheme(root.dataset.theme === 'dark' ? 'light' : 'dark', true));
        navToggle?.addEventListener('click', () => {
            const isOpen = navToggle.getAttribute('aria-expanded') === 'true';
            navToggle.setAttribute('aria-expanded', String(!isOpen));
            navigation?.classList.toggle('is-open', !isOpen);
            document.body.classList.toggle('nav-open', !isOpen);
        });
        document.querySelectorAll('.dropdown-toggle').forEach((toggle) => {
            toggle.addEventListener('click', (event) => {
                const dropdown = event.currentTarget.closest('.dropdown');
                const isOpen = dropdown.classList.toggle('is-open');
                event.currentTarget.setAttribute('aria-expanded', String(isOpen));
            });
        });
        navigation?.querySelectorAll('a').forEach((link) => link.addEventListener('click', closeNavigation));
    };

    const initialiseReveals = () => {
        const revealTargets = document.querySelectorAll('.section-heading, .info-card, .method-card, .category-card, .partner-card, .split > *, .cta-band, main > div > section, main > section:not(.hero):not(.page-hero)');
        revealTargets.forEach((element, index) => {
            element.classList.add('reveal');
            element.style.setProperty('--reveal-delay', `${Math.min(index % 4, 3) * 70}ms`);
        });
        if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            const observer = new IntersectionObserver((entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) { entry.target.classList.add('is-visible'); observer.unobserve(entry.target); }
                });
            }, { threshold: 0.12, rootMargin: '0px 0px -40px' });
            revealTargets.forEach((element) => observer.observe(element));
        } else {
            revealTargets.forEach((element) => element.classList.add('is-visible'));
        }
    };

    const replaceLanguageContent = async (url, updateHistory = true) => {
        if (languageSwitchInProgress) return;
        languageSwitchInProgress = true;
        const main = document.querySelector('#main-content');
        main?.setAttribute('aria-busy', 'true');

        try {
            const response = await fetch(url, { credentials: 'same-origin' });
            if (!response.ok) throw new Error('Language request failed.');

            const translatedDocument = new DOMParser().parseFromString(await response.text(), 'text/html');
            const replacements = [
                ['.skip-link', '.skip-link'],
                ['.site-header', '.site-header'],
                ['#main-content', '#main-content'],
                ['.site-footer', '.site-footer'],
            ];
            replacements.forEach(([currentSelector, translatedSelector]) => {
                const current = document.querySelector(currentSelector);
                const translated = translatedDocument.querySelector(translatedSelector);
                if (current && translated) current.replaceWith(translated);
            });

            root.lang = translatedDocument.documentElement.lang || 'en';
            document.title = translatedDocument.title;
            if (updateHistory) window.history.pushState({ language: root.lang }, '', url);
            initialiseControls();
            initialiseReveals();
        } catch (error) {
            // Preserve the original link behaviour if the background request is unavailable.
            window.location.assign(url);
        } finally {
            document.querySelector('#main-content')?.removeAttribute('aria-busy');
            languageSwitchInProgress = false;
        }
    };

    initialiseControls();
    initialiseReveals();
    systemTheme.addEventListener?.('change', (event) => {
        if (!getSavedTheme()) setTheme(event.matches ? 'dark' : 'light');
    });
    window.addEventListener('resize', () => { if (window.innerWidth > 820) closeNavigation(); });

    document.addEventListener('click', (event) => {
        const languageLink = event.target.closest('.language-switcher a');
        if (!languageLink || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        replaceLanguageContent(languageLink.href);
    });
    window.addEventListener('popstate', () => replaceLanguageContent(window.location.href, false));
});
