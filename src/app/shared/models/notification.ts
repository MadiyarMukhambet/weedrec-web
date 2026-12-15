export interface AppNotification {
  id: string;
  /** Recipient: every user sees only their own notifications. */
  userId: string;
  message: string;
  read: boolean;
  createdAt: string;
}
