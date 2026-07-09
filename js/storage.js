/**
 * Happenenis.co - Storage Controller
 * Wraps localStorage operations and seeds initial mockup data
 */

const STORAGE_KEYS = {
  USERS: 'happenenis_users',
  EVENTS: 'happenenis_events',
  BOOKINGS: 'happenenis_bookings',
  NOTIFICATIONS: 'happenenis_notifications',
  SESSION: 'happenenis_session',
  SETTINGS: 'happenenis_settings'
};

const StorageService = {
  // Read key from localStorage
  get(key) {
    try {
      const data = localStorage.getItem(key);
      return data ? JSON.parse(data) : null;
    } catch (e) {
      console.error(`Error reading key ${key} from localStorage`, e);
      return null;
    }
  },

  // Save key-value to localStorage
  set(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      console.error(`Error saving key ${key} to localStorage`, e);
      return false;
    }
  },

  // Remove key from localStorage
  remove(key) {
    try {
      localStorage.removeItem(key);
      return true;
    } catch (e) {
      console.error(`Error deleting key ${key} from localStorage`, e);
      return false;
    }
  },

  // Initialize and Seed Default Data
  init() {
    // 1. Seed Default Users
    if (!this.get(STORAGE_KEYS.USERS)) {
      const defaultUsers = [
        {
          id: 'usr-1',
          name: 'Jane Doe',
          email: 'attendee@happenenis.co',
          password: 'password', // Simple auth for demo
          isOrganizer: false,
          photo: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200',
          favorites: ['evt-1', 'evt-3'],
          created_at: new Date().toISOString()
        },
        {
          id: 'usr-2',
          name: 'Marcus Sterling',
          email: 'organizer@happenenis.co',
          password: 'password',
          isOrganizer: true,
          photo: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=200',
          favorites: [],
          created_at: new Date().toISOString()
        }
      ];
      this.set(STORAGE_KEYS.USERS, defaultUsers);
    }

    // 2. Seed Default Events
    if (!this.get(STORAGE_KEYS.EVENTS)) {
      const defaultEvents = [
        {
          id: 'evt-1',
          title: 'Symphony of Lights: Classical Reimagined',
          description: 'Experience an evening of classical masterpieces fused with modern light designs. Curated in the iconic glass dome, featuring orchestral interpretations of modern synth-wave under curated warm projections.',
          banner: 'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?auto=format&fit=crop&q=80&w=1200',
          venue: 'The Glass Dome Arena',
          city: 'London',
          date: '2026-08-15',
          time: '19:30',
          category: 'Music',
          ticketTypes: [
            { name: 'Standard Seat', price: 49, capacity: 150, sold: 42 },
            { name: 'VIP Glassbox Box', price: 179, capacity: 30, sold: 18 }
          ],
          organizerId: 'usr-2',
          reviews: [
            { userName: 'Sarah Jenkins', rating: 5, comment: 'Breathtaking venue and sublime music! Absolutely worth the VIP ticket.', date: '2026-06-12' },
            { userName: 'David Vance', rating: 4, comment: 'Visuals were stunning, though lines for drinks were a bit long.', date: '2026-06-25' }
          ],
          views: 1240,
          isTrending: true
        },
        {
          id: 'evt-2',
          title: 'Taste of Heaven: Gourmet Masterclass',
          description: 'Indulge in a 7-course tasting menu crafted live by Michelin star chefs. Includes organic wine pairings and custom dessert structures that double as sensory art pieces.',
          banner: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&q=80&w=1200',
          venue: 'Apex Luxury Penthouse',
          city: 'New York',
          date: '2026-09-02',
          time: '18:00',
          category: 'Food',
          ticketTypes: [
            { name: 'Chef Table Pass', price: 299, capacity: 20, sold: 12 },
            { name: 'Gourmet Lounge seat', price: 149, capacity: 40, sold: 25 }
          ],
          organizerId: 'usr-2',
          reviews: [
            { userName: 'Emily Stone', rating: 5, comment: 'The truffle course was out of this world. Highly recommend!', date: '2026-07-01' }
          ],
          views: 890,
          isTrending: false
        },
        {
          id: 'evt-3',
          title: 'SaaS Convergence 2026',
          description: 'The ultimate gathering for micro-founders, SaaS leaders, and developers pushing vanilla stack excellence. Join keynotes, workshops, and roundtables focusing on local-first operations and high-performance styling.',
          banner: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&q=80&w=1200',
          venue: 'The Silicon Conservatory',
          city: 'San Francisco',
          date: '2026-10-10',
          time: '09:00',
          category: 'Tech',
          ticketTypes: [
            { name: 'All-Access Pass', price: 199, capacity: 300, sold: 185 },
            { name: 'Developer Day Seat', price: 99, capacity: 200, sold: 90 }
          ],
          organizerId: 'usr-2',
          reviews: [
            { userName: 'Geoff Dev', rating: 5, comment: 'Networking alone was worth 10x the ticket cost. See you next year.', date: '2026-05-18' }
          ],
          views: 2450,
          isTrending: true
        },
        {
          id: 'evt-4',
          title: 'Luxe Threads: Autumn Fashion Gala',
          description: 'Step into the future of sustainable luxury apparel. Presenting an exclusive runway exhibition detailing local weave designs, upcycled couture, and interactive projection fashion pieces.',
          banner: 'https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&q=80&w=1200',
          venue: 'Palais De L\'Éclat',
          city: 'Paris',
          date: '2026-11-05',
          time: '20:30',
          category: 'Fashion',
          ticketTypes: [
            { name: 'Front Row Seat', price: 249, capacity: 50, sold: 48 },
            { name: 'Grand Gallery Pass', price: 89, capacity: 150, sold: 72 }
          ],
          organizerId: 'usr-2',
          reviews: [],
          views: 1100,
          isTrending: false
        }
      ];
      this.set(STORAGE_KEYS.EVENTS, defaultEvents);
    }

    // 3. Seed Default Bookings
    if (!this.get(STORAGE_KEYS.BOOKINGS)) {
      const defaultBookings = [
        {
          id: 'bk-510928',
          userId: 'usr-1',
          eventId: 'evt-1',
          eventName: 'Symphony of Lights: Classical Reimagined',
          venue: 'The Glass Dome Arena',
          date: '2026-08-15',
          ticketType: 'VIP Glassbox Box',
          quantity: 2,
          totalPaid: 358,
          promoCode: 'WELCOME10',
          bookingDate: new Date(Date.now() - 86400000 * 2).toISOString(),
          status: 'active',
          qrCodeData: 'bk-510928-usr-1-evt-1'
        },
        {
          id: 'bk-840912',
          userId: 'usr-1',
          eventId: 'evt-3',
          eventName: 'SaaS Convergence 2026',
          venue: 'The Silicon Conservatory',
          date: '2026-10-10',
          ticketType: 'Developer Day Seat',
          quantity: 1,
          totalPaid: 99,
          promoCode: '',
          bookingDate: new Date(Date.now() - 86400000).toISOString(),
          status: 'used',
          qrCodeData: 'bk-840912-usr-1-evt-3'
        }
      ];
      this.set(STORAGE_KEYS.BOOKINGS, defaultBookings);
    }

    // 4. Seed Default Notifications
    if (!this.get(STORAGE_KEYS.NOTIFICATIONS)) {
      const defaultNotifications = [
        {
          id: 'nt-1',
          userId: 'usr-1',
          type: 'booking_confirmed',
          title: 'Ticket Confirmed',
          message: 'Your booking for Symphony of Lights: Classical Reimagined is successful. Check your wallet for your QR ticket.',
          timestamp: new Date(Date.now() - 86400000 * 2).toISOString(),
          read: false
        },
        {
          id: 'nt-2',
          userId: 'usr-1',
          type: 'reminder',
          title: 'Upcoming Event Reminder',
          message: 'Get ready for Symphony of Lights coming up next month on August 15.',
          timestamp: new Date(Date.now() - 86400000).toISOString(),
          read: false
        }
      ];
      this.set(STORAGE_KEYS.NOTIFICATIONS, defaultNotifications);
    }

    // 5. Seed default settings if empty
    if (!this.get(STORAGE_KEYS.SETTINGS)) {
      const defaultSettings = {
        theme: 'dark',
        language: 'en',
        pushNotif: true,
        emailNotif: true
      };
      this.set(STORAGE_KEYS.SETTINGS, defaultSettings);
    }
  }
};

// Auto-init storage on execution
StorageService.init();
