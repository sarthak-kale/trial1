/**
 * Happenenis.co - Authentication Engine
 * Handles user login, registration, password validation, and route protection guards
 */

const AuthService = {
  // Check session and redirect if unauthorized
  checkAuth(requireOrganizer = false) {
    const session = StorageService.get(STORAGE_KEYS.SESSION);
    
    if (!session) {
      // Redirect to login
      App.showToast('Please log in to continue', 'error');
      setTimeout(() => {
        window.location.href = 'login.html';
      }, 1000);
      return false;
    }

    if (requireOrganizer && !session.isOrganizer) {
      App.showToast('Organizer access required. Please subscribe.', 'error');
      setTimeout(() => {
        window.location.href = 'index.html#pricing';
      }, 1500);
      return false;
    }

    return session;
  },

  // Signup flow
  signUp(name, email, password) {
    const users = StorageService.get(STORAGE_KEYS.USERS) || [];
    
    // Check if user already exists
    const exists = users.some(u => u.email.toLowerCase() === email.toLowerCase());
    if (exists) {
      return { success: false, message: 'Email already registered' };
    }

    const newUser = {
      id: 'usr-' + Math.floor(Math.random() * 1000000),
      name: name.trim(),
      email: email.trim().toLowerCase(),
      password: password, // Vanilla simulation
      isOrganizer: false,
      photo: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=80&q=80', // Default luxury avatar placeholder
      favorites: [],
      created_at: new Date().toISOString()
    };

    users.push(newUser);
    StorageService.set(STORAGE_KEYS.USERS, users);

    // Auto login after signup
    this.createSession(newUser);

    // Trigger Welcome Notification
    this.sendWelcomeNotification(newUser.id);

    return { success: true, user: newUser };
  },

  // Login flow
  login(email, password) {
    const users = StorageService.get(STORAGE_KEYS.USERS) || [];
    const user = users.find(u => u.email.toLowerCase() === email.trim().toLowerCase());

    if (!user) {
      return { success: false, message: 'User account not found' };
    }

    if (user.password !== password) {
      return { success: false, message: 'Incorrect email or password' };
    }

    this.createSession(user);
    return { success: true, user: user };
  },

  // Session storage creation
  createSession(user) {
    const sessionData = {
      id: user.id,
      name: user.name,
      email: user.email,
      isOrganizer: user.isOrganizer,
      photo: user.photo
    };
    StorageService.set(STORAGE_KEYS.SESSION, sessionData);
  },

  // Logout session
  logout() {
    StorageService.remove(STORAGE_KEYS.SESSION);
    window.location.href = 'index.html';
  },

  // Send a welcome notification to newly registered users
  sendWelcomeNotification(userId) {
    const notifications = StorageService.get(STORAGE_KEYS.NOTIFICATIONS) || [];
    const newNotif = {
      id: 'nt-' + Math.floor(Math.random() * 100000),
      userId: userId,
      type: 'organizer_updates',
      title: 'Welcome to Happenenis.co!',
      message: 'Explore premium events around the globe. Get ready to experience luxury entertainment booking.',
      timestamp: new Date().toISOString(),
      read: false
    };
    notifications.push(newNotif);
    StorageService.set(STORAGE_KEYS.NOTIFICATIONS, notifications);
  }
};

// Bind UI Forms on Load (No inline JavaScript compliance)
document.addEventListener('DOMContentLoaded', () => {
  const loginForm = document.getElementById('login-form');
  const signupForm = document.getElementById('signup-form');

  if (loginForm) {
    loginForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const email = document.getElementById('login-email').value;
      const password = document.getElementById('login-password').value;

      const res = AuthService.login(email, password);
      if (res.success) {
        App.showToast('Welcome back, ' + res.user.name.split(' ')[0], 'success');
        setTimeout(() => {
          window.location.href = res.user.isOrganizer ? 'organizer-dashboard.html' : 'home.html';
        }, 1000);
      } else {
        App.showToast(res.message, 'error');
      }
    });
  }

  if (signupForm) {
    signupForm.addEventListener('signup', (e) => e.preventDefault()); // Safety
    signupForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('signup-name').value;
      const email = document.getElementById('signup-email').value;
      const password = document.getElementById('signup-password').value;

      const res = AuthService.signUp(name, email, password);
      if (res.success) {
        App.showToast('Account created successfully!', 'success');
        setTimeout(() => {
          window.location.href = 'home.html';
        }, 1000);
      } else {
        App.showToast(res.message, 'error');
      }
    });
  }
});

