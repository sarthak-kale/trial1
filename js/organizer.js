/**
 * Happenenis.co - Organizer Engine
 * Handles organizer payment simulation, dashboard metrics, and bookings reporting
 */

const OrganizerService = {
  // Subscribe user to become organizer
  subscribeToOrganizer(userId) {
    let users = StorageService.get(STORAGE_KEYS.USERS) || [];
    const index = users.findIndex(u => u.id === userId);

    if (index !== -1) {
      users[index].isOrganizer = true;
      StorageService.set(STORAGE_KEYS.USERS, users);

      // Update current session
      const session = StorageService.get(STORAGE_KEYS.SESSION);
      if (session && session.id === userId) {
        session.isOrganizer = true;
        StorageService.set(STORAGE_KEYS.SESSION, session);
        App.currentUser = session;
      }

      // Add subscription success notification
      this.sendSubscriptionNotification(userId);

      return { success: true };
    }
    return { success: false, message: 'User not found' };
  },

  // Notification for subscription
  sendSubscriptionNotification(userId) {
    const notifications = StorageService.get(STORAGE_KEYS.NOTIFICATIONS) || [];
    notifications.push({
      id: 'nt-' + Math.floor(Math.random() * 1000000),
      userId: userId,
      type: 'organizer_updates',
      title: 'Organizer Account Unlocked!',
      message: 'Welcome to the organizer network. You now have full access to dashboard, events editor, and real-time scanner tools.',
      timestamp: new Date().toISOString(),
      read: false
    });
    StorageService.set(STORAGE_KEYS.NOTIFICATIONS, notifications);
  },

  // Calculate statistics for organizer dashboard
  getDashboardStats(organizerId) {
    const events = StorageService.get(STORAGE_KEYS.EVENTS) || [];
    const bookings = StorageService.get(STORAGE_KEYS.BOOKINGS) || [];
    
    // Filter events owned by organizer
    const orgEvents = events.filter(e => e.organizerId === organizerId);
    const orgEventIds = orgEvents.map(e => e.id);

    // Filter bookings belonging to organizer's events
    const orgBookings = bookings.filter(b => orgEventIds.includes(b.eventId));

    // Calculate metrics
    let totalRevenue = 0;
    let ticketsSold = 0;
    let views = 0;

    orgEvents.forEach(evt => {
      // Tickets Sold
      evt.ticketTypes.forEach(t => {
        ticketsSold += (t.sold || 0);
      });
      views += (evt.views || 0);
    });

    orgBookings.forEach(b => {
      if (b.status !== 'cancelled') {
        totalRevenue += b.totalPaid;
      }
    });

    return {
      revenue: totalRevenue,
      bookingsCount: orgBookings.length,
      ticketsSold: ticketsSold,
      eventsCreated: orgEvents.length,
      viewsCount: views,
      recentBookings: orgBookings.sort((a, b) => new Date(b.bookingDate) - new Date(a.bookingDate)).slice(0, 5),
      eventsList: orgEvents
    };
  },

  // Fetch attendees list for organizer's events
  getAttendeesList(organizerId) {
    const events = StorageService.get(STORAGE_KEYS.EVENTS) || [];
    const bookings = StorageService.get(STORAGE_KEYS.BOOKINGS) || [];
    const users = StorageService.get(STORAGE_KEYS.USERS) || [];

    const orgEventIds = events.filter(e => e.organizerId === organizerId).map(e => e.id);
    const orgBookings = bookings.filter(b => orgEventIds.includes(b.eventId));

    return orgBookings.map(b => {
      const attendeeUser = users.find(u => u.id === b.userId);
      return {
        bookingId: b.id,
        attendeeName: attendeeUser ? attendeeUser.name : 'Guest User',
        attendeeEmail: attendeeUser ? attendeeUser.email : 'guest@example.com',
        eventName: b.eventName,
        ticketType: b.ticketType,
        quantity: b.quantity,
        totalPaid: b.totalPaid,
        bookingDate: b.bookingDate,
        status: b.status
      };
    }).sort((a, b) => new Date(b.bookingDate) - new Date(a.bookingDate));
  }
};

