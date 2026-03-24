import { lazy } from 'react';
import Login from './pages/Login';

// Lazy-loaded pages (code-split for smaller initial bundle)
// Simplified routing: consolidated to essential staff management pages
const Admin = lazy(() => import('./pages/Admin'));
const AdminPlans = lazy(() => import('./pages/AdminPlans'));
const AdminSubscriptions = lazy(() => import('./pages/AdminSubscriptions'));
const EventCheckInAdmin = lazy(() => import('./pages/EventCheckInAdmin'));
const EventCheckInKiosk = lazy(() => import('./pages/EventCheckInKiosk'));
const EventDetail = lazy(() => import('./pages/EventDetail'));
const EventScanner = lazy(() => import('./pages/EventScanner'));
const MediaLibrary = lazy(() => import('./pages/MediaLibrary'));
const Memberships = lazy(() => import('./pages/Memberships'));
const Notifications = lazy(() => import('./pages/Notifications'));
const Profile = lazy(() => import('./pages/Profile'));
const Roadmap = lazy(() => import('./pages/Roadmap'));
const StaffAdmin = lazy(() => import('./pages/StaffAdmin'));
const StaffCheckIn = lazy(() => import('./pages/StaffCheckIn'));
const StaffDashboard = lazy(() => import('./pages/StaffDashboard'));
const StaffDoorSales = lazy(() => import('./pages/StaffDoorSales'));
const StaffEvents = lazy(() => import('./pages/StaffEvents'));
const StaffManage = lazy(() => import('./pages/StaffManage'));
const StaffTonightList = lazy(() => import('./pages/StaffTonightList'));
const StaffSync = lazy(() => import('./pages/StaffSync'));

import __Layout from './Layout.jsx';

// Consolidated routing: 21 pages (down from 28)
// Removed: Checkout, Events, GoogleCalendar, EventCheckInKiosk (→ StaffCheckIn), 
//          StaffChecklist, StaffVendors, StaffVenues, StaffVolunteerManagement, 
//          StaffVolunteers (→ StaffManage), StaffMembers (→ StaffManage)
// New: StaffAdmin, StaffManage

export const PAGES = {
    "Admin": Admin,
    "AdminPlans": AdminPlans,
    "AdminSubscriptions": AdminSubscriptions,
    "EventCheckInAdmin": EventCheckInAdmin,
    "EventCheckInKiosk": EventCheckInKiosk,
    "EventDetail": EventDetail,
    "EventScanner": EventScanner,
    "Login": Login,
    "MediaLibrary": MediaLibrary,
    "Memberships": Memberships,
    "Notifications": Notifications,
    "Profile": Profile,
    "Roadmap": Roadmap,
    "StaffAdmin": StaffAdmin,
    "StaffCheckIn": StaffCheckIn,
    "StaffDashboard": StaffDashboard,
    "StaffDoorSales": StaffDoorSales,
    "StaffEvents": StaffEvents,
    "StaffManage": StaffManage,
    "StaffSync": StaffSync,
    "StaffTonightList": StaffTonightList,
}

export const pagesConfig = {
    mainPage: "StaffDashboard",
    Pages: PAGES,
    Layout: __Layout,
};