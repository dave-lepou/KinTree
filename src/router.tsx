import {
  createBrowserRouter,
  createRoutesFromElements,
  Route,
} from 'react-router'
import App from './App'
import Home from './pages/Home'

const routes = createRoutesFromElements(
  <Route path="/" element={<App />}>
    <Route index element={<Home />} />
  </Route>,
)

export const router = createBrowserRouter(routes)
