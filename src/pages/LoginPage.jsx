import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { ShieldCheck, BookOpen, Users, Eye, EyeOff, AlertCircle } from 'lucide-react'

const ROLE_REDIRECTS = { admin: '/admin', profesor: '/profesor', alumno: '/alumno' }

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const { signIn, profile } = useAuth()
  const navigate = useNavigate()

  async function handleLogin(e) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await signIn(email, password)
      // Profile will be fetched by AuthContext; navigate after brief delay
      setTimeout(() => {
        const stored = JSON.parse(localStorage.getItem('sb-profile') || '{}')
        navigate('/')
      }, 300)
    } catch (err) {
      setError(err.message || 'Credenciales incorrectas')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-page">
      {/* Hero */}
      <div className="auth-hero">
        <div style={{ position: 'relative', zIndex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 48 }}>
            <div style={{
              width: 48, height: 48, borderRadius: 12,
              background: 'linear-gradient(135deg, var(--accent), var(--info))',
              display: 'flex', alignItems: 'center', justifyContent: 'center'
            }}>
              <BookOpen size={22} color="#fff" />
            </div>
            <div>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.4rem', fontWeight: 800 }}>ExamenPro</div>
              <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Sistema de Evaluación</div>
            </div>
          </div>

          <h1 style={{ fontSize: '2.4rem', marginBottom: 16, lineHeight: 1.1 }}>
            Evaluaciones<br />
            <span style={{ background: 'linear-gradient(135deg, var(--accent-light), var(--info))', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
              inteligentes y seguras
            </span>
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '1rem', lineHeight: 1.7, marginBottom: 48, maxWidth: 380 }}>
            Plataforma de exámenes en línea con monitoreo anti-trampas, gestión de roles y resultados en tiempo real.
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {[
              { icon: ShieldCheck, label: 'Anti-trampas activo', sub: 'Detección de cambio de pestaña y más', color: 'var(--success)' },
              { icon: Users, label: 'Multi-rol', sub: 'Admin, Profesor y Alumno', color: 'var(--accent-light)' },
              { icon: BookOpen, label: 'Exámenes flexibles', sub: 'Múltiple opción, V/F y preguntas abiertas', color: 'var(--info)' },
            ].map(item => {
              const Icon = item.icon
              return (
                <div key={item.label} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div style={{ width: 36, height: 36, borderRadius: 8, background: `${item.color}18`, border: `1px solid ${item.color}33`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <Icon size={16} style={{ color: item.color }} />
                  </div>
                  <div>
                    <div style={{ fontSize: '0.875rem', fontWeight: 600 }}>{item.label}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{item.sub}</div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* Form */}
      <div className="auth-form-area">
        <div className="auth-form-box">
          <div>
            <h2 style={{ fontSize: '1.6rem', marginBottom: 6 }}>Bienvenido</h2>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>Ingresa con tus credenciales institucionales</p>
          </div>

          {error && (
            <div className="alert alert-danger">
              <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="form-group">
              <label className="form-label">Correo electrónico</label>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="usuario@institucion.edu.mx"
                required
                autoComplete="email"
              />
            </div>

            <div className="form-group">
              <label className="form-label">Contraseña</label>
              <div style={{ position: 'relative' }}>
                <input
                  type={showPass ? 'text' : 'password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  autoComplete="current-password"
                  style={{ paddingRight: 44 }}
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: 'var(--text-muted)', padding: 4, cursor: 'pointer' }}
                >
                  {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button type="submit" className="btn btn-primary btn-lg w-full" disabled={loading} style={{ marginTop: 4 }}>
              {loading ? <><div className="spinner" />Ingresando...</> : 'Ingresar'}
            </button>
          </form>

          <div style={{ textAlign: 'center' }}>
            <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', lineHeight: 1.6 }}>
              Las cuentas son creadas por el administrador del sistema.<br />
              Contacta a soporte si no puedes ingresar.
            </p>
          </div>

          <div style={{
            padding: '12px 16px',
            background: 'var(--bg-secondary)',
            borderRadius: 'var(--radius-sm)',
            border: '1px solid var(--border-light)',
            fontSize: '0.75rem',
            color: 'var(--text-muted)',
            lineHeight: 1.6
          }}>
            <strong style={{ color: 'var(--text-secondary)', display: 'block', marginBottom: 4 }}>Demo — Credenciales:</strong>
            admin@demo.com / Admin123<br />
            profesor@demo.com / Prof123<br />
            alumno@demo.com / Alumno123
          </div>
        </div>
      </div>
    </div>
  )
}
