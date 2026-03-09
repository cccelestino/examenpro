import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import {
  LayoutDashboard, Users, FileText, BookOpen,
  ClipboardList, BarChart3, LogOut, GraduationCap,
  ShieldCheck, ChevronRight
} from 'lucide-react'

const NAV_CONFIG = {
  admin: [
    {
      section: 'Principal',
      items: [
        { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
        { to: '/admin/usuarios', label: 'Usuarios', icon: Users },
        { to: '/admin/examenes', label: 'Exámenes', icon: FileText },
      ]
    }
  ],
  profesor: [
    {
      section: 'Principal',
      items: [
        { to: '/profesor', label: 'Dashboard', icon: LayoutDashboard, end: true },
        { to: '/profesor/examenes', label: 'Mis Exámenes', icon: FileText },
        { to: '/profesor/resultados', label: 'Resultados', icon: BarChart3 },
      ]
    }
  ],
  alumno: [
    {
      section: 'Principal',
      items: [
        { to: '/alumno', label: 'Dashboard', icon: LayoutDashboard, end: true },
        { to: '/alumno/examenes', label: 'Mis Exámenes', icon: BookOpen },
      ]
    }
  ],
}

const ROLE_LABELS = {
  admin: { label: 'Administrador', icon: ShieldCheck, color: 'var(--danger)' },
  profesor: { label: 'Profesor', icon: GraduationCap, color: 'var(--accent-light)' },
  alumno: { label: 'Alumno', icon: Users, color: 'var(--success)' },
}

export default function DashboardLayout() {
  const { profile, signOut } = useAuth()
  const navigate = useNavigate()
  const rol = profile?.rol

  const roleInfo = ROLE_LABELS[rol] || {}
  const RoleIcon = roleInfo.icon || Users
  const navSections = NAV_CONFIG[rol] || []

  async function handleSignOut() {
    await signOut()
    navigate('/login')
  }

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-logo">
          <div className="logo-text">ExamenPro</div>
          <div className="logo-sub">Sistema de Evaluación</div>
        </div>

        <nav className="sidebar-nav">
          {navSections.map(section => (
            <div key={section.section} className="nav-section">
              <div className="nav-section-label">{section.section}</div>
              {section.items.map(item => {
                const Icon = item.icon
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
                  >
                    <Icon size={16} />
                    {item.label}
                  </NavLink>
                )
              })}
            </div>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div style={{
            padding: '12px',
            background: 'var(--bg-card)',
            borderRadius: 'var(--radius-sm)',
            marginBottom: 8,
            border: '1px solid var(--border-light)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
              <div style={{
                width: 32, height: 32, borderRadius: '50%',
                background: `${roleInfo.color}22`,
                border: `1px solid ${roleInfo.color}44`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                flexShrink: 0
              }}>
                <RoleIcon size={14} style={{ color: roleInfo.color }} />
              </div>
              <div style={{ overflow: 'hidden' }}>
                <div style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {profile?.nombre_completo || 'Usuario'}
                </div>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{roleInfo.label}</div>
              </div>
            </div>
          </div>
          <button onClick={handleSignOut} className="nav-item" style={{ color: 'var(--danger)', width: '100%' }}>
            <LogOut size={16} />
            Cerrar sesión
          </button>
        </div>
      </aside>

      <div className="main-content">
        <Outlet />
      </div>
    </div>
  )
}
