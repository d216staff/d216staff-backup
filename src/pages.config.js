import Home from './pages/Home';
import Events from './pages/Events';
import Memberships from './pages/Memberships';
import Journal from './pages/Journal';
import ArticleView from './pages/ArticleView';
import About from './pages/About';
import Layout from './Layout.jsx';


export const PAGES = {
    "Home": Home,
    "Events": Events,
    "Memberships": Memberships,
    "Journal": Journal,
    "ArticleView": ArticleView,
    "About": About,
}

export const pagesConfig = {
    mainPage: "Home",
    Pages: PAGES,
    Layout: Layout,
};