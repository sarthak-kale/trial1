/**
 * Happenenis.co - Wallet Module
 * Controls ticket listing, download simulations, and canvas QR generation
 */

const WalletService = {
  // Fetch active tickets for current user
  getUserBookings(userId) {
    const bookings = StorageService.get(STORAGE_KEYS.BOOKINGS) || [];
    return bookings.filter(b => b.userId === userId);
  },

  // Generate simulated QR Code on Canvas
  generateQRCode(canvasId, bookingId) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    const size = canvas.width;
    
    // Clear canvas
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, size, size);

    // Dark color for blocks
    ctx.fillStyle = '#0F0F0F';

    const scale = size / 35; // 35x35 Grid

    // Helper to draw Finder Patterns (7x7 blocks)
    function drawFinder(x, y) {
      ctx.fillStyle = '#0F0F0F';
      ctx.fillRect(x * scale, y * scale, 7 * scale, 7 * scale);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect((x + 1) * scale, (y + 1) * scale, 5 * scale, 5 * scale);
      ctx.fillStyle = '#0F0F0F';
      ctx.fillRect((x + 2) * scale, (y + 2) * scale, 3 * scale, 3 * scale);
    }

    // Top-Left Finder
    drawFinder(2, 2);
    // Top-Right Finder
    drawFinder(26, 2);
    // Bottom-Left Finder
    drawFinder(2, 26);

    // Generate random-like pixel grid based on bookingId hash
    let hash = 0;
    for (let i = 0; i < bookingId.length; i++) {
      hash = bookingId.charCodeAt(i) + ((hash << 5) - hash);
    }

    // Populate data blocks
    ctx.fillStyle = '#0F0F0F';
    for (let r = 0; r < 35; r++) {
      for (let c = 0; c < 35; c++) {
        // Skip finder areas
        if ((r < 10 && c < 10) || (r < 10 && c > 24) || (r > 24 && c < 10)) {
          continue;
        }

        // Pseudo-random generation based on mathematical hash
        const val = Math.sin(hash + (r * 19) + (c * 29)) * 10000;
        const fill = (val - Math.floor(val)) > 0.48; // Density setting
        
        if (fill) {
          ctx.fillRect(c * scale, r * scale, scale, scale);
        }
      }
    }
  },

  // Mock download pass action
  downloadTicket(bookingId) {
    App.showToast('Preparing download...', 'info');
    
    setTimeout(() => {
      // Simulate download by creating dummy content file
      const link = document.createElement('a');
      link.href = 'data:text/plain;charset=utf-8,' + encodeURIComponent(`HAPPENENIS.CO DIGITAL PASS\n======================\nTicket ID: ${bookingId}\nValid Entrance Ticket`);
      link.download = `ticket-${bookingId}.txt`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      App.showToast('Pass successfully downloaded to device', 'success');
    }, 1500);
  },

  // Mock share action
  shareTicket(bookingId) {
    const dummyUrl = `${window.location.origin}/ticket-view.html?id=${bookingId}`;
    
    if (navigator.clipboard) {
      navigator.clipboard.writeText(dummyUrl).then(() => {
        App.showToast('Share link copied to clipboard!', 'success');
      }).catch(() => {
        App.showToast('Failed to copy. Try sharing manually.', 'error');
      });
    } else {
      App.showToast('Clipboard not supported. URL: ' + dummyUrl, 'info');
    }
  }
};

