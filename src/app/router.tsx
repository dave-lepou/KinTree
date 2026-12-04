import {
  createBrowserRouter,
  createRoutesFromElements,
  Route,
} from 'react-router'
import App from './App'
import Home from '../pages/Home'
import VenueRoster from '../components/roster/VenueRoster'
import KidzZone from '../pages/KidzZone'
import PrivateFeed from '../pages/PrivateFeed'
import AdminManage from '../pages/AdminManage'
import StaffZone from '../pages/StaffZone'
import ProfilePage from '../pages/ProfilePage'

const routes = createRoutesFromElements(
  <Route path="/" element={<App />}>
    <Route index element={<Home />} />
    <Route path="venues/:venueId" element={<VenueRoster />} />
    <Route path="/kidz-zone" element={<KidzZone />} />
    <Route path="/private-feed" element={<PrivateFeed />} />
    <Route path="/staff-zone" element={<StaffZone />} />
    <Route path="/admin" element={<AdminManage />} />
    <Route path="/profile" element={<ProfilePage />} />
  </Route>,
)

export const router = createBrowserRouter(routes)
