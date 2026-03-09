import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import './styles/global.css'

// Pages
import LoginPage from './pages/LoginPage'
import AdminDashboard from './pages/admin/AdminDashboard'
import AdminUsers from './pages/admin/AdminUsers'
import AdminExams from './pages/admin/AdminExams'
import ProfessorDashboard from './pages/professor/ProfessorDashboard'
import ProfessorExams from './pages/professor/ProfessorExams'
import ExamEditor from './pages/professor/ExamEditor'
import ProfessorResults from './pages/professor/ProfessorResults'
import StudentDashboard from './pages/student/StudentDashboard'
import StudentExams from './pages/student/StudentExams'
import TakeExam from './pages/exam/TakeExam'
import ExamResult from './pages/exam/ExamResult'
import NotFound from './pages/NotFound'

// Layouts
import DashboardLayout from './components/shared/DashboardLayout'

function ProtectedRoute({ children, roles }) {
  const { user, profile, loading } = useAuth()

  if (loading) return (
    <div className="loading-screen">
      <div className="spinner" style={{ width: 36, height: 36, borderWidth: 3 }} />
      <span style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>Cargando...</span>
    </div>
  )

  if (!user) return <Navigate to="/login" replace />
  if (roles && profile && !roles.includes(profile.rol)) return <Navigate to="/" replace />

  return children
}

function RoleRedirect() {
  const { profile, loading } = useAuth()
  if (loading) return null
  if (!profile) return <Navigate to="/login" replace />
  
  const routes = {
    admin: '/admin',
    profesor: '/profesor',
    alumno: '/alumno',
  }
  return <Navigate to={routes[profile.rol] || '/login'} replace />
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/" element={<ProtectedRoute><RoleRedirect /></ProtectedRoute>} />

          {/* Admin */}
          <Route path="/admin" element={<ProtectedRoute roles={['admin']}><DashboardLayout /></ProtectedRoute>}>
            <Route index element={<AdminDashboard />} />
            <Route path="usuarios" element={<AdminUsers />} />
            <Route path="examenes" element={<AdminExams />} />
          </Route>

          {/* Professor */}
          <Route path="/profesor" element={<ProtectedRoute roles={['profesor']}><DashboardLayout /></ProtectedRoute>}>
            <Route index element={<ProfessorDashboard />} />
            <Route path="examenes" element={<ProfessorExams />} />
            <Route path="examenes/nuevo" element={<ExamEditor />} />
            <Route path="examenes/:id/editar" element={<ExamEditor />} />
            <Route path="resultados" element={<ProfessorResults />} />
          </Route>

          {/* Student */}
          <Route path="/alumno" element={<ProtectedRoute roles={['alumno']}><DashboardLayout /></ProtectedRoute>}>
            <Route index element={<StudentDashboard />} />
            <Route path="examenes" element={<StudentExams />} />
          </Route>

          {/* Exam taking (fullscreen, no layout) */}
          <Route path="/examen/:id" element={<ProtectedRoute roles={['alumno']}><TakeExam /></ProtectedRoute>} />
          <Route path="/examen/:id/resultado" element={<ProtectedRoute><ExamResult /></ProtectedRoute>} />

          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
