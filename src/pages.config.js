import { lazy } from 'react';
import About from './pages/About';
import Events from './pages/Events';
import Home from './pages/Home';
import Login from './pages/Login';

// Lazy-loaded pages (code-split for smaller initial bundle)
const Admin = lazy(() => import('./pages/Admin'));
const AdminPlans = lazy(() => import('./pages/AdminPlans'));
const AdminSubscriptions = lazy(() => import('./pages/AdminSubscriptions'));
const ArticleView = lazy(() => import('./pages/ArticleView'));
const Checkout = lazy(() => import('./pages/Checkout'));
const Community = lazy(() => import('./pages/Community'));
const Concierge = lazy(() => import('./pages/Concierge'));
const EventCheckInAdmin = lazy(() => import('./pages/EventCheckInAdmin'));
const EventCheckInKiosk = lazy(() => import('./pages/EventCheckInKiosk'));
const EventScanner = lazy(() => import('./pages/EventScanner'));
const GoogleCalendar = lazy(() => import('./pages/GoogleCalendar'));
const Journal = lazy(() => import('./pages/Journal'));
const Marketplace = lazy(() => import('./pages/Marketplace'));
const MarqueeEvents = lazy(() => import('./pages/MarqueeEvents'));
const MediaLibrary = lazy(() => import('./pages/MediaLibrary'));
const Memberships = lazy(() => import('./pages/Memberships'));
const Notifications = lazy(() => import('./pages/Notifications'));
const EventDetail = lazy(() => import('./pages/EventDetail'));
const Profile = lazy(() => import('./pages/Profile'));
const Roadmap = lazy(() => import('./pages/Roadmap'));
const Shop = lazy(() => import('./pages/Shop'));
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
const Videos = lazy(() => import('./pages/Videos'));
import __Layout from './Layout.jsx';


export const PAGES = {
    "About": About,
    "Admin": Admin,
    "AdminPlans": AdminPlans,
    "AdminSubscriptions": AdminSubscriptions,
    "ArticleView": ArticleView,
    "Checkout": Checkout,
    "Community": Community,
    "Concierge": Concierge,
    "EventCheckInAdmin": EventCheckInAdmin,
    "EventCheckInKiosk": EventCheckInKiosk,
    "EventScanner": EventScanner,
    "Events": Events,
    "GoogleCalendar": GoogleCalendar,
    "Home": Home,
    "Journal": Journal,
    "Login": Login,
    "Marketplace": Marketplace,
    "MarqueeEvents": MarqueeEvents,
    "MediaLibrary": MediaLibrary,
    "Memberships": Memberships,
    "Notifications": Notifications,
    "EventDetail": EventDetail,
    "Profile": Profile,
    "Roadmap": Roadmap,
    "Shop": Shop,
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
    "Videos": Videos,
}

export const pagesConfig = {
    mainPage: "Home",
    Pages: PAGES,
    Layout: __Layout,
};