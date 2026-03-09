import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { supabase } from '../../lib/supabase'
import { Plus, Edit, Trash2, Clock, FileText, Eye } from 'lucide-react'

export default function ProfessorExams() {
  const { profile } = useAuth()
  const navigate = useNavigate()
  const [exams, setExams] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (profile?.id) loadExams()
  }, [profile])

  async function loadExams() {
    setLoading(true)
    const { data } = await supabase
      .from('examenes')
      .select('*, preguntas(id), intentos_examen(id)')
      .eq('profesor_id', profile.id)
      .order('created_at', { ascending: false })
    setExams(data || [])
    setLoading(false)
  }

  async function deleteExam(id) {
    if (!confirm('¿Eliminar este examen? Se eliminarán también todas las preguntas e intentos asociados.')) return
    await supabase.from('examenes').delete().eq('id', id)
    loadExams()
  }

  return (
    <div className="page">
      <div className="page-header">
        <div className="page-header-left">
          <h1 className="page-title">Mis Exámenes</h1>
          <p className="page-subtitle">{exams.length} exámenes creados</p>
        </div>
        <button className="btn btn-primary" onClick={() => navigate('/profesor/examenes/nuevo')}>
          <Plus size={16} /> Nuevo Examen
        </button>
      </div>

      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}><div className="spinner" style={{ width: 36, height: 36 }} /></div>
      ) : exams.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <FileText size={48} />
            <h3>Sin exámenes</h3>
            <p>Crea tu primer examen para que tus alumnos puedan presentarlo.</p>
            <button className="btn btn-primary" onClick={() => navigate('/profesor/examenes/nuevo')}>
              <Plus size={16} /> Crear Examen
            </button>
          </div>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: 16 }}>
          {exams.map(exam => {
            const available = exam.fecha_disponibilidad ? new Date(exam.fecha_disponibilidad) <= new Date() : true
            return (
              <div key={exam.id} className="card" style={{ display: 'flex', alignItems: 'flex-start', gap: 16 }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6, flexWrap: 'wrap' }}>
                    <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1rem' }}>{exam.titulo}</h3>
                    <span className={`badge ${available ? 'badge-success' : 'badge-warning'}`}>
                      {available ? 'Disponible' : 'Programado'}
                    </span>
                  </div>
                  {exam.descripcion && (
                    <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)', marginBottom: 12, maxWidth: 600 }}>
                      {exam.descripcion}
                    </p>
                  )}
                  <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      <Clock size={13} />
                      {exam.tiempo_limite} min
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      <FileText size={13} />
                      {exam.preguntas?.length || 0} preguntas
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      <Eye size={13} />
                      {exam.intentos_examen?.length || 0} intentos
                    </div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      {exam.intentos_permitidos || 1} intento(s) permitido(s)
                    </div>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
                  <button className="btn btn-secondary btn-sm" onClick={() => navigate(`/profesor/examenes/${exam.id}/editar`)}>
                    <Edit size={14} /> Editar
                  </button>
                  <button className="btn btn-danger btn-sm btn-icon" onClick={() => deleteExam(exam.id)}>
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
