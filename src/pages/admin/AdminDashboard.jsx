import { useState, useEffect } from 'react'
import { supabase } from '../../lib/supabase'
import { Users, FileText, GraduationCap, BookOpen, TrendingUp, AlertTriangle } from 'lucide-react'

export default function AdminDashboard() {
  const [stats, setStats] = useState({ users: 0, profesores: 0, alumnos: 0, examenes: 0, intentos: 0, infracciones: 0 })
  const [loading, setLoading] = useState(true)
  const [recentAttempts, setRecentAttempts] = useState([])

  useEffect(() => {
    loadStats()
  }, [])

  async function loadStats() {
    try {
      const [users, profs, alumnos, examenes, intentos] = await Promise.all([
        supabase.from('usuarios').select('id', { count: 'exact', head: true }),
        supabase.from('usuarios').select('id', { count: 'exact', head: true }).eq('rol', 'profesor'),
        supabase.from('usuarios').select('id', { count: 'exact', head: true }).eq('rol', 'alumno'),
        supabase.from('examenes').select('id', { count: 'exact', head: true }),
        supabase.from('intentos_examen').select('id, infracciones, fecha_fin, examenes(titulo), usuarios(nombre_completo)', { count: 'exact' }).order('created_at', { ascending: false }).limit(10),
      ])

      const totalInfracciones = intentos.data?.reduce((sum, i) => sum + (i.infracciones || 0), 0) || 0

      setStats({
        users: users.count || 0,
        profesores: profs.count || 0,
        alumnos: alumnos.count || 0,
        examenes: examenes.count || 0,
        intentos: intentos.count || 0,
        infracciones: totalInfracciones,
      })
      setRecentAttempts(intentos.data || [])
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const statCards = [
    { label: 'Total Usuarios', value: stats.users, icon: Users, color: 'var(--accent-light)', bg: 'var(--accent-dim)' },
    { label: 'Profesores', value: stats.profesores, icon: GraduationCap, color: 'var(--info)', bg: 'var(--info-dim)' },
    { label: 'Alumnos', value: stats.alumnos, icon: BookOpen, color: 'var(--success)', bg: 'var(--success-dim)' },
    { label: 'Exámenes', value: stats.examenes, icon: FileText, color: 'var(--warning)', bg: 'var(--warning-dim)' },
    { label: 'Intentos', value: stats.intentos, icon: TrendingUp, color: 'var(--accent-light)', bg: 'var(--accent-dim)' },
    { label: 'Infracciones', value: stats.infracciones, icon: AlertTriangle, color: 'var(--danger)', bg: 'var(--danger-dim)' },
  ]

  if (loading) return (
    <div className="page" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div className="spinner" style={{ width: 36, height: 36 }} />
    </div>
  )

  return (
    <div className="page">
      <div className="page-header">
        <div className="page-header-left">
          <h1 className="page-title">Panel de Administración</h1>
          <p className="page-subtitle">Resumen general del sistema</p>
        </div>
      </div>

      <div className="stats-grid mb-6">
        {statCards.map(card => {
          const Icon = card.icon
          return (
            <div key={card.label} className="stat-card">
              <div className="stat-icon" style={{ background: card.bg }}>
                <Icon size={18} style={{ color: card.color }} />
              </div>
              <div className="stat-value" style={{ color: card.color }}>{card.value}</div>
              <div className="stat-label">{card.label}</div>
            </div>
          )
        })}
      </div>

      <div className="card">
        <h3 style={{ fontFamily: 'var(--font-display)', marginBottom: 20, fontSize: '1rem' }}>Intentos recientes</h3>
        {recentAttempts.length === 0 ? (
          <div className="empty-state" style={{ padding: '30px 0' }}>
            <p>No hay intentos registrados aún.</p>
          </div>
        ) : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Alumno</th>
                  <th>Examen</th>
                  <th>Estado</th>
                  <th>Infracciones</th>
                </tr>
              </thead>
              <tbody>
                {recentAttempts.map(intento => (
                  <tr key={intento.id}>
                    <td><span className="text-primary-val">{intento.usuarios?.nombre_completo || '—'}</span></td>
                    <td>{intento.examenes?.titulo || '—'}</td>
                    <td>
                      <span className={`badge ${intento.fecha_fin ? 'badge-success' : 'badge-warning'}`}>
                        {intento.fecha_fin ? 'Finalizado' : 'En curso'}
                      </span>
                    </td>
                    <td>
                      {intento.infracciones > 0 ? (
                        <span className="badge badge-danger">{intento.infracciones} ⚠</span>
                      ) : (
                        <span className="badge badge-muted">0</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