// Bind Organizer UI on Load (No inline JavaScript compliance)
document.addEventListener('DOMContentLoaded', () => {
  const path = window.location.pathname;

  // Global Route Guard Check for Organizer pages
  const isOrganizerPage = document.getElementById('organizer-welcome') || 
                           document.getElementById('create-event-form') || 
                           document.getElementById('manage-events-tbody') ||
                           (path.endsWith('analytics.html') && document.getElementById('revenue-canvas')) ||
                           (path.endsWith('scanner.html') && document.getElementById('scan-booking-select'));

  if (isOrganizerPage) {
    const session = AuthService.checkAuth(true); // Must be logged in and isOrganizer = true
    if (!session) return; // checkAuth handles redirect

    // Display custom greeting name on dashboard header
    const welcomeHeader = document.getElementById('organizer-welcome');
    if (welcomeHeader) welcomeHeader.innerText = `${session.name}'s Dashboard`;
  }

  // ==========================================
  // 1. ORGANIZER-DASHBOARD.HTML INITIALIZER
  // ==========================================
  const recentBookingsTbody = document.getElementById('dashboard-recent-bookings');
  if (recentBookingsTbody) {
    const session = StorageService.get(STORAGE_KEYS.SESSION);
    const stats = OrganizerService.getDashboardStats(session.id);

    // Populate widgets with counter animations
    App.animateCounter('stat-revenue', stats.revenue, 1200, '$');
    App.animateCounter('stat-tickets', stats.ticketsSold, 1000);
    App.animateCounter('stat-events', stats.eventsCreated, 800);
    App.animateCounter('stat-views', stats.viewsCount, 1400);

    // Render bookings table rows
    if (stats.recentBookings.length === 0) {
      recentBookingsTbody.innerHTML = `
        <tr>
          <td colspan="8" style="text-align: center; color: var(--text-secondary); padding: 30px;">
            No tickets booked yet for your events.
          </td>
        </tr>
      `;
    } else {
      recentBookingsTbody.innerHTML = stats.recentBookings.map(b => {
        const dateStr = EventsService.formatEventDate(b.bookingDate);
        let badgeStyle = '';
        if (b.status === 'used') {
          badgeStyle = '<span class="badge" style="background-color: rgba(160,160,160,0.1); color: var(--text-secondary);">SCANNED</span>';
        } else {
          badgeStyle = '<span class="badge badge-primary">ACTIVE</span>';
        }

        return `
          <tr>
            <td style="font-family: monospace; font-weight: 600;">${b.id}</td>
            <td>${b.qrCodeData ? b.qrCodeData.split('-')[1] || 'Guest' : 'Guest'}</td> <!-- Dummy username resolver -->
            <td style="font-weight: 600;">${b.eventName}</td>
            <td>${b.ticketType}</td>
            <td>${b.quantity}x</td>
            <td style="font-weight: 700; color: var(--color-orange);">$${b.totalPaid}</td>
            <td>${dateStr}</td>
            <td>${badgeStyle}</td>
          </tr>
        `;
      }).join('');
      App.animateTableRows(recentBookingsTbody);
    }
  }

  // ==========================================
  // 2. CREATE-EVENT.HTML INITIALIZER
  // ==========================================
  const createEventForm = document.getElementById('create-event-form');
  const tiersContainer = document.getElementById('event-ticket-tiers-container');
  const addTierBtn = document.getElementById('add-tier-btn');

  if (createEventForm && tiersContainer && addTierBtn) {
    // Add dynamic tier input block
    addTierBtn.addEventListener('click', () => {
      const tierId = 'tier-' + Math.floor(Math.random() * 100000);
      const row = document.createElement('div');
      row.className = 'form-row tier-row';
      row.id = tierId;
      row.style.cssText = 'background-color: var(--bg-secondary); padding: 20px; border-radius: var(--radius-md); border: 1px solid var(--border-color); align-items: flex-end; margin-bottom: 0;';

      row.innerHTML = `
        <div class="form-group" style="margin-bottom: 0;">
          <label class="form-label">Tier Name</label>
          <input type="text" class="form-control tier-name" placeholder="VIP Pass" required style="background-color: var(--bg-primary);">
        </div>
        <div class="form-group" style="margin-bottom: 0;">
          <label class="form-label">Price ($)</label>
          <input type="number" class="form-control tier-price" min="0" placeholder="149" required style="background-color: var(--bg-primary);">
        </div>
        <div class="form-group" style="margin-bottom: 0;">
          <label class="form-label">Capacity</label>
          <input type="number" class="form-control tier-capacity" min="1" placeholder="50" required style="background-color: var(--bg-primary);">
        </div>
        <button type="button" class="btn btn-danger delete-tier-btn" style="width: auto; height: 48px; padding: 0 16px; border-radius: var(--radius-md);" onclick="document.getElementById('${tierId}').remove()"><i class="far fa-trash-alt"></i></button>
      `;

      tiersContainer.appendChild(row);
      App.showToast('New ticket tier row added', 'success');
    });

    // Form submission
    createEventForm.addEventListener('submit', (e) => {
      e.preventDefault();

      // Gather tiers inputs
      const tierRows = document.querySelectorAll('.tier-row');
      const ticketTypes = [];

      tierRows.forEach(row => {
        const name = row.querySelector('.tier-name').value;
        const price = parseFloat(row.querySelector('.tier-price').value);
        const capacity = parseInt(row.querySelector('.tier-capacity').value);

        ticketTypes.push({
          name: name,
          price: price,
          capacity: capacity,
          sold: 0
        });
      });

      if (ticketTypes.length === 0) {
        App.showToast('Please add at least one ticket tier pricing', 'error');
        return;
      }

      // Gather base inputs
      const eventData = {
        title: document.getElementById('evt-title').value,
        category: document.getElementById('evt-category').value,
        description: document.getElementById('evt-description').value,
        banner: document.getElementById('evt-banner').value,
        venue: document.getElementById('evt-venue').value,
        city: document.getElementById('evt-city').value,
        date: document.getElementById('evt-date').value,
        time: document.getElementById('evt-time').value,
        ticketTypes: ticketTypes
      };

      App.showToast('Publishing event listing...', 'info');

      setTimeout(() => {
        EventsService.createEvent(eventData);
        App.showToast('Event published successfully!', 'success');
        setTimeout(() => {
          window.location.href = 'manage-events.html';
        }, 1200);
      }, 1500);
    });
  }

  // ==========================================
  // 3. MANAGE-EVENTS.HTML INITIALIZER
  // ==========================================
  const manageEventsTbody = document.getElementById('manage-events-tbody');
  if (manageEventsTbody) {
    const session = StorageService.get(STORAGE_KEYS.SESSION);

    const renderManageList = () => {
      const stats = OrganizerService.getDashboardStats(session.id);
      const events = stats.eventsList;

      document.getElementById('events-count').innerText = `${events.length} events published`;

      if (events.length === 0) {
        manageEventsTbody.innerHTML = `
          <tr>
            <td colspan="7" style="text-align: center; color: var(--text-secondary); padding: 45px 0;">
              No events hosted yet. <a href="create-event.html" class="accent-color">Create your first event</a>.
            </td>
          </tr>
        `;
        return;
      }

      manageEventsTbody.innerHTML = events.map(e => {
        const dateStr = EventsService.formatEventDate(e.date);
        
        // Sum total capacity and sales
        let sold = 0;
        let cap = 0;
        e.ticketTypes.forEach(t => {
          sold += t.sold || 0;
          cap += t.capacity;
        });

        return `
          <tr>
            <td>
              <img src="${e.banner}" alt="${e.title}" style="width: 70px; height: 45px; object-fit: cover; border-radius: var(--radius-sm); border: 1px solid var(--border-color);">
            </td>
            <td style="font-weight: 600; font-size: 0.95rem;">${e.title}</td>
            <td><span class="badge">${e.category}</span></td>
            <td>${e.city}</td>
            <td>
              <div>${dateStr}</div>
              <div style="font-size: 0.8rem; color: var(--text-secondary);">${e.time}</div>
            </td>
            <td>
              <div style="font-weight: 700; color: var(--text-primary);">${sold} / ${cap}</div>
              <div style="font-size: 0.75rem; color: var(--text-secondary);">${Math.round((sold/cap)*100)}% filled</div>
            </td>
            <td>
              <button class="btn btn-danger btn-sm" style="width: auto; padding: 6px 12px;" onclick="window.DeleteHostEvent('${e.id}')"><i class="far fa-trash-alt"></i> Delete</button>
            </td>
          </tr>
        `;
      }).join('');
      App.animateTableRows(manageEventsTbody);
    };

    // Global deletion callback hook
    window.DeleteHostEvent = (id) => {
      if (confirm('Are you sure you want to delete this event listing? All bookings remain registered.')) {
        EventsService.deleteEvent(id);
        App.showToast('Event listing deleted', 'success');
        renderManageList();
      }
    };

    renderManageList();
  }
});

