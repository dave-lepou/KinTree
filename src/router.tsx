import {
  createBrowserRouter,
  createRoutesFromElements,
  Route,
} from 'react-router'
import App from './App'
import Home from './pages/Home'
import VenueRoster from './pages/VenueRoster'

const routes = createRoutesFromElements(
  <Route path="/" element={<App />}>
    <Route index element={<Home />} />
    <Route path="venues/:venueId" element={<VenueRoster />} />
  </Route>,
)

export const router = createBrowserRouter(routes)
