/**
 * Happenenis.co - Notifications Service
 * Handles notification alerts creation, counts, and list retrievals
 */

const NotificationsService = {
  // Retrieve all notifications from storage
  getAll() {
    return StorageService.get(STORAGE_KEYS.NOTIFICATIONS) || [];
  },

  // Retrieve user notifications
  getUserNotifications(userId) {
    const notifications = this.getAll();
    return notifications.filter(n => n.userId === userId);
  },

  // Add new notification record
  add(userId, type, title, message) {
    const notifications = this.getAll();
    const newNotif = {
      id: 'nt-' + Math.floor(Math.random() * 1000000),
      userId: userId,
      type: type, // booking_confirmed, reminder, organizer_updates, new_events
      title: title.trim(),
      message: message.trim(),
      timestamp: new Date().toISOString(),
      read: false
    };

    notifications.push(newNotif);
    StorageService.set(STORAGE_KEYS.NOTIFICATIONS, notifications);
    return newNotif;
  },

  // Mark specific notification as read
  markAsRead(notifId) {
    const notifications = this.getAll();
    const index = notifications.findIndex(n => n.id === notifId);
    if (index !== -1) {
      notifications[index].read = true;
      StorageService.set(STORAGE_KEYS.NOTIFICATIONS, notifications);
      return true;
    }
    return false;
  },

  // Clear notifications for a specific user
  clearUserNotifications(userId) {
    const notifications = this.getAll();
    const filtered = notifications.filter(n => n.userId !== userId);
    StorageService.set(STORAGE_KEYS.NOTIFICATIONS, filtered);
  }
};
