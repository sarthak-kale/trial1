/**
 * Happenenis.co - Profile Controller
 * Displays attendee settings, purchases, and favorited event listings
 */

const ProfileService = {
  // Update Profile Data
  updateProfile(name, email, photoUrl) {
    const session = StorageService.get(STORAGE_KEYS.SESSION);
    if (!session) return { success: false, message: 'No active session' };

    let users = StorageService.get(STORAGE_KEYS.USERS) || [];
    const index = users.findIndex(u => u.id === session.id);

    if (index !== -1) {
      users[index].name = name.trim();
      users[index].email = email.trim().toLowerCase();
      if (photoUrl) {
        users[index].photo = photoUrl.trim();
      }

      // Save user record
      StorageService.set(STORAGE_KEYS.USERS, users);

      // Refresh session data
      session.name = users[index].name;
      session.email = users[index].email;
      session.photo = users[index].photo;
      StorageService.set(STORAGE_KEYS.SESSION, session);

      // Refresh App instance
      App.currentUser = session;
      App.initNavbar();

      return { success: true, user: users[index] };
    }
    return { success: false, message: 'User record not found' };
  },

  // Get active attendee bookings details
  getAttendeeBookings() {
    const session = StorageService.get(STORAGE_KEYS.SESSION);
    if (!session) return [];
    
    return WalletService.getUserBookings(session.id);
  },

  // Get user saved favorites
  getAttendeeFavorites() {
    const session = StorageService.get(STORAGE_KEYS.SESSION);
    if (!session) return [];

    const users = StorageService.get(STORAGE_KEYS.USERS) || [];
    const currentUser = users.find(u => u.id === session.id);
    
    if (!currentUser || !currentUser.favorites) return [];

    const events = EventsService.getAllEvents();
    return events.filter(e => currentUser.favorites.includes(e.id));
  }
};

// Bind Profile UI on Load (No inline JavaScript compliance)
document.addEventListener('DOMContentLoaded', () => {
  const profileNameInput = document.getElementById('profile-name');
  if (profileNameInput) {
    // Check if user is logged in
    const session = StorageService.get(STORAGE_KEYS.SESSION);
    if (!session) {
      App.showToast('Please log in to view profile details', 'error');
      setTimeout(() => window.location.href = 'login.html', 1000);
      return;
    }

    // Populate elements
    const refreshUserInfo = () => {
      // Inputs
      profileNameInput.value = session.name;
      document.getElementById('profile-email').value = session.email;
      document.getElementById('profile-photo-url').value = session.photo || '';
      
      // Text displays
      document.getElementById('profile-display-name').innerText = session.name;
      document.getElementById('profile-display-email').innerText = session.email;
      document.getElementById('profile-avatar-img').src = session.photo || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80';
    };

    refreshUserInfo();

    // Profile update submit
    const updateForm = document.getElementById('profile-update-form');
    if (updateForm) {
      updateForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const name = profileNameInput.value;
        const email = document.getElementById('profile-email').value;
        const photo = document.getElementById('profile-photo-url').value;

        const res = ProfileService.updateProfile(name, email, photo);
        if (res.success) {
          App.showToast('Profile updated successfully!', 'success');
          // Reload local session copy
          session.name = name;
          session.email = email;
          session.photo = photo;
          refreshUserInfo();
        } else {
          App.showToast(res.message, 'error');
        }
      });
    }

    // Logout button handler
    const logoutBtn = document.getElementById('profile-logout-btn');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', () => {
        AuthService.logout();
      });
    }

    // TAB TRIGGERS LOGIC
    const bookingsBtn = document.getElementById('tab-bookings-btn');
    const favsBtn = document.getElementById('tab-favorites-btn');
    const bookingsContent = document.getElementById('tab-bookings-content');
    const favsContent = document.getElementById('tab-favorites-content');

    const renderBookingsTab = () => {
      const tbody = document.getElementById('bookings-history-tbody');
      if (!tbody) return;

      const bookings = ProfileService.getAttendeeBookings();
      if (bookings.length === 0) {
        tbody.innerHTML = `
          <tr>
            <td colspan="6" style="text-align: center; color: var(--text-secondary); padding: 30px;">
              No tickets purchased yet.
            </td>
          </tr>
        `;
        return;
      }

      tbody.innerHTML = bookings.map(b => {
        const dateStr = EventsService.formatEventDate(b.date);
        
        let badgeStyle = '';
        if (b.status === 'used') {
          badgeStyle = '<span class="badge" style="background-color: rgba(160,160,160,0.1); color: var(--text-secondary);">SCANNED</span>';
        } else if (b.status === 'cancelled') {
          badgeStyle = '<span class="badge" style="background-color: rgba(211,47,47,0.1); color: var(--color-danger);">CANCELLED</span>';
        } else {
          badgeStyle = '<span class="badge badge-primary">ACTIVE</span>';
        }

        return `
          <tr>
            <td style="font-family: monospace; font-weight: 600;">${b.id}</td>
            <td>
              <div style="font-weight: 600;">${b.eventName}</div>
              <div style="font-size: 0.8rem; color: var(--text-secondary);">${b.venue}</div>
            </td>
            <td>${b.ticketType}</td>
            <td>
              <div>${b.quantity}x tickets</div>
              <div style="font-weight: 700; color: var(--color-orange);">$${b.totalPaid}</div>
            </td>
            <td>${badgeStyle}</td>
            <td>
              <a href="wallet.html?id=${b.id}" class="btn btn-secondary btn-sm" style="width: auto; padding: 6px 12px;"><i class="fas fa-ticket-alt"></i> View Pass</a>
            </td>
          </tr>
        `;
      }).join('');
      App.animateTableRows(tbody);
    };

    const renderFavoritesTab = () => {
      const grid = document.getElementById('favorites-events-grid');
      if (!grid) return;

      const favs = ProfileService.getAttendeeFavorites();
      EventsService.renderEventGrid(favs, grid);
    };

    // Trigger defaults
    renderBookingsTab();

    if (bookingsBtn && favsBtn && bookingsContent && favsContent) {
      bookingsBtn.addEventListener('click', () => {
        // Tab highlight
        bookingsBtn.style.borderBottom = '2px solid var(--color-orange)';
        bookingsBtn.style.color = 'var(--text-primary)';
        favsBtn.style.borderBottom = 'none';
        favsBtn.style.color = 'var(--text-secondary)';

        // Panels toggle
        bookingsContent.style.display = 'block';
        favsContent.style.display = 'none';
        
        renderBookingsTab();
      });

      favsBtn.addEventListener('click', () => {
        // Tab highlight
        favsBtn.style.borderBottom = '2px solid var(--color-orange)';
        favsBtn.style.color = 'var(--text-primary)';
        bookingsBtn.style.borderBottom = 'none';
        bookingsBtn.style.color = 'var(--text-secondary)';

        // Panels toggle
        bookingsContent.style.display = 'none';
        favsContent.style.display = 'block';

        renderFavoritesTab();
      });

      // Check hash parameter if loading favorites section directly
      if (window.location.hash === '#favorites-section') {
        favsBtn.click();
      }
    }
  }
});

