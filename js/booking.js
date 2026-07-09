/**
 * Happenenis.co - Booking Controller
 * Manages calculations, promo validations, and ticket creation transactions
 */

const BookingService = {
  // Available promo codes
  PROMO_CODES: {
    'WELCOME10': 0.10,   // 10% Off
    'HAPPENENIS20': 0.20 // 20% Off
  },

  // Perform calculations for booking totals
  calculateTotal(ticketPrice, quantity, promoCodeStr = '') {
    const subtotal = ticketPrice * quantity;
    let discount = 0;
    const cleanPromo = promoCodeStr.trim().toUpperCase();

    if (cleanPromo && this.PROMO_CODES[cleanPromo]) {
      discount = subtotal * this.PROMO_CODES[cleanPromo];
    }

    const total = subtotal - discount;
    return {
      subtotal: subtotal,
      discount: discount,
      total: total
    };
  },

  // Create booking transaction
  createBooking(userId, eventId, ticketTypeName, quantity, promoCodeStr = '') {
    const events = StorageService.get(STORAGE_KEYS.EVENTS) || [];
    const eventIndex = events.findIndex(e => e.id === eventId);

    if (eventIndex === -1) {
      return { success: false, message: 'Event not found' };
    }

    const event = events[eventIndex];
    const ticketIndex = event.ticketTypes.findIndex(t => t.name === ticketTypeName);

    if (ticketIndex === -1) {
      return { success: false, message: 'Invalid ticket type selected' };
    }

    const ticket = event.ticketTypes[ticketIndex];
    const available = ticket.capacity - (ticket.sold || 0);

    if (available < quantity) {
      return { success: false, message: `Only ${available} tickets remaining for this tier.` };
    }

    // Recalculate totals on backend-equivalent side to prevent manipulation
    const calc = this.calculateTotal(ticket.price, quantity, promoCodeStr);

    // 1. Deduct tickets capacity
    ticket.sold = (ticket.sold || 0) + quantity;
    event.ticketTypes[ticketIndex] = ticket;
    events[eventIndex] = event;
    StorageService.set(STORAGE_KEYS.EVENTS, events);

    // 2. Create Booking Item
    const bookings = StorageService.get(STORAGE_KEYS.BOOKINGS) || [];
    const newBooking = {
      id: 'bk-' + Math.floor(100000 + Math.random() * 900000), // Random 6-digit code
      userId: userId,
      eventId: eventId,
      eventName: event.title,
      venue: event.venue,
      date: event.date,
      time: event.time,
      ticketType: ticketTypeName,
      quantity: quantity,
      totalPaid: calc.total,
      promoCode: promoCodeStr.trim().toUpperCase(),
      bookingDate: new Date().toISOString(),
      status: 'active',
      qrCodeData: `bk-${Math.floor(100000 + Math.random() * 900000)}-${userId}-${eventId}`
    };

    bookings.push(newBooking);
    StorageService.set(STORAGE_KEYS.BOOKINGS, bookings);

    // 3. Trigger Notification
    this.sendBookingNotification(userId, newBooking);

    return { success: true, booking: newBooking };
  },

  sendBookingNotification(userId, booking) {
    const notifications = StorageService.get(STORAGE_KEYS.NOTIFICATIONS) || [];
    const newNotif = {
      id: 'nt-' + Math.floor(Math.random() * 1000000),
      userId: userId,
      type: 'booking_confirmed',
      title: 'Booking Confirmed!',
      message: `Your booking for ${booking.quantity}x ${booking.ticketType} to "${booking.eventName}" has been confirmed! View your pass in the Ticket Wallet.`,
      timestamp: new Date().toISOString(),
      read: false
    };
    notifications.push(newNotif);
    StorageService.set(STORAGE_KEYS.NOTIFICATIONS, notifications);
  }
};

