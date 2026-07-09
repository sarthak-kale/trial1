/**
 * Happenenis.co - Search & Filtering Engine
 * Filters local events array by category, city location, price cap, and dates
 */

const SearchService = {
  // Query events with filter params
  filterEvents(params = {}) {
    let events = StorageService.get(STORAGE_KEYS.EVENTS) || [];

    // 1. Text Search Query
    if (params.query) {
      const q = params.query.toLowerCase().trim();
      events = events.filter(e => 
        e.title.toLowerCase().includes(q) || 
        e.description.toLowerCase().includes(q) ||
        e.venue.toLowerCase().includes(q) ||
        e.city.toLowerCase().includes(q)
      );
    }

    // 2. Category Filter
    if (params.category && params.category !== 'All') {
      events = events.filter(e => e.category.toLowerCase() === params.category.toLowerCase());
    }

    // 3. City Filter
    if (params.city && params.city !== 'All') {
      events = events.filter(e => e.city.toLowerCase() === params.city.toLowerCase());
    }

    // 4. Max Price Filter
    if (params.maxPrice && !isNaN(params.maxPrice)) {
      const max = parseFloat(params.maxPrice);
      events = events.filter(evt => {
        const lowestPrice = evt.ticketTypes.reduce((min, t) => t.price < min ? t.price : min, evt.ticketTypes[0].price);
        return lowestPrice <= max;
      });
    }

    // 5. Date Filter (Check if event is on or after selected date)
    if (params.date) {
      const filterDateStr = new Date(params.date).toDateString();
      events = events.filter(e => {
        const eventDateStr = new Date(e.date).toDateString();
        return eventDateStr === filterDateStr;
      });
    }

    return events;
  },

  // Get list of unique cities currently registered in events database
  getUniqueCities() {
    const events = StorageService.get(STORAGE_KEYS.EVENTS) || [];
    const cities = events.map(e => e.city);
    return ['All', ...new Set(cities)];
  }
};
