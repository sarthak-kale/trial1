/**
 * Happenenis.co - Settings Controller
 * Handles application settings state (theme, language, alerts toggling)
 */

const SettingsService = {
  // Simple Translation dictionary
  DICTIONARY: {
    en: {
      hero_title: 'Unforgettable Moments, Booked Seamlessly.',
      hero_sub: 'Happenenis.co is the premium gateway to high-end concerts, culinary summits, tech conventions, and fashion runways.',
      explore_btn: 'Continue as Attendee',
      organizer_btn: 'Become Organizer',
      featured: 'Featured Events',
      categories: 'Browse Categories',
      trending: 'Trending Right Now',
      faq_title: 'Frequently Asked Questions'
    },
    es: {
      hero_title: 'Momentos inolvidables, reservados sin problemas.',
      hero_sub: 'Happenenis.co es la puerta de entrada premium a conciertos de alta gama, cumbres culinarias, convenciones tecnológicas y pasarelas de moda.',
      explore_btn: 'Continuar como asistente',
      organizer_btn: 'Convertirse en organizador',
      featured: 'Eventos destacados',
      categories: 'Examinar categorías',
      trending: 'Tendencias en este momento',
      faq_title: 'Preguntas frecuentes'
    },
    fr: {
      hero_title: 'Des moments inoubliables, réservés en toute transparence.',
      hero_sub: 'Happenenis.co est la passerelle haut de gamme vers des concerts exclusifs, des sommets culinaires, des conventions technologiques et des défilés de mode.',
      explore_btn: 'Continuer en tant que participant',
      organizer_btn: 'Devenir organisateur',
      featured: 'Événements en vedette',
      categories: 'Parcourir les catégories',
      trending: 'Tendances du moment',
      faq_title: 'Questions fréquemment posées'
    }
  },

  // Save specific settings preference
  savePreference(key, value) {
    const settings = StorageService.get(STORAGE_KEYS.SETTINGS) || {};
    settings[key] = value;
    StorageService.set(STORAGE_KEYS.SETTINGS, settings);

    if (key === 'theme') {
      if (value === 'light') {
        document.body.classList.add('light-theme');
      } else {
        document.body.classList.remove('light-theme');
      }
    }

    if (key === 'language') {
      this.applyTranslations(value);
    }

    return settings;
  },

  // Apply translations to data-translate attributes
  applyTranslations(lang = 'en') {
    const translatableElements = document.querySelectorAll('[data-translate]');
    const dict = this.DICTIONARY[lang] || this.DICTIONARY.en;

    translatableElements.forEach(el => {
      const key = el.getAttribute('data-translate');
      if (dict[key]) {
        if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') {
          el.placeholder = dict[key];
        } else {
          el.innerHTML = dict[key];
        }
      }
    });
  }
};

// Bind Settings UI on Load (No inline JavaScript compliance)
document.addEventListener('DOMContentLoaded', () => {
  const settingsForm = document.getElementById('app-settings-form');
  if (settingsForm) {
    const session = StorageService.get(STORAGE_KEYS.SESSION);
    const settings = StorageService.get(STORAGE_KEYS.SETTINGS) || {};

    // 1. Conditional Layout Check (If user is organizer, render host sidebar layout)
    const sidebar = document.getElementById('settings-sidebar');
    const layoutContainer = document.getElementById('settings-layout-container');
    const mainContent = document.getElementById('settings-main-content');

    if (session && session.isOrganizer && sidebar && layoutContainer && mainContent) {
      sidebar.style.display = 'flex';
      layoutContainer.className = 'dashboard-container';
      mainContent.style.padding = '40px';
    } else if (sidebar && layoutContainer && mainContent) {
      // Attendee layout
      sidebar.style.display = 'none';
      layoutContainer.className = 'container';
      layoutContainer.style.marginTop = '100px';
      mainContent.style.padding = '0';
    }

    // 2. Populate preference values
    const themeToggle = document.getElementById('settings-theme-toggle');
    const langSelect = document.getElementById('settings-lang');
    const pushToggle = document.getElementById('settings-push-toggle');
    const emailToggle = document.getElementById('settings-email-toggle');

    if (themeToggle) themeToggle.checked = settings.theme === 'light';
    if (langSelect) langSelect.value = settings.language || 'en';
    if (pushToggle) pushToggle.checked = settings.pushNotif !== false;
    if (emailToggle) emailToggle.checked = settings.emailNotif !== false;

    // 3. Form Submit save configurations
    settingsForm.addEventListener('submit', (e) => {
      e.preventDefault();

      const themeVal = themeToggle && themeToggle.checked ? 'light' : 'dark';
      const langVal = langSelect ? langSelect.value : 'en';
      const pushVal = pushToggle ? pushToggle.checked : true;
      const emailVal = emailToggle ? emailToggle.checked : true;

      // Save to storage
      SettingsService.savePreference('theme', themeVal);
      SettingsService.savePreference('language', langVal);
      SettingsService.savePreference('pushNotif', pushVal);
      SettingsService.savePreference('emailNotif', emailVal);

      App.showToast('Configurations saved successfully!', 'success');
    });
  }
});

