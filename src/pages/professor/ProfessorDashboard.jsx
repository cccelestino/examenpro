import { useState, useEffect } from 'react'
import { useAuth } from '../../context/AuthContext'
import { supabase } from '../../lib/supabase'
import { FileText, Users, BarChart3, AlertTriangle, Plus } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

export default function ProfessorDashboard() {
  const { profile } = useAuth()
  const navigate = useNavigate()
  const [stats, setStats] = useState({ examenes: 0, alumnos: 0, intentos: 0, infracciones: 0 })
  const [recentExams, setRecentExams] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (profile?.id) loadData()
  }, [profile])

  async function loadData() {
    try {
      const { data: examenes } = await supabase
        .from('examenes')
        .select('*, preguntas(id), intentos_examen(id, infracciones)')
        .eq('profesor_id', profile.id)
        .order('created_at', { ascending: false })

      if (!examenes) return

      const totalIntentos = examenes.reduce((s, e) => s + (e.intentos_examen?.length || 0), 0)
      const totalInfracciones = examenes.reduce((s, e) =>
        s + (e.intentos_examen?.reduce((si, i) => si + (i.infracciones || 0), 0) || 0), 0)

      setStats({
        examenes: examenes.length,
        alumnos: 0, // Would need assignment table
        intentos: totalIntentos,
        infracciones: totalInfracciones,
      })
      setRecentExams(examenes.slice(0, 5))
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const cards = [
    { label: 'Mis Exámenes', value: stats.examenes, icon: FileText, color: 'var(--accent-light)', bg: 'var(--accent-dim)' },
    { label: 'Intentos', value: stats.intentos, icon: BarChart3, color: 'var(--success)', bg: 'var(--success-dim)' },
    { label: 'Infracciones', value: stats.infracciones, icon: AlertTriangle, color: 'var(--danger)', bg: 'var(--danger-dim)' },
  ]

  if (loading) return <div className="page" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}><div className="spinner" style={{ width: 36, height: 36 }} /></div>

  return (
    <div className="page">
      <div className="page-header">
        <div className="page-header-left">
          <h1 className="page-title">Hola, {profile?.nombre_completo?.split(' ')[0]} 👋</h1>
          <p className="page-subtitle">Panel del profesor</p>
        </div>
        <button className="btn btn-primary" onClick={() => navigate('/profesor/examenes/nuevo')}>
          <Plus size={16} /> Crear Examen
        </button>
      </div>

      <div className="stats-grid mb-6" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
        {cards.map(c => {
          const Icon = c.icon
          return (
            <div key={c.label} className="stat-card">
              <div className="stat-icon" style={{ background: c.bg }}><Icon size={18} style={{ color: c.color }} /></div>
              <div className="stat-value" style={{ color: c.color }}>{c.value}</div>
              <div className="stat-label">{c.label}</div>
            </div>
          )
        })}
      </div>

      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1rem' }}>Exámenes recientes</h3>
          <button className="btn btn-secondary btn-sm" onClick={() => navigate('/profesor/examenes')}>Ver todos</button>
        </div>
        {recentExams.length === 0 ? (
          <div className="empty-state" style={{ padding: '24px 0' }}>
            <FileText size={32} />
            <h3>Sin exámenes</h3>
            <p>Crea tu primer examen para comenzar.</p>
            <button className="btn btn-primary btn-sm" onClick={() => navigate('/profesor/examenes/nuevo')}>
              <Plus size={14} /> Crear Examen
            </button>
          </div>
        ) : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr><th>Título</th><th>Preguntas</th><th>Intentos</th><th>Infracciones</th></tr>
              </thead>
              <tbody>
                {recentExams.map(e => (
                  <tr key={e.id} style={{ cursor: 'pointer' }} onClick={() => navigate(`/profesor/examenes/${e.id}/editar`)}>
                    <td><span className="text-primary-val">{e.titulo}</span></td>
                    <td><span className="badge badge-muted">{e.preguntas?.length || 0}</span></td>
                    <td>{e.intentos_examen?.length || 0}</td>
                    <td>
                      {(e.intentos_examen?.reduce((s, i) => s + (i.infracciones || 0), 0) || 0) > 0
                        ? <span className="badge badge-danger">{e.intentos_examen?.reduce((s, i) => s + (i.infracciones || 0), 0)}</span>
                        : <span style={{ color: 'var(--text-muted)' }}>—</span>
                      }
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
