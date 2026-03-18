import { base44 } from './base44Client';

// Entity access — all entities are available via base44.entities.<Name>
// Individual entity imports used across the app pull from here
export const {
  Address,
  Article,
  AppSettings,
  CartItem,
  ChatMessage,
  Comp,
  Event,
  EventCheckIn,
  EventChecklistTask,
  GalleryPhoto,
  GuestEntry,
  MediaFile,
  Member,
  Notification,
  Order,
  PaymentMethod,
  Product,
  ProfileUpdate,
  RSVP,
  Subscription,
  SubscriptionPlan,
  User: UserEntity,
  Vendor,
  VendorCheckIn,
  Venue,
  Video,
  Volunteer,
  VolunteerAssignment,
  VolunteerRole,
  VolunteerShift,
  MessageThread,
  NotificationPreference,
  NotificationTemplate,
  PushToken,
} = base44.entities;

// Auth SDK
export const User = base44.auth;