// Bind Wallet UI on Load (No inline JavaScript compliance)
document.addEventListener('DOMContentLoaded', () => {
  const passesList = document.getElementById('wallet-passes-list');
  if (passesList) {
    // Check if user is logged in
    const session = StorageService.get(STORAGE_KEYS.SESSION);
    if (!session) {
      App.showToast('Please log in to view Ticket Wallet', 'error');
      setTimeout(() => window.location.href = 'login.html', 1000);
      return;
    }

    const bookings = WalletService.getUserBookings(session.id);
    let selectedBooking = null;

    const renderWalletList = () => {
      if (bookings.length === 0) {
        passesList.innerHTML = `
          <div class="notif-empty" style="background-color: var(--bg-card); border: 1px solid var(--border-color); border-radius: var(--radius-lg); padding: 40px; text-align: center;">
            <i class="fas fa-ticket-alt" style="font-size: 2.5rem; color: var(--color-orange); margin-bottom: 16px; display: block;"></i>
            <h4>No bookings found</h4>
            <p style="margin-top: 8px; color: var(--text-secondary);">Explore our active catalogue to purchase tickets.</p>
          </div>
        `;
        document.getElementById('wallet-preview-panel').style.display = 'none';
        return;
      }

      passesList.innerHTML = bookings.map(b => {
        const isSelected = selectedBooking && selectedBooking.id === b.id ? 'border-color: var(--color-orange);' : '';
        const dateStr = EventsService.formatEventDate(b.date);
        
        let statusBadge = '';
        if (b.status === 'used') {
          statusBadge = '<span class="badge" style="background-color: rgba(160,160,160,0.1); color: var(--text-secondary);">SCANNED</span>';
        } else if (b.status === 'cancelled') {
          statusBadge = '<span class="badge" style="background-color: rgba(211,47,47,0.1); color: var(--color-danger);">CANCELLED</span>';
        } else {
          statusBadge = '<span class="badge badge-primary">ACTIVE</span>';
        }

        return `
          <div class="notif-item animate-fade-in" style="background-color: var(--bg-card); border: 1px solid var(--border-color); border-radius: var(--radius-md); padding: 20px; cursor: pointer; ${isSelected}" onclick="window.WalletSelectPass('${b.id}')">
            <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 8px;">
              <h4 style="font-size: 1.05rem; font-weight: 700; color: var(--text-primary); line-height: 1.3;">${b.eventName}</h4>
              ${statusBadge}
            </div>
            <p style="color: var(--text-secondary); font-size: 0.85rem; margin-bottom: 12px;"><i class="fas fa-map-marker-alt" style="margin-right: 6px;"></i> ${b.venue}</p>
            <div style="display: flex; justify-content: space-between; align-items: center; border-top: 1px solid var(--border-color); padding-top: 12px; font-size: 0.8rem; color: var(--text-secondary);">
              <span>${dateStr} at ${b.time}</span>
              <span style="font-weight: 600; color: var(--text-primary);">${b.quantity}x ${b.ticketType}</span>
            </div>
          </div>
        `;
      }).join('');
    };

    const displayTicketPreview = (booking) => {
      const panel = document.getElementById('wallet-preview-panel');
      if (!panel || !booking) return;

      panel.style.display = 'block';

      // Find event category
      const event = EventsService.getEventById(booking.eventId);
      const cat = event ? event.category.toUpperCase() : 'EVENT';
      
      // Front Face
      document.getElementById('ticket-category').innerText = cat;
      document.getElementById('ticket-title').innerText = booking.eventName;
      document.getElementById('ticket-venue').innerText = booking.venue;
      document.getElementById('ticket-attendee').innerText = session.name;
      document.getElementById('ticket-booking-id').innerText = booking.id;
      document.getElementById('ticket-datetime').innerHTML = `${EventsService.formatEventDate(booking.date)}<br>${booking.time}`;
      document.getElementById('ticket-tier-qty').innerText = `${booking.ticketType} (${booking.quantity}x)`;

      // Back Face
      document.getElementById('ticket-category-back').innerText = cat;
      document.getElementById('ticket-title-back').innerText = booking.eventName;
      document.getElementById('ticket-venue-back').innerText = booking.venue;

      const badge = document.getElementById('ticket-status-badge');
      if (booking.status === 'used') {
        badge.innerText = 'SCANNED';
        badge.className = 'badge';
        badge.style.backgroundColor = 'rgba(160,160,160,0.1)';
        badge.style.color = 'var(--text-secondary)';
      } else if (booking.status === 'cancelled') {
        badge.innerText = 'CANCELLED';
        badge.className = 'badge';
        badge.style.backgroundColor = 'rgba(211,47,47,0.1)';
        badge.style.color = 'var(--color-danger)';
      } else {
        badge.innerText = 'ACTIVE PASS';
        badge.className = 'badge badge-primary';
        badge.style.backgroundColor = '';
        badge.style.color = '';
      }

      // Generate QR onto canvas
      WalletService.generateQRCode('qr-canvas', booking.id);
    };

    // Attach click flip event to card container
    const card = document.getElementById('ticket-flip-card');
    if (card) {
      card.addEventListener('click', () => {
        card.classList.toggle('flipped');
      });
    }

    // Global selector callback
    window.WalletSelectPass = (id) => {
      const booking = bookings.find(b => b.id === id);
      if (booking) {
        selectedBooking = booking;
        renderWalletList();
        displayTicketPreview(booking);
      }
    };

    // Pre-select by URL Param if provided
    const urlParams = new URLSearchParams(window.location.search);
    const targetId = urlParams.get('id');

    if (targetId) {
      const matching = bookings.find(b => b.id === targetId);
      if (matching) {
        selectedBooking = matching;
      }
    }

    if (!selectedBooking && bookings.length > 0) {
      selectedBooking = bookings[0];
    }

    renderWalletList();
    if (selectedBooking) {
      displayTicketPreview(selectedBooking);
    }

    // Attach Action Buttons click events
    const dlBtn = document.getElementById('download-ticket-btn');
    const shareBtn = document.getElementById('share-ticket-btn');

    if (dlBtn) {
      dlBtn.addEventListener('click', () => {
        if (selectedBooking) {
          WalletService.downloadTicket(selectedBooking.id);
        }
      });
    }

    if (shareBtn) {
      shareBtn.addEventListener('click', () => {
        if (selectedBooking) {
          WalletService.shareTicket(selectedBooking.id);
        }
      });
    }
  }
});

