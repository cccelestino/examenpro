import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { supabase } from '../../lib/supabase'
import { BookOpen, Clock, CheckCircle, Play, BarChart3 } from 'lucide-react'

export default function StudentDashboard() {
  const { profile } = useAuth()
  const navigate = useNavigate()
  const [exams, setExams] = useState([])
  const [myAttempts, setMyAttempts] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (profile?.id) loadData()
  }, [profile])

  async function loadData() {
    const [examsRes, attemptsRes] = await Promise.all([
      supabase.from('examenes').select('*, preguntas(id)').lte('fecha_disponibilidad', new Date().toISOString()).or('fecha_disponibilidad.is.null'),
      supabase.from('intentos_examen').select('*').eq('alumno_id', profile.id),
    ])
    setExams(examsRes.data || [])
    setMyAttempts(attemptsRes.data || [])
    setLoading(false)
  }

  const completedIds = new Set(myAttempts.filter(a => a.fecha_fin).map(a => a.examen_id))
  const pending = exams.filter(e => !completedIds.has(e.id))
  const completed = exams.filter(e => completedIds.has(e.id))

  const cards = [
    { label: 'Exámenes pendientes', value: pending.length, icon: Clock, color: 'var(--warning)', bg: 'var(--warning-dim)' },
    { label: 'Exámenes completados', value: completed.length, icon: CheckCircle, color: 'var(--success)', bg: 'var(--success-dim)' },
    { label: 'Total disponibles', value: exams.length, icon: BookOpen, color: 'var(--accent-light)', bg: 'var(--accent-dim)' },
  ]

  if (loading) return <div className="page" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}><div className="spinner" style={{ width: 36, height: 36 }} /></div>

  return (
    <div className="page">
      <div className="page-header">
        <div className="page-header-left">
          <h1 className="page-title">Hola, {profile?.nombre_completo?.split(' ')[0]} 👋</h1>
          <p className="page-subtitle">Panel del alumno</p>
        </div>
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
        <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1rem', marginBottom: 16 }}>Próximos exámenes</h3>
        {pending.length === 0 ? (
          <div className="empty-state" style={{ padding: '24px 0' }}>
            <CheckCircle size={36} style={{ color: 'var(--success)' }} />
            <h3>¡Al día!</h3>
            <p>No tienes exámenes pendientes por ahora.</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {pending.slice(0, 5).map(exam => (
              <div key={exam.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px', background: 'var(--bg-secondary)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-light)' }}>
                <div style={{ width: 36, height: 36, borderRadius: 8, background: 'var(--accent-dim)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <BookOpen size={16} style={{ color: 'var(--accent-light)' }} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 600, fontSize: '0.875rem', marginBottom: 2 }}>{exam.titulo}</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'flex', gap: 10 }}>
                    <span>{exam.tiempo_limite} min</span>
                    <span>{exam.preguntas?.length || 0} preguntas</span>
                  </div>
                </div>
                <button className="btn btn-primary btn-sm" onClick={() => navigate(`/examen/${exam.id}`)}>
                  <Play size={13} /> Iniciar
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
