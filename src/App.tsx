import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { ProtectedRoute } from '@/components/admin'
import {
  Landing,
  Login,
  Signup,
  Dashboard,
  EventWizard,
  Designer,
  Assignment,
  Share,
  GuestSearch,
  GuestMap,
} from '@/pages'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public routes */}
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />

        {/* Guest routes (public) */}
        <Route path="/e/:eventId" element={<GuestSearch />} />
        <Route path="/e/:eventId/map" element={<GuestMap />} />

        {/* Protected admin routes */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/event/:eventId/wizard"
          element={
            <ProtectedRoute>
              <EventWizard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/event/:eventId/design"
          element={
            <ProtectedRoute>
              <Designer />
            </ProtectedRoute>
          }
        />
        <Route
          path="/event/:eventId/assign"
          element={
            <ProtectedRoute>
              <Assignment />
            </ProtectedRoute>
          }
        />
        <Route
          path="/event/:eventId/share"
          element={
            <ProtectedRoute>
              <Share />
            </ProtectedRoute>
          }
        />

        {/* Catch-all redirect */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
