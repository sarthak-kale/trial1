/**
 * Happenenis.co - Scanner Controller
 * Simulates ticket barcode scanning and validations
 */

const ScannerService = {
  // Validate ticket code
  validateTicket(bookingId) {
    const bookings = StorageService.get(STORAGE_KEYS.BOOKINGS) || [];
    const bookingIndex = bookings.findIndex(b => b.id === bookingId);

    if (bookingIndex === -1) {
      return {
        status: 'invalid',
        message: 'Invalid Ticket Code. No matching booking found.',
        details: null
      };
    }

    const booking = bookings[bookingIndex];

    if (booking.status === 'used') {
      return {
        status: 'used',
        message: 'Ticket Already Used.',
        details: {
          eventName: booking.eventName,
          ticketType: booking.ticketType,
          quantity: booking.quantity,
          scannedDate: booking.scannedAt || new Date().toISOString()
        }
      };
    }

    if (booking.status === 'cancelled') {
      return {
        status: 'invalid',
        message: 'Ticket Cancelled/Refunded.',
        details: null
      };
    }

    // Success validation: Mark as Used
    booking.status = 'used';
    booking.scannedAt = new Date().toISOString();
    bookings[bookingIndex] = booking;
    StorageService.set(STORAGE_KEYS.BOOKINGS, bookings);

    // Create organizer/attendee notifications
    this.sendValidationNotifications(booking);

    return {
      status: 'valid',
      message: 'Ticket Validated Successfully.',
      details: {
        eventName: booking.eventName,
        ticketType: booking.ticketType,
        quantity: booking.quantity,
        attendeeId: booking.userId
      }
    };
  },

  // Generate notification logs for ticket scans
  sendValidationNotifications(booking) {
    const notifications = StorageService.get(STORAGE_KEYS.NOTIFICATIONS) || [];
    
    // Notify attendee ticket was scanned
    notifications.push({
    const newNotif = {
      id: 'nt-' + Math.floor(Math.random() * 1000000),
      userId: booking.userId,
      type: 'booking_confirmed',
      title: 'Ticket Checked In',
      message: `Your pass for ${booking.eventName} (${booking.ticketType}) has been scanned and checked in. Enjoy the event!`,
      timestamp: new Date().toISOString(),
      read: false
    };
    notifications.push(newNotif);
    StorageService.set(STORAGE_KEYS.NOTIFICATIONS, notifications);
  }
};

// Bind Scanner UI on Load (No inline JavaScript compliance)
document.addEventListener('DOMContentLoaded', () => {
  const scanSelect = document.getElementById('scan-booking-select');
  if (scanSelect) {
    const session = StorageService.get(STORAGE_KEYS.SESSION);
    const events = StorageService.get(STORAGE_KEYS.EVENTS) || [];
    const bookings = StorageService.get(STORAGE_KEYS.BOOKINGS) || [];

    const orgEventIds = events.filter(e => e.organizerId === session.id).map(e => e.id);
    const orgBookings = bookings.filter(b => orgEventIds.includes(b.eventId));

    const populateDropdown = () => {
      // Re-read latest statuses
      const currentBookings = StorageService.get(STORAGE_KEYS.BOOKINGS) || [];
      const currentOrgBookings = currentBookings.filter(b => orgEventIds.includes(b.eventId));

      scanSelect.innerHTML = '<option value="">-- Choose Ticket to Scan --</option>' + 
        currentOrgBookings.map(b => {
          const statusText = b.status === 'used' ? '[SCANNED] ' : '';
          return `<option value="${b.id}">${statusText}${b.id} - ${b.eventName} (${b.ticketType})</option>`;
        }).join('');
    };

    populateDropdown();

    const scannerForm = document.getElementById('scanner-controls-form');
    const statusBanner = document.getElementById('scan-result-banner');
    const historyLog = document.getElementById('scanner-history-log');

    if (scannerForm && statusBanner && historyLog) {
      scannerForm.addEventListener('submit', (e) => {
        e.preventDefault();

        const dropId = scanSelect.value;
        const manualId = document.getElementById('scan-manual-id').value.trim();
        const code = manualId || dropId;

        if (!code) {
          App.showToast('Please select or input a ticket code', 'error');
          return;
        }

        // Animate scanner line
        const laser = document.getElementById('laser-line');
        if (laser) {
          laser.style.animation = 'none';
          void laser.offsetWidth; // Trigger reflow
          laser.style.animation = 'scanningLaser 1s ease-in-out';
        }

        App.showToast('Analyzing code signature...', 'info');

        setTimeout(() => {
          const res = ScannerService.validateTicket(code);

          // Remove all state classes
          statusBanner.className = 'scanner-status';
          statusBanner.style.display = 'block';

          // Set status and messages
          if (res.status === 'valid') {
            statusBanner.classList.add('valid');
            statusBanner.innerHTML = `<i class="fas fa-check-circle"></i> <strong>VALID PASS</strong><br>${res.message}<br>Event: ${res.details.eventName}<br>Seat: ${res.details.quantity}x ${res.details.ticketType}`;
            App.showToast('Ticket validated successfully', 'success');
          } else if (res.status === 'used') {
            statusBanner.classList.add('used');
            statusBanner.innerHTML = `<i class="fas fa-exclamation-triangle"></i> <strong>ALREADY USED</strong><br>${res.message}<br>Event: ${res.details.eventName}<br>Scanned: ${res.details.scannedDate.substring(11,19)}`;
            App.showToast('Ticket already checked in', 'error');
          } else {
            statusBanner.classList.add('invalid');
            statusBanner.innerHTML = `<i class="fas fa-times-circle"></i> <strong>INVALID TICKET</strong><br>${res.message}`;
            App.showToast('Invalid ticket code', 'error');
          }

          // Append to verification log
          const time = new Date().toLocaleTimeString();
          const logEntry = document.createElement('div');
          logEntry.style.cssText = 'padding: 8px 12px; border-radius: var(--radius-sm); border: 1px solid var(--border-color); display: flex; justify-content: space-between; align-items: center; background-color: var(--bg-card);';
          
          let logStatusBadge = '';
          if (res.status === 'valid') {
            logStatusBadge = '<span class="badge" style="border-color: var(--color-orange); color: var(--color-orange);">VALID</span>';
          } else if (res.status === 'used') {
            logStatusBadge = '<span class="badge" style="border-color: var(--text-secondary); color: var(--text-secondary);">USED</span>';
          } else {
            logStatusBadge = '<span class="badge" style="border-color: var(--color-danger); color: var(--color-danger);">INVALID</span>';
          }

          logEntry.innerHTML = `
            <span><strong>${code}</strong> at ${time}</span>
            ${logStatusBadge}
          `;

          // Clear default placeholder text
          if (historyLog.innerHTML.includes('No tickets scanned')) {
            historyLog.innerHTML = '';
          }
          historyLog.insertBefore(logEntry, historyLog.firstChild);

          // Clear manual input and refresh options
          document.getElementById('scan-manual-id').value = '';
          populateDropdown();
        }, 1200);
      });
    }
  }
});
