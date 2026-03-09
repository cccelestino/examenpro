import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { supabase } from '../../lib/supabase'
import { BookOpen, Play, CheckCircle, Clock, Lock, BarChart3 } from 'lucide-react'

export default function StudentExams() {
  const { profile } = useAuth()
  const navigate = useNavigate()
  const [exams, setExams] = useState([])
  const [attempts, setAttempts] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (profile?.id) loadData()
  }, [profile])

  async function loadData() {
    const [examsRes, attemptsRes] = await Promise.all([
      supabase.from('examenes').select('*, preguntas(id)'),
      supabase.from('intentos_examen').select('*').eq('alumno_id', profile.id),
    ])
    setExams(examsRes.data || [])
    setAttempts(attemptsRes.data || [])
    setLoading(false)
  }

  function getExamStatus(exam) {
    const examAttempts = attempts.filter(a => a.examen_id === exam.id)
    const completed = examAttempts.find(a => a.fecha_fin)
    const inProgress = examAttempts.find(a => !a.fecha_fin)
    const available = !exam.fecha_disponibilidad || new Date(exam.fecha_disponibilidad) <= new Date()

    if (!available) return { status: 'programado', label: 'Programado', canStart: false }
    if (inProgress) return { status: 'en_curso', label: 'En curso', canStart: true, attemptId: inProgress.id }
    if (completed) {
      const canRetry = (exam.intentos_permitidos || 1) > examAttempts.filter(a => a.fecha_fin).length
      return { status: 'completado', label: 'Completado', canStart: canRetry, attempt: completed }
    }
    return { status: 'disponible', label: 'Disponible', canStart: true }
  }

  const STATUS_STYLES = {
    disponible: 'badge-success',
    en_curso: 'badge-warning',
    completado: 'badge-accent',
    programado: 'badge-muted',
  }

  if (loading) return <div className="page" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}><div className="spinner" style={{ width: 36, height: 36 }} /></div>

  return (
    <div className="page">
      <div className="page-header">
        <div className="page-header-left">
          <h1 className="page-title">Mis Exámenes</h1>
          <p className="page-subtitle">{exams.length} exámenes disponibles</p>
        </div>
      </div>

      {exams.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <BookOpen size={48} />
            <h3>Sin exámenes</h3>
            <p>No hay exámenes asignados por el momento.</p>
          </div>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: 14 }}>
          {exams.map(exam => {
            const { status, label, canStart, attempt } = getExamStatus(exam)
            return (
              <div key={exam.id} className="card" style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                <div style={{
                  width: 48, height: 48, borderRadius: 12,
                  background: status === 'completado' ? 'var(--success-dim)' : status === 'en_curso' ? 'var(--warning-dim)' : 'var(--accent-dim)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0
                }}>
                  {status === 'completado' ? <CheckCircle size={20} style={{ color: 'var(--success)' }} />
                    : status === 'programado' ? <Lock size={20} style={{ color: 'var(--text-muted)' }} />
                      : <BookOpen size={20} style={{ color: 'var(--accent-light)' }} />}
                </div>

                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4, flexWrap: 'wrap' }}>
                    <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '0.95rem' }}>{exam.titulo}</h3>
                    <span className={`badge ${STATUS_STYLES[status]}`}>{label}</span>
                  </div>
                  {exam.descripcion && (
                    <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: 6 }}>{exam.descripcion}</p>
                  )}
                  <div style={{ display: 'flex', gap: 12, fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><Clock size={12} />{exam.tiempo_limite} min</span>
                    <span>{exam.preguntas?.length || 0} preguntas</span>
                  </div>
                </div>

                <div style={{ flexShrink: 0 }}>
                  {canStart ? (
                    <button className="btn btn-primary" onClick={() => navigate(`/examen/${exam.id}`)}>
                      {status === 'en_curso' ? <><Play size={14} />Continuar</> : status === 'completado' ? <><Play size={14} />Reintentar</> : <><Play size={14} />Iniciar</>}
                    </button>
                  ) : status === 'completado' ? (
                    <button className="btn btn-secondary" onClick={() => navigate(`/examen/${exam.id}/resultado`)}>
                      <BarChart3 size={14} />Ver resultado
                    </button>
                  ) : (
                    <button className="btn btn-secondary" disabled>
                      <Lock size={14} />No disponible
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
