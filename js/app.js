/**
 * Happenenis.co - Core Application Module
 * Global controls, page header/footer loader, notifications panel, settings init
 */

document.addEventListener('DOMContentLoaded', () => {
  App.init();
});

const App = {
  currentUser: null,

  init() {
    // 1. Inject Page Loader Screen
    this.injectLoader();

    // 2. Fetch current session
    this.currentUser = StorageService.get(STORAGE_KEYS.SESSION);

    // 3. Initialize UI modules
    this.initNavbar();
    this.initTheme();
    this.initToastContainer();
    this.initLanguage();

    // 4. Page specific routing / load triggers
    this.initLandingPage();
    this.initAdminPage();

    // 5. Setup Reveal Observers and button ripples
    this.initScrollReveal();
    this.initButtonRipples();
    this.initPageExitTransitions();

    // 6. Apply body entrance animation
    document.body.classList.add('page-fade-enter');
  },

  // Inject beautiful Apple-style page loader screen
  injectLoader() {
    const loader = document.createElement('div');
    loader.className = 'page-loader';
    loader.id = 'global-page-loader';
    loader.innerHTML = `
      <div class="loader-logo">Happenenis<span>.co</span></div>
      <div class="loader-bar">
        <div class="loader-progress" id="global-loader-progress"></div>
      </div>
    `;
    document.body.prepend(loader);

    const progress = document.getElementById('global-loader-progress');
    
    // Simulate luxury load steps
    setTimeout(() => { if (progress) progress.style.width = '30%'; }, 50);
    setTimeout(() => { if (progress) progress.style.width = '70%'; }, 180);
    setTimeout(() => { if (progress) progress.style.width = '100%'; }, 350);

    setTimeout(() => {
      loader.classList.add('fade-out');
      setTimeout(() => loader.remove(), 400);
    }, 700);
  },

  // Viewport Intersection Observer for scroll fades
  initScrollReveal() {
    const sections = document.querySelectorAll('section, .event-card, .metric-card, .dashboard-panel, .form-container');
    sections.forEach(s => {
      if (!s.classList.contains('reveal')) {
        s.classList.add('reveal');
      }
    });

    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('active');
        }
      });
    }, { threshold: 0.05 });

    document.querySelectorAll('.reveal').forEach(el => observer.observe(el));
  },

  // Soft Ripple waves on button clicks
  initButtonRipples() {
    document.addEventListener('mousedown', (e) => {
      const btn = e.target.closest('.btn');
      if (btn) {
        const rect = btn.getBoundingClientRect();
        const ripple = document.createElement('span');
        ripple.className = 'ripple';
        const size = Math.max(rect.width, rect.height);
        ripple.style.width = ripple.style.height = `${size}px`;
        
        const x = e.clientX - rect.left - size / 2;
        const y = e.clientY - rect.top - size / 2;
        ripple.style.left = `${x}px`;
        ripple.style.top = `${y}px`;
        
        btn.appendChild(ripple);
        
        setTimeout(() => {
          ripple.remove();
        }, 550);
      }
    });
  },

  // Page Exit Scale/Fade Exit Transitions
  initPageExitTransitions() {
    document.addEventListener('click', (e) => {
      const a = e.target.closest('a');
      
      if (a && a.href && 
          a.href.startsWith(window.location.origin) && 
          !a.hash && 
          !a.target && 
          !a.getAttribute('download') &&
          !a.href.includes('#') &&
          a.getAttribute('href') !== '#') {
        
        e.preventDefault();
        document.body.classList.add('page-fade-exit');
        
        setTimeout(() => {
          window.location.href = a.href;
        }, 280);
      }
    });
  },

  // Dynamic Navigation Header setup
  initNavbar() {
    const header = document.querySelector('header');
    if (!header) return;

    const isLanding = window.location.pathname.endsWith('index.html') || window.location.pathname === '/' || window.location.pathname.endsWith('/');
    const dashboardLink = this.currentUser && this.currentUser.isOrganizer 
      ? 'organizer-dashboard.html' 
      : 'explore.html';

    let navActionsContent = '';

    if (this.currentUser) {
      const unreadCount = this.getUnreadNotificationsCount();
      const dotStyle = unreadCount > 0 ? 'style="display: block;"' : '';

      navActionsContent = `
        <button class="nav-notif-btn" id="notif-btn" title="Notifications">
          <i class="far fa-bell"></i>
          <span class="badge-dot" ${dotStyle}></span>
        </button>
        
        <div class="nav-profile">
          <button class="nav-avatar-btn" id="avatar-btn">
            <img src="${this.currentUser.photo || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=80&q=80'}" alt="${this.currentUser.name}">
            <span>${this.currentUser.name.split(' ')[0]}</span>
            <i class="fas fa-chevron-down" style="font-size: 0.75rem;"></i>
          </button>
          
          <div class="profile-dropdown" id="profile-dropdown">
            <div class="dropdown-user-info">
              <h4>${this.currentUser.name}</h4>
              <span>${this.currentUser.email}</span>
            </div>
            <a href="profile.html" class="dropdown-item">
              <i class="far fa-user"></i> My Profile
            </a>
            <a href="wallet.html" class="dropdown-item">
              <i class="fas fa-ticket-alt"></i> Ticket Wallet
            </a>
            ${this.currentUser.isOrganizer 
              ? `<a href="organizer-dashboard.html" class="dropdown-item"><i class="fas fa-chart-line"></i> Organizer Dashboard</a>`
              : `<a href="index.html#pricing" class="dropdown-item"><i class="fas fa-store"></i> Become Organizer</a>`
            }
            <a href="settings.html" class="dropdown-item">
              <i class="fas fa-cog"></i> Settings
            </a>
            <a href="#" class="dropdown-item logout-btn" id="logout-link">
              <i class="fas fa-sign-out-alt"></i> Log Out
            </a>
          </div>
        </div>
      `;
    } else {
      navActionsContent = `
        <a href="login.html" class="btn btn-secondary btn-sm">Log In</a>
        <a href="signup.html" class="btn btn-primary btn-sm">Sign Up</a>
      `;
    }

    const navbarHTML = `
      <nav class="navbar" id="main-navbar" style="opacity: 0; transform: translateY(-10px); transition: transform 0.4s var(--ease-premium), opacity 0.4s var(--ease-premium);">
        <div class="container">
          <a href="index.html" class="logo">
            Happenenis<span>.co</span>
          </a>
          
          <div class="nav-menu">
            <a href="home.html" class="nav-link ${this.getActiveClass('home.html')}">Home</a>
            <a href="explore.html" class="nav-link ${this.getActiveClass('explore.html')}">Explore</a>
            ${this.currentUser && this.currentUser.isOrganizer 
              ? `<a href="organizer-dashboard.html" class="nav-link ${this.getActiveClass('organizer-dashboard.html')}">Dashboard</a>`
              : ''
            }
            <a href="settings.html" class="nav-link ${this.getActiveClass('settings.html')}">Settings</a>
          </div>
          
          <div class="nav-actions">
            <div class="nav-search">
              <i class="fas fa-search"></i>
              <input type="text" id="nav-search-input" placeholder="Search events..." onkeydown="App.handleNavSearch(event)">
            </div>
            ${navActionsContent}
            <button class="menu-trigger" id="mobile-menu-trigger" title="Toggle Menu">
              <span></span>
              <span></span>
              <span></span>
            </button>
          </div>
        </div>
      </nav>
      
      <!-- Notifications Drawer -->
      ${this.currentUser ? `
      <div class="notif-drawer" id="notif-drawer">
        <div class="notif-drawer-header">
          <h3>Notifications</h3>
          <button class="clear-all-notifs" id="clear-notifs-btn">Clear All</button>
        </div>
        <div class="notif-drawer-list" id="notif-list-container">
          <!-- Populated by JS -->
        </div>
      </div>
      ` : ''}
      
      <!-- Responsive Mobile overlay menu -->
      <div class="nav-mobile-overlay" id="mobile-overlay">
        <div class="nav-search" style="display: flex;">
          <i class="fas fa-search"></i>
          <input type="text" id="nav-mobile-search-input" placeholder="Search events..." onkeydown="App.handleNavSearch(event)">
        </div>
        <div class="nav-menu">
          <a href="home.html" class="nav-link">Home</a>
          <a href="explore.html" class="nav-link">Explore</a>
          ${this.currentUser ? `
            <a href="profile.html" class="nav-link">My Profile</a>
            <a href="wallet.html" class="nav-link">Ticket Wallet</a>
            ${this.currentUser.isOrganizer 
              ? `<a href="organizer-dashboard.html" class="nav-link">Organizer Dashboard</a>`
              : `<a href="index.html#pricing" class="nav-link">Become Organizer</a>`
            }
            <a href="settings.html" class="nav-link">Settings</a>
            <a href="#" class="nav-link logout-btn" id="mobile-logout-link" style="color: var(--color-danger);">Log Out</a>
          ` : `
            <a href="login.html" class="nav-link">Log In</a>
            <a href="signup.html" class="nav-link">Sign Up</a>
          `}
        </div>
      </div>
    `;

    header.innerHTML = navbarHTML;

    // Fade in Navbar after load
    setTimeout(() => {
      const nav = document.getElementById('main-navbar');
      if (nav) {
        nav.style.opacity = '1';
        nav.style.transform = 'translateY(0)';
      }
    }, 150);

    // Attach Sticky Navbar Scroll Event
    window.addEventListener('scroll', () => {
      const navbar = document.getElementById('main-navbar');
      if (window.scrollY > 50) {
        navbar.classList.add('scrolled');
      } else {
        navbar.classList.remove('scrolled');
      }
    });

    this.setupNavbarInteractions();
  },

  // Manage UI toggles (dropdowns, mobile overlays)
  setupNavbarInteractions() {
    const avatarBtn = document.getElementById('avatar-btn');
    const profileDropdown = document.getElementById('profile-dropdown');
    const notifBtn = document.getElementById('notif-btn');
    const notifDrawer = document.getElementById('notif-drawer');
    const mobileMenuTrigger = document.getElementById('mobile-menu-trigger');
    const mobileOverlay = document.getElementById('mobile-overlay');

    if (avatarBtn && profileDropdown) {
      avatarBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        profileDropdown.classList.toggle('show');
        if (notifDrawer) notifDrawer.classList.remove('show');
      });
    }

    if (notifBtn && notifDrawer) {
      notifBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const isShown = notifDrawer.classList.contains('show');
        
        if (isShown) {
          notifDrawer.classList.remove('show');
        } else {
          notifDrawer.classList.add('show');
          if (profileDropdown) profileDropdown.classList.remove('show');
          this.renderNotifications();
        }
      });
    }

    if (mobileMenuTrigger && mobileOverlay) {
      mobileMenuTrigger.addEventListener('click', () => {
        mobileMenuTrigger.classList.toggle('active');
        mobileOverlay.classList.toggle('active');
        document.body.classList.toggle('no-scroll');
      });
    }

    document.addEventListener('click', () => {
      if (profileDropdown) profileDropdown.classList.remove('show');
      if (notifDrawer) notifDrawer.classList.remove('show');
    });

    // Hook Log Out Link
    const logoutLink = document.getElementById('logout-link');
    const mobileLogoutLink = document.getElementById('mobile-logout-link');
    const performLogout = (e) => {
      e.preventDefault();
      StorageService.remove(STORAGE_KEYS.SESSION);
      this.showToast('Logged out successfully', 'success');
      setTimeout(() => {
        window.location.href = 'index.html';
      }, 1000);
    };

    if (logoutLink) logoutLink.addEventListener('click', performLogout);
    if (mobileLogoutLink) mobileLogoutLink.addEventListener('click', performLogout);

    // Notifications Clear Button
    const clearNotifsBtn = document.getElementById('clear-notifs-btn');
    if (clearNotifsBtn) {
      clearNotifsBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.clearAllNotifications();
      });
    }
  },

  // Live Navigation Search
  handleNavSearch(e) {
    if (e.key === 'Enter') {
      const query = e.target.value.trim();
      if (query) {
        window.location.href = `explore.html?q=${encodeURIComponent(query)}`;
      }
    }
  },

  // Active Link Highlight
  getActiveClass(pageName) {
    const path = window.location.pathname;
    return path.endsWith(pageName) ? 'active' : '';
  },

  // Theme Management
  initTheme() {
    const settings = StorageService.get(STORAGE_KEYS.SETTINGS) || {};
    if (settings.theme === 'light') {
      document.body.classList.add('light-theme');
    } else {
      document.body.classList.remove('light-theme');
    }
  },

  // Language Dictionary Setup
  initLanguage() {
    const settings = StorageService.get(STORAGE_KEYS.SETTINGS) || {};
    this.currentLanguage = settings.language || 'en';
  },

  // Initialize Global Toast Container
  initToastContainer() {
    if (!document.getElementById('toast-container')) {
      const container = document.createElement('div');
      container.id = 'toast-container';
      container.className = 'toast-container';
      document.body.appendChild(container);
    }
  },

  // Trigger Toast Notification
  showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    
    let iconClass = 'fa-info-circle';
    if (type === 'success') iconClass = 'fa-check-circle';
    if (type === 'error') iconClass = 'fa-exclamation-circle';

    toast.innerHTML = `
      <div style="display: flex; align-items: center; gap: 10px;">
        <i class="fas ${iconClass}"></i>
        <span>${message}</span>
      </div>
      <i class="fas fa-times toast-close"></i>
      <div class="toast-progress"></div>
    `;

    container.appendChild(toast);

    // Auto-remove toast after 4s
    const timeoutId = setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateX(50px)';
      setTimeout(() => toast.remove(), 300);
    }, 4000);

    // Close button event
    toast.querySelector('.toast-close').addEventListener('click', () => {
      clearTimeout(timeoutId);
      toast.remove();
    });
  },

  // Notifications drawer updates
  getUnreadNotificationsCount() {
    if (!this.currentUser) return 0;
    const notifications = StorageService.get(STORAGE_KEYS.NOTIFICATIONS) || [];
    return notifications.filter(n => n.userId === this.currentUser.id && !n.read).length;
  },

  renderNotifications() {
    const container = document.getElementById('notif-list-container');
    if (!container) return;

    const notifications = StorageService.get(STORAGE_KEYS.NOTIFICATIONS) || [];
    const userNotifs = notifications
      .filter(n => n.userId === this.currentUser.id)
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

    if (userNotifs.length === 0) {
      container.innerHTML = `<div class="notif-empty">No new notifications</div>`;
      return;
    }

    container.innerHTML = userNotifs.map(n => {
      const timeStr = this.formatTimeAgo(n.timestamp);
      return `
        <div class="notif-item ${n.read ? '' : 'unread'}" onclick="App.markNotifRead('${n.id}')">
          <h4>${n.title}</h4>
          <p>${n.message}</p>
          <span>${timeStr}</span>
        </div>
      `;
    }).join('');

    // Update notifications badge indicators
    const badge = document.querySelector('.nav-notif-btn .badge-dot');
    if (badge) badge.style.display = this.getUnreadNotificationsCount() > 0 ? 'block' : 'none';
  },

  markNotifRead(id) {
    const notifications = StorageService.get(STORAGE_KEYS.NOTIFICATIONS) || [];
    const updated = notifications.map(n => {
      if (n.id === id) n.read = true;
      return n;
    });
    StorageService.set(STORAGE_KEYS.NOTIFICATIONS, updated);
    this.renderNotifications();
  },

  clearAllNotifications() {
    if (!this.currentUser) return;
    const notifications = StorageService.get(STORAGE_KEYS.NOTIFICATIONS) || [];
    const remaining = notifications.filter(n => n.userId !== this.currentUser.id);
    StorageService.set(STORAGE_KEYS.NOTIFICATIONS, remaining);
    
    this.renderNotifications();
    this.showToast('All notifications cleared', 'success');
  },

  formatTimeAgo(dateStr) {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now - date;
    const diffSec = Math.floor(diffMs / 1000);
    const diffMin = Math.floor(diffSec / 60);
    const diffHr = Math.floor(diffMin / 60);
    const diffDays = Math.floor(diffHr / 24);

    if (diffSec < 60) return 'Just now';
    if (diffMin < 60) return `${diffMin}m ago`;
    if (diffHr < 24) return `${diffHr}h ago`;
    return `${diffDays}d ago`;
  },

  // Landing Page Loader Logic (No-Inline compliance)
  initLandingPage() {
    const featuredContainer = document.getElementById('featured-events-container');
    const trendingContainer = document.getElementById('trending-events-container');
    
    // Only execute on landing page
    if (!featuredContainer && !trendingContainer) return;

    // Load event grids
    const allEvents = EventsService.getAllEvents();

    if (featuredContainer) {
      EventsService.renderEventGrid(allEvents, featuredContainer, 5);
      this.initCarousel('featured-carousel-container', 'featured-events-container');
    }

    if (trendingContainer) {
      const trendingEvents = allEvents.filter(e => e.isTrending);
      EventsService.renderEventGrid(trendingEvents, trendingContainer);
    }

    // Apply translations based on settings
    const settings = StorageService.get(STORAGE_KEYS.SETTINGS) || {};
    SettingsService.applyTranslations(settings.language || 'en');

    // Setup simulated payment modal trigger actions
    const becomeBtn = document.getElementById('become-organizer-btn');
    const modal = document.getElementById('payment-modal');
    const closeModal = document.getElementById('close-modal-btn');
    const paymentForm = document.getElementById('payment-form');

    if (becomeBtn && modal) {
      becomeBtn.addEventListener('click', (e) => {
        e.preventDefault();
        const session = StorageService.get(STORAGE_KEYS.SESSION);
        if (!session) {
          this.showToast('Please log in to activate organizer dashboard', 'error');
          setTimeout(() => window.location.href = 'login.html', 1200);
          return;
        }
        modal.style.display = 'flex';
      });
    }

    if (closeModal && modal) {
      closeModal.addEventListener('click', () => {
        modal.style.display = 'none';
      });
    }

    if (paymentForm) {
      paymentForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const session = StorageService.get(STORAGE_KEYS.SESSION);
        
        this.showToast('Authorizing mock credentials...', 'info');
        
        setTimeout(() => {
          const res = OrganizerService.subscribeToOrganizer(session.id);
          if (res.success) {
            this.showToast('Organizer account unlocked successfully!', 'success');
            modal.style.display = 'none';
            setTimeout(() => {
              window.location.href = 'organizer-dashboard.html';
            }, 1200);
          } else {
            this.showToast('Payment processing failed. Try again.', 'error');
          }
        }, 1500);
      });
    }
  },

  initAdminPage() {
    const totalUsersEl = document.getElementById('admin-total-users');
    if (!totalUsersEl) return;

    const users = StorageService.get(STORAGE_KEYS.USERS) || [];
    const events = StorageService.get(STORAGE_KEYS.EVENTS) || [];
    const bookings = StorageService.get(STORAGE_KEYS.BOOKINGS) || [];

    // Calculate total volume
    const volume = bookings.reduce((sum, b) => b.status !== 'cancelled' ? sum + b.totalPaid : sum, 0);

    totalUsersEl.innerText = users.length;
    document.getElementById('admin-total-events').innerText = events.length;
    document.getElementById('admin-total-bookings').innerText = bookings.length;
    document.getElementById('admin-total-volume').innerText = `$${volume.toFixed(2)}`;

    // Populate accounts table
    const tbody = document.getElementById('admin-users-tbody');
    if (tbody) {
      tbody.innerHTML = users.map(u => {
        const dateStr = u.created_at ? new Date(u.created_at).toLocaleDateString() : '2026-07-09';
        const roleText = u.isOrganizer 
          ? '<span class="badge" style="border-color: var(--color-orange); color: var(--color-orange); font-weight: 700;">PRO HOST</span>' 
          : '<span class="badge">ATTENDEE</span>';

        return `
          <tr>
            <td style="font-family: monospace; font-weight: 600;">${u.id}</td>
            <td style="font-weight: 600;">${u.name}</td>
            <td>${u.email}</td>
            <td>${roleText}</td>
            <td>${u.favorites ? u.favorites.length : 0} saved</td>
            <td>${dateStr}</td>
          </tr>
        `;
      }).join('');
      this.animateTableRows(tbody);
    }
  },

  animateCounter(elementId, targetValue, duration = 1000, prefix = '') {
    const el = document.getElementById(elementId);
    if (!el) return;
    
    let start = 0;
    const startTime = performance.now();
    
    function update(currentTime) {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const easeProgress = progress * (2 - progress); // easeOutQuad
      const currentVal = start + (targetValue - start) * easeProgress;
      
      if (prefix === '$') {
        el.innerText = `${prefix}${currentVal.toFixed(2)}`;
      } else {
        el.innerText = Math.floor(currentVal).toLocaleString();
      }
      
      if (progress < 1) {
        requestAnimationFrame(update);
      } else {
        if (prefix === '$') {
          el.innerText = `${prefix}${targetValue.toFixed(2)}`;
        } else {
          el.innerText = targetValue.toLocaleString();
        }
      }
    }
    requestAnimationFrame(update);
  },

  animateTableRows(tbody) {
    if (!tbody) return;
    const rows = tbody.querySelectorAll('tr');
    rows.forEach((tr, index) => {
      tr.classList.add('fade-row');
      // Trigger a browser reflow
      void tr.offsetWidth;
      setTimeout(() => {
        tr.classList.add('visible');
      }, index * 60);
    });
  },

  initCarousel(containerId, trackId) {
    const container = document.getElementById(containerId);
    const track = document.getElementById(trackId);
    if (!container || !track) return;

    let isDragging = false;
    let startX = 0;
    let currentTranslate = 0;
    let prevTranslate = 0;
    let animationID = 0;
    let currentIndex = 0;
    let autoSlideInterval;

    const getSlideWidth = () => {
      const firstChild = track.children[0];
      return firstChild ? firstChild.offsetWidth + 24 : 340;
    };

    const startAutoSlide = () => {
      autoSlideInterval = setInterval(() => {
        const slidesCount = track.children.length;
        if (slidesCount <= 1) return;
        currentIndex = (currentIndex + 1) % slidesCount;
        slideToIndex(currentIndex);
      }, 4500);
    };

    const stopAutoSlide = () => {
      clearInterval(autoSlideInterval);
    };

    const slideToIndex = (index) => {
      const slidesCount = track.children.length;
      if (index < 0) index = slidesCount - 1;
      if (index >= slidesCount) index = 0;
      
      currentIndex = index;
      currentTranslate = -currentIndex * getSlideWidth();
      prevTranslate = currentTranslate;
      track.style.transform = `translateX(${currentTranslate}px)`;
    };

    const dragStart = (e) => {
      isDragging = true;
      startX = getPositionX(e);
      stopAutoSlide();
      track.style.transition = 'none';
      track.style.cursor = 'grabbing';
      animationID = requestAnimationFrame(animationLoop);
    };

    const dragEnd = () => {
      isDragging = false;
      cancelAnimationFrame(animationID);
      track.style.transition = 'transform 0.5s cubic-bezier(0.25, 1, 0.5, 1)';
      track.style.cursor = 'grab';
      
      const movedBy = currentTranslate - prevTranslate;
      const slideWidth = getSlideWidth();

      if (movedBy < -80 && currentIndex < track.children.length - 1) {
        currentIndex += 1;
      } else if (movedBy > 80 && currentIndex > 0) {
        currentIndex -= 1;
      }

      slideToIndex(currentIndex);
      startAutoSlide();
    };

    const dragMove = (e) => {
      if (!isDragging) return;
      const currentX = getPositionX(e);
      const diff = currentX - startX;
      currentTranslate = prevTranslate + diff;
    };

    const getPositionX = (e) => {
      return e.type.includes('touch') ? e.touches[0].clientX : e.clientX;
    };

    const animationLoop = () => {
      track.style.transform = `translateX(${currentTranslate}px)`;
      if (isDragging) requestAnimationFrame(animationLoop);
    };

    track.addEventListener('mousedown', dragStart);
    track.addEventListener('touchstart', dragStart, { passive: true });
    
    window.addEventListener('mouseup', dragEnd);
    track.addEventListener('touchend', dragEnd);

    track.addEventListener('mousemove', dragMove);
    track.addEventListener('touchmove', dragMove, { passive: true });

    container.addEventListener('mouseenter', stopAutoSlide);
    container.addEventListener('mouseleave', startAutoSlide);

    setTimeout(() => {
      slideToIndex(0);
      startAutoSlide();
    }, 1200);
  }
};

