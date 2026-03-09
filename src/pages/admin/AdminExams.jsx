import { useState, useEffect } from 'react'
import { supabase } from '../../lib/supabase'
import { FileText, Clock, Users } from 'lucide-react'

export default function AdminExams() {
  const [exams, setExams] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase
      .from('examenes')
      .select('*, usuarios(nombre_completo), preguntas(id)')
      .order('created_at', { ascending: false })
      .then(({ data }) => { setExams(data || []); setLoading(false) })
  }, [])

  return (
    <div className="page">
      <div className="page-header">
        <div className="page-header-left">
          <h1 className="page-title">Todos los Exámenes</h1>
          <p className="page-subtitle">Vista de administrador — {exams.length} exámenes</p>
        </div>
      </div>

      <div className="card" style={{ padding: 0 }}>
        {loading ? (
          <div style={{ padding: 40, textAlign: 'center' }}><div className="spinner" /></div>
        ) : exams.length === 0 ? (
          <div className="empty-state">
            <FileText size={40} />
            <h3>Sin exámenes</h3>
            <p>Aún no hay exámenes creados en el sistema.</p>
          </div>
        ) : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Título</th>
                  <th>Profesor</th>
                  <th>Preguntas</th>
                  <th>Tiempo</th>
                  <th>Disponible desde</th>
                  <th>Intentos</th>
                  <th>Estado</th>
                </tr>
              </thead>
              <tbody>
                {exams.map(exam => {
                  const available = exam.fecha_disponibilidad ? new Date(exam.fecha_disponibilidad) <= new Date() : true
                  return (
                    <tr key={exam.id}>
                      <td><span className="text-primary-val">{exam.titulo}</span></td>
                      <td>{exam.usuarios?.nombre_completo || '—'}</td>
                      <td><span className="badge badge-muted">{exam.preguntas?.length || 0}</span></td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                          <Clock size={13} style={{ color: 'var(--text-muted)' }} />
                          {exam.tiempo_limite} min
                        </div>
                      </td>
                      <td style={{ fontSize: '0.82rem' }}>
                        {exam.fecha_disponibilidad ? new Date(exam.fecha_disponibilidad).toLocaleDateString('es-MX') : 'Inmediato'}
                      </td>
                      <td>{exam.intentos_permitidos || 1}</td>
                      <td>
                        <span className={`badge ${available ? 'badge-success' : 'badge-warning'}`}>
                          {available ? 'Disponible' : 'Programado'}
                        </span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