// Bind Checkout UI on Load (No inline JavaScript compliance)
document.addEventListener('DOMContentLoaded', () => {
  const summaryEventName = document.getElementById('summary-event-name');
  if (summaryEventName) {
    // Check if user is logged in
    const session = StorageService.get(STORAGE_KEYS.SESSION);
    if (!session) {
      App.showToast('Please log in to checkout', 'error');
      setTimeout(() => window.location.href = 'login.html', 1000);
      return;
    }

    // Parse URL params
    const urlParams = new URLSearchParams(window.location.search);
    const eventId = urlParams.get('eventId');
    const tierName = urlParams.get('tier');
    const qty = parseInt(urlParams.get('qty') || '1');

    if (!eventId || !tierName) {
      App.showToast('Invalid checkout parameters', 'error');
      setTimeout(() => window.location.href = 'home.html', 1500);
      return;
    }

    const event = EventsService.getEventById(eventId);
    if (!event) {
      App.showToast('Event not found', 'error');
      setTimeout(() => window.location.href = 'home.html', 1500);
      return;
    }

    const ticketTier = event.ticketTypes.find(t => t.name === tierName);
    if (!ticketTier) {
      App.showToast('Selected ticket tier not found', 'error');
      setTimeout(() => window.location.href = 'home.html', 1500);
      return;
    }

    // Populate order summaries
    summaryEventName.innerText = event.title;
    document.getElementById('summary-ticket-tier').innerText = tierName;
    document.getElementById('summary-ticket-qty').innerText = qty;
    document.getElementById('summary-event-date-venue').innerHTML = `<i class="fas fa-map-marker-alt" style="margin-right: 6px;"></i> ${event.venue}<br><i class="far fa-calendar-alt" style="margin-right: 6px; margin-top: 6px;"></i> ${EventsService.formatEventDate(event.date)} at ${event.time}`;

    let appliedPromo = '';
    const subtotal = ticketTier.price * qty;

    const refreshPrices = () => {
      const calc = BookingService.calculateTotal(ticketTier.price, qty, appliedPromo);
      document.getElementById('calc-subtotal').innerText = `$${calc.subtotal.toFixed(2)}`;
      document.getElementById('calc-discount').innerText = `-$${calc.discount.toFixed(2)}`;
      document.getElementById('calc-total').innerText = `$${calc.total.toFixed(2)}`;
    };

    refreshPrices();

    // Coupon Code Apply button handler
    const applyPromoBtn = document.getElementById('apply-promo-btn');
    const promoInput = document.getElementById('checkout-promo-input');
    const promoFeedback = document.getElementById('promo-feedback');

    if (applyPromoBtn && promoInput && promoFeedback) {
      applyPromoBtn.addEventListener('click', () => {
        const code = promoInput.value.trim().toUpperCase();
        if (!code) {
          App.showToast('Please enter a coupon code', 'error');
          return;
        }

        if (BookingService.PROMO_CODES[code]) {
          appliedPromo = code;
          const discountPct = BookingService.PROMO_CODES[code] * 100;
          promoFeedback.innerText = `Coupon "${code}" applied! (${discountPct}% Off)`;
          promoFeedback.style.display = 'block';
          promoFeedback.style.color = 'var(--color-orange)';
          App.showToast('Coupon applied successfully', 'success');
          refreshPrices();
        } else {
          promoFeedback.innerText = 'Invalid coupon code';
          promoFeedback.style.display = 'block';
          promoFeedback.style.color = 'var(--color-danger)';
          App.showToast('Invalid coupon code', 'error');
        }
      });
    }

    // Payment Form Submit simulation
    const checkoutForm = document.getElementById('checkout-payment-form');
    if (checkoutForm) {
      checkoutForm.addEventListener('submit', (e) => {
        e.preventDefault();
        
        App.showToast('Processing simulated payment...', 'info');

        setTimeout(() => {
          const res = BookingService.createBooking(session.id, eventId, tierName, qty, appliedPromo);
          if (res.success) {
            // Populate Booking ID
            const badge = document.getElementById('success-booking-id-badge');
            if (badge) badge.innerText = res.booking.id;

            // Trigger visual modal
            const overlay = document.getElementById('checkout-success-modal');
            if (overlay) {
              overlay.style.display = 'flex';
              setTimeout(() => {
                overlay.classList.add('active');
              }, 50);
            }

            App.showToast('Booking confirmed successfully!', 'success');

            setTimeout(() => {
              window.location.href = `wallet.html?id=${res.booking.id}`;
            }, 3200); // Let checkmark draw anim play
          } else {
            App.showToast(res.message, 'error');
            // Shake form on error
            checkoutForm.classList.add('shake');
            setTimeout(() => checkoutForm.classList.remove('shake'), 400);
          }
        }, 1800);
      });
    }
  }
});
