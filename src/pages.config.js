import About from './pages/About';
import Admin from './pages/Admin';
import AdminPlans from './pages/AdminPlans';
import AdminSubscriptions from './pages/AdminSubscriptions';
import ArticleView from './pages/ArticleView';
import Checkout from './pages/Checkout';
import Community from './pages/Community';
import Concierge from './pages/Concierge';
import EventCheckInAdmin from './pages/EventCheckInAdmin';
import EventCheckInKiosk from './pages/EventCheckInKiosk';
import EventScanner from './pages/EventScanner';
import Events from './pages/Events';
import Home from './pages/Home';
import Journal from './pages/Journal';
import Marketplace from './pages/Marketplace';
import MarqueeEvents from './pages/MarqueeEvents';
import MediaLibrary from './pages/MediaLibrary';
import Memberships from './pages/Memberships';
import Profile from './pages/Profile';
import Roadmap from './pages/Roadmap';
import Shop from './pages/Shop';
import StaffCheckIn from './pages/StaffCheckIn';
import StaffChecklist from './pages/StaffChecklist';
import StaffDashboard from './pages/StaffDashboard';
import StaffDoorSales from './pages/StaffDoorSales';
import StaffEvents from './pages/StaffEvents';
import StaffMembers from './pages/StaffMembers';
import StaffSync from './pages/StaffSync';
import StaffTonightList from './pages/StaffTonightList';
import StaffVendors from './pages/StaffVendors';
import StaffVenues from './pages/StaffVenues';
import StaffVolunteerManagement from './pages/StaffVolunteerManagement';
import StaffVolunteers from './pages/StaffVolunteers';
import Videos from './pages/Videos';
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
    "Home": Home,
    "Journal": Journal,
    "Marketplace": Marketplace,
    "MarqueeEvents": MarqueeEvents,
    "MediaLibrary": MediaLibrary,
    "Memberships": Memberships,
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