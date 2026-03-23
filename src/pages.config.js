import { lazy } from 'react';
import Login from './pages/Login';

// Lazy-loaded pages (code-split for smaller initial bundle)
const Admin = lazy(() => import('./pages/Admin'));
const AdminPlans = lazy(() => import('./pages/AdminPlans'));
const AdminSubscriptions = lazy(() => import('./pages/AdminSubscriptions'));
const Checkout = lazy(() => import('./pages/Checkout'));
const Events = lazy(() => import('./pages/Events'));
const EventCheckInAdmin = lazy(() => import('./pages/EventCheckInAdmin'));
const EventCheckInKiosk = lazy(() => import('./pages/EventCheckInKiosk'));
const EventDetail = lazy(() => import('./pages/EventDetail'));
const EventScanner = lazy(() => import('./pages/EventScanner'));
const GoogleCalendar = lazy(() => import('./pages/GoogleCalendar'));
const MediaLibrary = lazy(() => import('./pages/MediaLibrary'));
const Memberships = lazy(() => import('./pages/Memberships'));
const Notifications = lazy(() => import('./pages/Notifications'));
const Profile = lazy(() => import('./pages/Profile'));
const Roadmap = lazy(() => import('./pages/Roadmap'));
const StaffCheckIn = lazy(() => import('./pages/StaffCheckIn'));
const StaffChecklist = lazy(() => import('./pages/StaffChecklist'));
const StaffDashboard = lazy(() => import('./pages/StaffDashboard'));
const StaffDoorSales = lazy(() => import('./pages/StaffDoorSales'));
const StaffEvents = lazy(() => import('./pages/StaffEvents'));
const StaffMembers = lazy(() => import('./pages/StaffMembers'));
const StaffSync = lazy(() => import('./pages/StaffSync'));
const StaffTonightList = lazy(() => import('./pages/StaffTonightList'));
const StaffVendors = lazy(() => import('./pages/StaffVendors'));
const StaffVenues = lazy(() => import('./pages/StaffVenues'));
const StaffVolunteerManagement = lazy(() => import('./pages/StaffVolunteerManagement'));
const StaffVolunteers = lazy(() => import('./pages/StaffVolunteers'));

import __Layout from './Layout.jsx';


export const PAGES = {
    "Admin": Admin,
    "AdminPlans": AdminPlans,
    "AdminSubscriptions": AdminSubscriptions,
    "Checkout": Checkout,
    "Events": Events,
    "EventCheckInAdmin": EventCheckInAdmin,
    "EventCheckInKiosk": EventCheckInKiosk,
    "EventDetail": EventDetail,
    "EventScanner": EventScanner,
    "GoogleCalendar": GoogleCalendar,
    "Login": Login,
    "MediaLibrary": MediaLibrary,
    "Memberships": Memberships,
    "Notifications": Notifications,
    "Profile": Profile,
    "Roadmap": Roadmap,
    "StaffCheckIn": StaffCheckIn,
    "StaffChecklist": StaffChecklist,
    "StaffDashboard": StaffDashboard,
    "StaffDoorSales": StaffDoorSales,
    "StaffEvents": StaffEvents,
    "StaffMembers": StaffMembers,
    "StaffSync": StaffSync,
    "StaffTonightList": StaffTonightList,
    "StaffVendors": StaffVendors,
    "StaffVenues": StaffVenues,
    "StaffVolunteerManagement": StaffVolunteerManagement,
    "StaffVolunteers": StaffVolunteers,
}

export const pagesConfig = {
    mainPage: "StaffDashboard",
    Pages: PAGES,
    Layout: __Layout,
};