/**
 * Happenenis.co - Events Manager
 * Handles event loading, rendering cards, favoriting, and review submissions
 */

const EventsService = {
  // Fetch all events from storage
  getAllEvents() {
    return StorageService.get(STORAGE_KEYS.EVENTS) || [];
  },

  // Fetch event by id
  getEventById(id) {
    const events = this.getAllEvents();
    return events.find(e => e.id === id);
  },

  // Add a new event created by organizer
  createEvent(eventData) {
    const events = this.getAllEvents();
    const session = StorageService.get(STORAGE_KEYS.SESSION);
    
    const newEvent = {
      id: 'evt-' + Math.floor(Math.random() * 1000000),
      title: eventData.title,
      description: eventData.description,
      banner: eventData.banner || 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=1200&q=80',
      venue: eventData.venue,
      city: eventData.city,
      date: eventData.date,
      time: eventData.time,
      category: eventData.category,
      ticketTypes: eventData.ticketTypes, // Array of {name, price, capacity, sold}
      organizerId: session.id,
      reviews: [],
      views: 0,
      isTrending: false
    };

    events.unshift(newEvent);
    StorageService.set(STORAGE_KEYS.EVENTS, events);

    // Notify users of a new event
    this.broadcastNewEventNotification(newEvent);

    return newEvent;
  },

  // Update existing event details
  updateEvent(updatedEvent) {
    const events = this.getAllEvents();
    const index = events.findIndex(e => e.id === updatedEvent.id);
    if (index !== -1) {
      events[index] = updatedEvent;
      StorageService.set(STORAGE_KEYS.EVENTS, events);
      return true;
    }
    return false;
  },

  // Delete event
  deleteEvent(eventId) {
    const events = this.getAllEvents();
    const filtered = events.filter(e => e.id !== eventId);
    StorageService.set(STORAGE_KEYS.EVENTS, filtered);
  },

  // Render events as beautiful grid cards
  renderEventGrid(events, containerElement, limit = null) {
    if (!containerElement) return;

    if (events.length === 0) {
      containerElement.innerHTML = `
        <div style="grid-column: 1 / -1; text-align: center; padding: 60px 0; color: var(--text-secondary);">
          <i class="far fa-calendar-times" style="font-size: 3rem; color: var(--color-orange); margin-bottom: 20px; display: block;"></i>
          <h3>No events found</h3>
          <p>Check back later or adjust your filters.</p>
        </div>
      `;
      return;
    }

    const session = StorageService.get(STORAGE_KEYS.SESSION);
    let users = StorageService.get(STORAGE_KEYS.USERS) || [];
    const currentUserObj = session ? users.find(u => u.id === session.id) : null;
    const favorites = currentUserObj ? (currentUserObj.favorites || []) : [];

    const displayEvents = limit ? events.slice(0, limit) : events;

    containerElement.innerHTML = displayEvents.map(evt => {
      const isFav = favorites.includes(evt.id);
      const favClass = isFav ? 'active' : '';
      const favIcon = isFav ? 'fas fa-heart' : 'far fa-heart';
      const lowestPrice = evt.ticketTypes.reduce((min, t) => t.price < min ? t.price : min, evt.ticketTypes[0].price);

      return `
        <article class="event-card animate-fade-in">
          <div class="event-card-banner">
            <img src="${evt.banner}" alt="${evt.title}" loading="lazy">
            <span class="event-card-badge">${evt.category}</span>
            <button class="event-card-favorite-btn ${favClass}" onclick="EventsService.toggleFavorite('${evt.id}', event)" title="Save to Favorites">
              <i class="${favIcon}"></i>
            </button>
          </div>
          <div class="event-card-content">
            <div class="event-card-date">${this.formatEventDate(evt.date)} • ${evt.time}</div>
            <h3 class="event-card-title">${evt.title}</h3>
            <div class="event-card-details">
              <div class="event-card-detail-item">
                <i class="fas fa-map-marker-alt"></i>
                <span>${evt.venue}, ${evt.city}</span>
              </div>
            </div>
            <div class="event-card-footer">
              <div class="event-card-price">
                From <span>$${lowestPrice}</span>
              </div>
              <a href="event-details.html?id=${evt.id}" class="event-card-btn">Get Tickets</a>
            </div>
          </div>
        </article>
      `;
    }).join('');
  },

  // Toggle favorite for an event
  toggleFavorite(eventId, event) {
    if (event) event.stopPropagation();

    const session = StorageService.get(STORAGE_KEYS.SESSION);
    if (!session) {
      App.showToast('Please login to save events', 'error');
      setTimeout(() => {
        window.location.href = 'login.html';
      }, 1000);
      return;
    }

    let users = StorageService.get(STORAGE_KEYS.USERS) || [];
    const userIndex = users.findIndex(u => u.id === session.id);

    if (userIndex !== -1) {
      const user = users[userIndex];
      if (!user.favorites) user.favorites = [];

      const favIndex = user.favorites.indexOf(eventId);
      let isAdded = false;

      if (favIndex === -1) {
        user.favorites.push(eventId);
        isAdded = true;
        App.showToast('Event added to favorites', 'success');
      } else {
        user.favorites.splice(favIndex, 1);
        App.showToast('Event removed from favorites', 'success');
      }

      users[userIndex] = user;
      StorageService.set(STORAGE_KEYS.USERS, users);

      // Re-render button if event details page is active
      const heartIcon = document.querySelector(`.event-card-favorite-btn i`);
      const detailsFavBtn = document.getElementById('details-fav-btn');
      
      if (detailsFavBtn) {
        if (isAdded) {
          detailsFavBtn.classList.add('active');
          detailsFavBtn.innerHTML = '<i class="fas fa-heart"></i> Saved';
        } else {
          detailsFavBtn.classList.remove('active');
          detailsFavBtn.innerHTML = '<i class="far fa-heart"></i> Save';
        }
      }

      // If we are on the profile or explore pages, we might want to re-render.
      // But typically, the click event will visually change the button:
      const btn = event ? event.currentTarget : null;
      if (btn) {
        btn.classList.toggle('active', isAdded);
        const icon = btn.querySelector('i');
        if (icon) {
          icon.className = isAdded ? 'fas fa-heart' : 'far fa-heart';
        }
      }
    }
  },

  // Submit dynamic review
  submitReview(eventId, rating, comment) {
    const session = StorageService.get(STORAGE_KEYS.SESSION);
    if (!session) return { success: false, message: 'Please log in to submit a review' };

    const events = this.getAllEvents();
    const eventIndex = events.findIndex(e => e.id === eventId);

    if (eventIndex !== -1) {
      const reviewObj = {
        userName: session.name,
        rating: parseInt(rating),
        comment: comment.trim(),
        date: new Date().toISOString().split('T')[0]
      };

      if (!events[eventIndex].reviews) events[eventIndex].reviews = [];
      events[eventIndex].reviews.unshift(reviewObj);
      StorageService.set(STORAGE_KEYS.EVENTS, events);

      return { success: true, review: reviewObj };
    }
    return { success: false, message: 'Event not found' };
  },

  // Formatter for date
  formatEventDate(dateString) {
    const options = { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' };
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', options);
  },

  // Broadcast notification of newly published events
  broadcastNewEventNotification(event) {
    const users = StorageService.get(STORAGE_KEYS.USERS) || [];
    const notifications = StorageService.get(STORAGE_KEYS.NOTIFICATIONS) || [];

    users.forEach(u => {
      // Don't notify the creator
      if (u.id !== event.organizerId) {
        notifications.push({
          id: 'nt-' + Math.floor(Math.random() * 1000000),
          userId: u.id,
          type: 'new_events',
          title: 'New Event Published!',
          message: `Explore "${event.title}" now in ${event.city}. Tickets available starting today!`,
          timestamp: new Date().toISOString(),
          read: false
        });
      }
    });

    StorageService.set(STORAGE_KEYS.NOTIFICATIONS, notifications);
  }
};

// Bind Attendee Pages UI on Load (No inline JavaScript compliance)
document.addEventListener('DOMContentLoaded', () => {
  const path = window.location.pathname;

  // ==========================================
  // 1. HOME.HTML INITIALIZER
  // ==========================================
  if (document.getElementById('home-events-container')) {
    // Render all events
    const allEvents = EventsService.getAllEvents();
    EventsService.renderEventGrid(allEvents, document.getElementById('home-events-container'));

    // Update Favorites Counter
    const session = StorageService.get(STORAGE_KEYS.SESSION);
    if (session) {
      const users = StorageService.get(STORAGE_KEYS.USERS) || [];
      const currentUser = users.find(u => u.id === session.id);
      const favCount = currentUser && currentUser.favorites ? currentUser.favorites.length : 0;
      const savedCountEl = document.getElementById('saved-count');
      if (savedCountEl) savedCountEl.innerText = favCount;
    }

    // Bind Search Form Redirect
    const homeSearchForm = document.getElementById('home-search-form');
    if (homeSearchForm) {
      homeSearchForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const query = document.getElementById('home-search-query').value.trim();
        const cat = document.getElementById('home-search-cat').value;
        window.location.href = `explore.html?q=${encodeURIComponent(query)}&cat=${encodeURIComponent(cat)}`;
      });
    }
  }

  // ==========================================
  // 2. EXPLORE.HTML INITIALIZER
  // ==========================================
  const exploreContainer = document.getElementById('explore-events-container');
  if (exploreContainer) {
    // Parse URL params for initial state
    const urlParams = new URLSearchParams(window.location.search);
    const initialQuery = urlParams.get('q') || '';
    const initialCat = urlParams.get('cat') || 'All';

    // Populate filters inputs
    const queryInput = document.getElementById('filter-query');
    const catSelect = document.getElementById('filter-category');
    const citySelect = document.getElementById('filter-city');
    const priceSlider = document.getElementById('filter-price');
    const priceValue = document.getElementById('price-slider-value');
    const dateInput = document.getElementById('filter-date');

    if (queryInput) queryInput.value = initialQuery;
    if (catSelect) catSelect.value = initialCat;

    // Populate Unique Cities list in select element
    if (citySelect) {
      const cities = SearchService.getUniqueCities();
      citySelect.innerHTML = cities.map(c => `<option value="${c}">${c === 'All' ? 'All Cities' : c}</option>`).join('');
    }

    // Dynamic Price slider display updater
    if (priceSlider && priceValue) {
      priceSlider.addEventListener('input', (e) => {
        priceValue.innerText = `$${e.target.value}`;
      });
    }

    // Trigger Initial Search
    const performSearch = () => {
      const params = {
        query: queryInput ? queryInput.value : '',
        category: catSelect ? catSelect.value : 'All',
        city: citySelect ? citySelect.value : 'All',
        maxPrice: priceSlider ? priceSlider.value : 500,
        date: dateInput ? dateInput.value : ''
      };

      const results = SearchService.filterEvents(params);
      EventsService.renderEventGrid(results, exploreContainer);

      const countEl = document.getElementById('results-count');
      if (countEl) countEl.innerText = `Showing ${results.length} events`;
    };

    performSearch();

    // Filter Form Submission
    const filterForm = document.getElementById('explore-filter-form');
    if (filterForm) {
      filterForm.addEventListener('submit', (e) => {
        e.preventDefault();
        performSearch();
      });
    }

    // Reset Filters button handler
    const resetBtn = document.getElementById('reset-filters-btn');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        if (queryInput) queryInput.value = '';
        if (catSelect) catSelect.value = 'All';
        if (citySelect) citySelect.value = 'All';
        if (priceSlider) {
          priceSlider.value = 500;
          priceValue.innerText = '$500';
        }
        if (dateInput) dateInput.value = '';
        performSearch();
      });
    }
  }

  // ==========================================
  // 3. EVENT-DETAILS.HTML INITIALIZER
  // ==========================================
  const detailsBanner = document.getElementById('details-banner-section');
  if (detailsBanner) {
    const urlParams = new URLSearchParams(window.location.search);
    const eventId = urlParams.get('id');

    if (!eventId) {
      App.showToast('Event ID is missing', 'error');
      setTimeout(() => window.location.href = 'home.html', 1500);
      return;
    }

    // Load Event details from Storage
    const eventObj = EventsService.getEventById(eventId);
    if (!eventObj) {
      App.showToast('Event not found', 'error');
      setTimeout(() => window.location.href = 'home.html', 1500);
      return;
    }

    // Increment View Counter
    eventObj.views = (eventObj.views || 0) + 1;
    EventsService.updateEvent(eventObj);

    // Populate text nodes
    document.title = `${eventObj.title} | Happenenis.co`;
    const bannerImg = document.getElementById('details-banner-img');
    if (bannerImg) bannerImg.src = eventObj.banner;

    document.getElementById('details-category').innerText = eventObj.category;
    document.getElementById('details-title').innerText = eventObj.title;
    document.getElementById('details-subtitle').innerHTML = `<i class="fas fa-map-marker-alt" style="color: var(--color-orange); margin-right: 6px;"></i> ${eventObj.venue}, ${eventObj.city}`;
    document.getElementById('details-date').innerText = EventsService.formatEventDate(eventObj.date);
    document.getElementById('details-time').innerText = eventObj.time;
    document.getElementById('details-views').innerText = eventObj.views;
    document.getElementById('details-description').innerText = eventObj.description;

    // Gallery Carousel Slider logic
    const track = document.getElementById('details-gallery-carousel');
    const prevBtn = document.getElementById('prev-gallery-btn');
    const nextBtn = document.getElementById('next-gallery-btn');

    if (track && prevBtn && nextBtn) {
      let activeSlide = 0;
      const totalSlides = 3;

      const slideTo = (index) => {
        if (index < 0) index = totalSlides - 1;
        if (index >= totalSlides) index = 0;
        activeSlide = index;
        track.style.transform = `translateX(-${activeSlide * 100}%)`;
      };

      prevBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        slideTo(activeSlide - 1);
      });

      nextBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        slideTo(activeSlide + 1);
      });

      // Auto play slider
      let autoSlideTimer = setInterval(() => {
        slideTo(activeSlide + 1);
      }, 4000);

      // Stop auto slide on interaction
      const stopTimer = () => {
        clearInterval(autoSlideTimer);
      };

      prevBtn.addEventListener('click', stopTimer);
      nextBtn.addEventListener('click', stopTimer);
    }

    // Render Ticket Tiers Radio selections
    const tiersContainer = document.getElementById('details-ticket-tiers');
    if (tiersContainer) {
      tiersContainer.innerHTML = eventObj.ticketTypes.map((tier, index) => {
        const available = tier.capacity - (tier.sold || 0);
        const disabledAttr = available <= 0 ? 'disabled' : '';
        const checkedAttr = index === 0 && available > 0 ? 'checked' : '';
        const availabilityText = available <= 0 
          ? '<span style="color: var(--color-danger); font-size: 0.8rem; font-weight: 600;">SOLD OUT</span>'
          : `<span style="color: var(--text-secondary); font-size: 0.8rem;">${available} left</span>`;

        return `
          <label class="checkbox-group" style="background-color: var(--bg-secondary); border: 1px solid var(--border-color); border-radius: var(--radius-md); padding: 16px; width: 100%; justify-content: space-between;">
            <div style="display: flex; align-items: center; gap: 12px;">
              <input type="radio" name="ticket-tier-selection" value="${tier.name}" data-price="${tier.price}" ${checkedAttr} ${disabledAttr}>
              <div class="checkbox-custom" style="border-radius: 50%;"></div>
              <div>
                <h4 style="font-size: 0.95rem; font-weight: 600;">${tier.name}</h4>
                ${availabilityText}
              </div>
            </div>
            <div style="font-size: 1.15rem; font-weight: 700; color: var(--text-primary); font-family: var(--font-heading);">$${tier.price}</div>
          </label>
        `;
      }).join('');
    }

    // Quantity Increment & Decrement Buttons
    const qtyValue = document.getElementById('qty-value');
    const plusBtn = document.getElementById('qty-plus-btn');
    const minusBtn = document.getElementById('qty-minus-btn');
    const subtotalDisplay = document.getElementById('details-subtotal');

    let currentQty = 1;

    const getSelectedPrice = () => {
      const selectedRadio = document.querySelector('input[name="ticket-tier-selection"]:checked');
      return selectedRadio ? parseFloat(selectedRadio.getAttribute('data-price')) : 0;
    };

    const updateSubtotal = () => {
      const price = getSelectedPrice();
      subtotalDisplay.innerText = `$${price * currentQty}`;
    };

    // Recalculate on tier selection change
    if (tiersContainer) {
      tiersContainer.addEventListener('change', () => {
        updateSubtotal();
      });
    }

    if (plusBtn && minusBtn && qtyValue) {
      plusBtn.addEventListener('click', () => {
        currentQty++;
        qtyValue.innerText = currentQty;
        updateSubtotal();
      });

      minusBtn.addEventListener('click', () => {
        if (currentQty > 1) {
          currentQty--;
          qtyValue.innerText = currentQty;
          updateSubtotal();
        }
      });
    }

    updateSubtotal();

    // Render Favorites Button Active State
    const session = StorageService.get(STORAGE_KEYS.SESSION);
    const detailsFavBtn = document.getElementById('details-fav-btn');

    if (session && detailsFavBtn) {
      const users = StorageService.get(STORAGE_KEYS.USERS) || [];
      const currentUser = users.find(u => u.id === session.id);
      
      if (currentUser && currentUser.favorites && currentUser.favorites.includes(eventId)) {
        detailsFavBtn.classList.add('active');
        detailsFavBtn.innerHTML = '<i class="fas fa-heart"></i> Saved';
      }

      detailsFavBtn.addEventListener('click', () => {
        EventsService.toggleFavorite(eventId);
      });
    } else if (detailsFavBtn) {
      detailsFavBtn.addEventListener('click', () => {
        App.showToast('Please log in to save events', 'error');
        setTimeout(() => window.location.href = 'login.html', 1000);
      });
    }

    // Buy Ticket Button Form Submission
    const detailsTicketForm = document.getElementById('details-ticket-form');
    if (detailsTicketForm) {
      detailsTicketForm.addEventListener('submit', (e) => {
        e.preventDefault();
        
        if (!session) {
          App.showToast('Please log in to book tickets', 'error');
          setTimeout(() => window.location.href = 'login.html', 1000);
          return;
        }

        const selectedRadio = document.querySelector('input[name="ticket-tier-selection"]:checked');
        if (!selectedRadio) {
          App.showToast('Please select a ticket tier', 'error');
          return;
        }

        const tierName = selectedRadio.value;
        // Redirect to booking checkout
        window.location.href = `booking.html?eventId=${eventId}&tier=${encodeURIComponent(tierName)}&qty=${currentQty}`;
      });
    }

    // Render Reviews list and Stats
    const renderReviews = () => {
      const reviewFeed = document.getElementById('details-reviews-feed');
      if (!reviewFeed) return;

      const reviews = eventObj.reviews || [];
      if (reviews.length === 0) {
        reviewFeed.innerHTML = `
          <div style="text-align: center; padding: 24px; color: var(--text-secondary); background-color: var(--bg-card); border: 1px solid var(--border-color); border-radius: var(--radius-md);">
            No reviews yet. Be the first to share your thoughts!
          </div>
        `;
        document.getElementById('details-average-rating').innerText = '0.0';
        document.getElementById('details-rating-stars').innerHTML = '<i class="far fa-star"></i><i class="far fa-star"></i><i class="far fa-star"></i><i class="far fa-star"></i><i class="far fa-star"></i>';
        return;
      }

      // Calculate rating average
      const sum = reviews.reduce((acc, r) => acc + r.rating, 0);
      const avg = (sum / reviews.length).toFixed(1);
      document.getElementById('details-average-rating').innerText = avg;

      // Draw average stars
      const fullStars = Math.round(avg);
      let starsHTML = '';
      for (let i = 1; i <= 5; i++) {
        starsHTML += i <= fullStars ? '<i class="fas fa-star"></i>' : '<i class="far fa-star"></i>';
      }
      document.getElementById('details-rating-stars').innerHTML = starsHTML;

      // Render cards
      reviewFeed.innerHTML = reviews.map(r => {
        let cardStarsHTML = '';
        for (let i = 1; i <= 5; i++) {
          cardStarsHTML += i <= r.rating ? '<i class="fas fa-star"></i>' : '<i class="far fa-star"></i>';
        }
        
        // Initials avatar
        const initials = r.userName.split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2);

        return `
          <div class="review-card animate-fade-in">
            <div class="review-header">
              <div class="review-user-info">
                <div class="review-avatar">${initials}</div>
                <div>
                  <div class="review-name">${r.userName}</div>
                  <div class="review-date">${r.date}</div>
                </div>
              </div>
              <div class="review-stars">
                ${cardStarsHTML}
              </div>
            </div>
            <p class="review-content">${r.comment}</p>
          </div>
        `;
      }).join('');
    };

    renderReviews();

    // Review Form Submission Handler
    const reviewForm = document.getElementById('submit-review-form');
    if (reviewForm) {
      reviewForm.addEventListener('submit', (e) => {
        e.preventDefault();

        if (!session) {
          App.showToast('Please log in to submit a review', 'error');
          setTimeout(() => window.location.href = 'login.html', 1000);
          return;
        }

        const rating = document.getElementById('review-stars-select').value;
        const comment = document.getElementById('review-comment').value;

        const res = EventsService.submitReview(eventId, rating, comment);
        if (res.success) {
          App.showToast('Review posted successfully', 'success');
          // Clear text
          document.getElementById('review-comment').value = '';
          // Reload
          eventObj.reviews.unshift(res.review);
          renderReviews();
        } else {
          App.showToast(res.message, 'error');
        }
      });
    }
  }
});

