import { useState, useEffect } from 'react'
import { useAuth } from '../../context/AuthContext'
import { supabase } from '../../lib/supabase'
import { Download, AlertTriangle, BarChart3, ChevronDown, ChevronUp, Eye } from 'lucide-react'

function InfractionBadge({ count }) {
  if (!count) return <span className="badge badge-muted">Sin infracciones</span>
  if (count >= 3) return <span className="badge badge-danger">⚠ {count} (Cancelado)</span>
  if (count === 2) return <span className="badge badge-warning">⚠ {count}</span>
  return <span className="badge badge-warning">{count}</span>
}

function ScoreBadge({ score, total }) {
  if (total === 0) return <span className="badge badge-muted">—</span>
  const pct = Math.round((score / total) * 100)
  const cls = pct >= 70 ? 'badge-success' : pct >= 50 ? 'badge-warning' : 'badge-danger'
  return <span className={`badge ${cls}`}>{pct}% ({score}/{total})</span>
}

export default function ProfessorResults() {
  const { profile } = useAuth()
  const [exams, setExams] = useState([])
  const [selected, setSelected] = useState(null)
  const [attempts, setAttempts] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadingAttempts, setLoadingAttempts] = useState(false)
  const [expandedRow, setExpandedRow] = useState(null)

  useEffect(() => {
    if (profile?.id) loadExams()
  }, [profile])

  async function loadExams() {
    const { data } = await supabase
      .from('examenes')
      .select('*, preguntas(id, puntos), intentos_examen(id)')
      .eq('profesor_id', profile.id)
      .order('created_at', { ascending: false })
    setExams(data || [])
    setLoading(false)
  }

  async function loadAttempts(examId) {
    setLoadingAttempts(true)
    const { data } = await supabase
      .from('intentos_examen')
      .select('*, usuarios(nombre_completo, correo, alumnos(matricula)), respuestas(*, preguntas(tipo, respuesta_correcta, puntos))')
      .eq('examen_id', examId)
      .order('created_at', { ascending: false })
    setAttempts(data || [])
    setLoadingAttempts(false)
  }

  function selectExam(exam) {
    setSelected(exam)
    setExpandedRow(null)
    loadAttempts(exam.id)
  }

  function calcScore(attempt, exam) {
    const preguntas = exam?.preguntas || []
    const totalPuntos = preguntas.reduce((s, p) => s + (p.puntos || 1), 0)
    let correctas = 0
    for (const resp of attempt.respuestas || []) {
      const pregunta = resp.preguntas
      if (!pregunta) continue
      if (pregunta.tipo === 'abierta') continue // manual grading
      if (resp.respuesta === pregunta.respuesta_correcta) correctas += pregunta.puntos || 1
    }
    return { score: correctas, total: totalPuntos }
  }

  function exportCSV() {
    if (!attempts.length || !selected) return
    const rows = [['Alumno', 'Matrícula', 'Correo', 'Inicio', 'Fin', 'Puntaje', 'Total', 'Porcentaje', 'Infracciones']]
    attempts.forEach(a => {
      const { score, total } = calcScore(a, selected)
      rows.push([
        a.usuarios?.nombre_completo,
        a.usuarios?.alumnos?.matricula || '',
        a.usuarios?.correo,
        a.fecha_inicio ? new Date(a.fecha_inicio).toLocaleString('es-MX') : '',
        a.fecha_fin ? new Date(a.fecha_fin).toLocaleString('es-MX') : 'En curso',
        score,
        total,
        total > 0 ? `${Math.round((score / total) * 100)}%` : '—',
        a.infracciones || 0,
      ])
    })
    const csv = rows.map(r => r.join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = `resultados_${selected.titulo.replace(/\s+/g, '_')}.csv`
    link.click()
  }

  if (loading) return <div className="page" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}><div className="spinner" style={{ width: 36, height: 36 }} /></div>

  return (
    <div className="page">
      <div className="page-header">
        <div className="page-header-left">
          <h1 className="page-title">Resultados</h1>
          <p className="page-subtitle">Selecciona un examen para ver los resultados</p>
        </div>
        {selected && attempts.length > 0 && (
          <button className="btn btn-secondary" onClick={exportCSV}>
            <Download size={16} /> Exportar CSV
          </button>
        )}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '280px 1fr', gap: 20, minHeight: 400 }}>
        {/* Exam selector */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {exams.map(exam => (
            <button
              key={exam.id}
              onClick={() => selectExam(exam)}
              style={{
                background: selected?.id === exam.id ? 'var(--accent-dim)' : 'var(--bg-card)',
                border: `1px solid ${selected?.id === exam.id ? 'var(--accent)' : 'var(--border-light)'}`,
                borderRadius: 'var(--radius-sm)',
                padding: '12px 14px',
                textAlign: 'left',
                cursor: 'pointer',
                transition: 'var(--transition)',
              }}
            >
              <div style={{ fontWeight: 600, fontSize: '0.875rem', color: selected?.id === exam.id ? 'var(--accent-light)' : 'var(--text-primary)', marginBottom: 4 }}>
                {exam.titulo}
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                {exam.intentos_examen?.length || 0} intentos · {exam.preguntas?.length || 0} preguntas
              </div>
            </button>
          ))}
        </div>

        {/* Results table */}
        <div className="card" style={{ padding: 0 }}>
          {!selected ? (
            <div className="empty-state">
              <BarChart3 size={40} />
              <h3>Selecciona un examen</h3>
              <p>Elige un examen de la lista para ver sus resultados.</p>
            </div>
          ) : loadingAttempts ? (
            <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}><div className="spinner" /></div>
          ) : attempts.length === 0 ? (
            <div className="empty-state">
              <BarChart3 size={40} />
              <h3>Sin intentos</h3>
              <p>Ningún alumno ha presentado este examen aún.</p>
            </div>
          ) : (
            <div>
              <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-light)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '0.95rem' }}>{selected.titulo}</h3>
                <span className="badge badge-muted">{attempts.length} resultado(s)</span>
              </div>
              <div className="table-wrapper" style={{ borderRadius: 0, border: 'none' }}>
                <table>
                  <thead>
                    <tr>
                      <th>Alumno</th>
                      <th>Matrícula</th>
                      <th>Calificación</th>
                      <th>Infracciones</th>
                      <th>Fecha fin</th>
                      <th>Detalle</th>
                    </tr>
                  </thead>
                  <tbody>
                    {attempts.map(attempt => {
                      const { score, total } = calcScore(attempt, selected)
                      const isExpanded = expandedRow === attempt.id
                      return (
                        <>
                          <tr key={attempt.id}>
                            <td><span className="text-primary-val">{attempt.usuarios?.nombre_completo}</span></td>
                            <td style={{ fontFamily: 'monospace', fontSize: '0.8rem' }}>{attempt.usuarios?.alumnos?.matricula || '—'}</td>
                            <td><ScoreBadge score={score} total={total} /></td>
                            <td><InfractionBadge count={attempt.infracciones} /></td>
                            <td style={{ fontSize: '0.8rem' }}>
                              {attempt.fecha_fin ? new Date(attempt.fecha_fin).toLocaleString('es-MX', { dateStyle: 'short', timeStyle: 'short' }) : <span className="badge badge-warning">En curso</span>}
                            </td>
                            <td>
                              <button
                                className="btn btn-secondary btn-sm btn-icon"
                                onClick={() => setExpandedRow(isExpanded ? null : attempt.id)}
                              >
                                {isExpanded ? <ChevronUp size={13} /> : <Eye size={13} />}
                              </button>
                            </td>
                          </tr>
                          {isExpanded && (
                            <tr key={`${attempt.id}-detail`}>
                              <td colSpan={6} style={{ background: 'var(--bg-secondary)', padding: 0 }}>
                                <div style={{ padding: '16px 20px' }}>
                                  <h4 style={{ fontFamily: 'var(--font-display)', fontSize: '0.85rem', marginBottom: 12, color: 'var(--text-secondary)' }}>
                                    Respuestas de {attempt.usuarios?.nombre_completo}
                                  </h4>
                                  {(attempt.respuestas || []).length === 0 ? (
                                    <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Sin respuestas registradas.</p>
                                  ) : (
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                                      {attempt.respuestas.map((r, i) => {
                                        const isCorrect = r.preguntas?.tipo !== 'abierta' && r.respuesta === r.preguntas?.respuesta_correcta
                                        return (
                                          <div key={r.id} style={{ fontSize: '0.8rem', display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                                            <span style={{ color: r.preguntas?.tipo === 'abierta' ? 'var(--info)' : isCorrect ? 'var(--success)' : 'var(--danger)', flexShrink: 0, fontWeight: 700 }}>
                                              {r.preguntas?.tipo === 'abierta' ? '~' : isCorrect ? '✓' : '✗'}
                                            </span>
                                            <span style={{ color: 'var(--text-secondary)' }}>
                                              P{i + 1}: <span style={{ color: 'var(--text-primary)' }}>{r.respuesta || <em>Sin respuesta</em>}</span>
                                              {r.preguntas?.tipo !== 'abierta' && !isCorrect && (
                                                <span style={{ color: 'var(--success)', marginLeft: 6 }}>→ {r.preguntas?.respuesta_correcta}</span>
                                              )}
                                            </span>
                                          </div>
                                        )
                                      })}
                                    </div>
                                  )}
                                </div>
                              </td>
                            </tr>
                          )}
                        </>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
