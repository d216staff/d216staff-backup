import Home from './pages/Home';
import Events from './pages/Events';
import Memberships from './pages/Memberships';
import Journal from './pages/Journal';
import ArticleView from './pages/ArticleView';
import About from './pages/About';
import Videos from './pages/Videos';
import Community from './pages/Community';
import Concierge from './pages/Concierge';
import Profile from './pages/Profile';
import Admin from './pages/Admin';
import MediaLibrary from './pages/MediaLibrary';
import AdminSubscriptions from './pages/AdminSubscriptions';
import MarqueeEvents from './pages/MarqueeEvents';
import EventCheckInAdmin from './pages/EventCheckInAdmin';
import EventCheckInKiosk from './pages/EventCheckInKiosk';
import EventScanner from './pages/EventScanner';
import Marketplace from './pages/Marketplace';
import Checkout from './pages/Checkout';
import Shop from './pages/Shop';
import AdminPlans from './pages/AdminPlans';
import StaffDashboard from './pages/StaffDashboard';
import StaffEvents from './pages/StaffEvents';
import StaffTonightList from './pages/StaffTonightList';
import StaffDoorSales from './pages/StaffDoorSales';
import StaffChecklist from './pages/StaffChecklist';
import StaffVendors from './pages/StaffVendors';
import StaffSync from './pages/StaffSync';
import StaffCheckIn from './pages/StaffCheckIn';
import StaffVolunteers from './pages/StaffVolunteers';
import StaffVenues from './pages/StaffVenues';
import StaffVolunteerManagement from './pages/StaffVolunteerManagement';
import StaffMembers from './pages/StaffMembers';
import __Layout from './Layout.jsx';


export const PAGES = {
    "Home": Home,
    "Events": Events,
    "Memberships": Memberships,
    "Journal": Journal,
    "ArticleView": ArticleView,
    "About": About,
    "Videos": Videos,
    "Community": Community,
    "Concierge": Concierge,
    "Profile": Profile,
    "Admin": Admin,
    "MediaLibrary": MediaLibrary,
    "AdminSubscriptions": AdminSubscriptions,
    "MarqueeEvents": MarqueeEvents,
    "EventCheckInAdmin": EventCheckInAdmin,
    "EventCheckInKiosk": EventCheckInKiosk,
    "EventScanner": EventScanner,
    "Marketplace": Marketplace,
    "Checkout": Checkout,
    "Shop": Shop,
    "AdminPlans": AdminPlans,
    "StaffDashboard": StaffDashboard,
    "StaffEvents": StaffEvents,
    "StaffTonightList": StaffTonightList,
    "StaffDoorSales": StaffDoorSales,
    "StaffChecklist": StaffChecklist,
    "StaffVendors": StaffVendors,
    "StaffSync": StaffSync,
    "StaffCheckIn": StaffCheckIn,
    "StaffVolunteers": StaffVolunteers,
    "StaffVenues": StaffVenues,
    "StaffVolunteerManagement": StaffVolunteerManagement,
    "StaffMembers": StaffMembers,
}

export const pagesConfig = {
    mainPage: "Home",
    Pages: PAGES,
    Layout: __Layout,
};