import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { supabase } from '../../lib/supabase'
import { CheckCircle, XCircle, AlertTriangle, ArrowLeft, Home, BarChart3 } from 'lucide-react'

export default function ExamResult() {
  const { id } = useParams()
  const { profile } = useAuth()
  const navigate = useNavigate()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (profile?.id) loadResult()
  }, [profile, id])

  async function loadResult() {
    try {
      const { data: attempt } = await supabase
        .from('intentos_examen')
        .select('*')
        .eq('alumno_id', profile.id)
        .eq('examen_id', id)
        .order('created_at', { ascending: false })
        .limit(1)
        .single()

      const { data: exam } = await supabase.from('examenes').select('*').eq('id', id).single()
      const { data: questions } = await supabase.from('preguntas').select('*').eq('examen_id', id).order('orden')
      const { data: answers } = attempt
        ? await supabase.from('respuestas').select('*').eq('intento_id', attempt.id)
        : { data: [] }

      setData({ attempt, exam, questions: questions || [], answers: answers || [] })
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  if (loading) return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh' }}><div className="spinner" style={{ width: 36, height: 36 }} /></div>

  if (!data) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh' }}>
      <div className="alert alert-danger">No se encontraron resultados.</div>
    </div>
  )

  const { attempt, exam, questions, answers } = data
  const answerMap = {}
  answers.forEach(a => { answerMap[a.pregunta_id] = a.respuesta })

  const totalPuntos = questions.reduce((s, q) => s + (q.puntos || 1), 0)
  let correctas = 0
  let openCount = 0

  questions.forEach(q => {
    if (q.tipo === 'abierta') { openCount++; return }
    if (answerMap[q.id] === q.respuesta_correcta) correctas += q.puntos || 1
  })

  const porcentaje = totalPuntos > 0 ? Math.round((correctas / totalPuntos) * 100) : 0
  const aprobado = porcentaje >= 60
  const scoreColor = porcentaje >= 70 ? 'var(--success)' : porcentaje >= 50 ? 'var(--warning)' : 'var(--danger)'

  return (
    <div style={{ maxWidth: 720, margin: '0 auto', padding: '32px 16px' }}>
      <button className="btn btn-secondary btn-sm" onClick={() => navigate('/alumno/examenes')} style={{ marginBottom: 24 }}>
        <ArrowLeft size={14} /> Mis Exámenes
      </button>

      {/* Score card */}
      <div className="card mb-4" style={{ textAlign: 'center', padding: 40 }}>
        <div className="score-circle" style={{ borderColor: scoreColor, color: scoreColor, marginBottom: 20 }}>
          <span style={{ fontFamily: 'var(--font-display)', fontSize: '2rem', fontWeight: 800, lineHeight: 1 }}>{porcentaje}%</span>
          <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Calificación</span>
        </div>

        <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '1.4rem', marginBottom: 6 }}>{exam?.titulo}</h1>
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 16 }}>
          <span className={`badge ${aprobado ? 'badge-success' : 'badge-danger'}`} style={{ fontSize: '0.85rem', padding: '5px 14px' }}>
            {aprobado ? '✓ Aprobado' : '✗ No aprobado'}
          </span>
        </div>

        <div style={{ display: 'flex', justifyContent: 'center', gap: 24, fontSize: '0.875rem', color: 'var(--text-muted)', flexWrap: 'wrap' }}>
          <span><strong style={{ color: 'var(--success)' }}>{correctas}</strong> / {totalPuntos} puntos</span>
          {openCount > 0 && <span style={{ color: 'var(--info)' }}>+ {openCount} pregunta(s) abiertas (revisión manual)</span>}
          {(attempt?.infracciones || 0) > 0 && (
            <span style={{ color: 'var(--danger)' }}>
              <AlertTriangle size={14} style={{ verticalAlign: 'middle' }} /> {attempt.infracciones} infracción(es)
            </span>
          )}
        </div>
      </div>

      {/* Review */}
      <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1rem', marginBottom: 12 }}>Revisión de respuestas</h3>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {questions.map((q, i) => {
          const myAnswer = answerMap[q.id]
          const isOpen = q.tipo === 'abierta'
          const isCorrect = !isOpen && myAnswer === q.respuesta_correcta
          const isWrong = !isOpen && myAnswer && myAnswer !== q.respuesta_correcta
          const noAnswer = !myAnswer

          return (
            <div key={q.id} className="card" style={{
              borderColor: isOpen ? 'var(--info-dim)' : isCorrect ? 'rgba(34,211,160,0.3)' : isWrong ? 'rgba(244,63,94,0.3)' : 'var(--border-light)',
              padding: 20,
            }}>
              <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                <div style={{ flexShrink: 0, marginTop: 2 }}>
                  {isOpen ? <BarChart3 size={18} style={{ color: 'var(--info)' }} />
                    : isCorrect ? <CheckCircle size={18} style={{ color: 'var(--success)' }} />
                      : <XCircle size={18} style={{ color: noAnswer ? 'var(--text-muted)' : 'var(--danger)' }} />}
                </div>
                <div style={{ flex: 1 }}>
                  <p style={{ fontWeight: 500, marginBottom: 8, color: 'var(--text-primary)', fontSize: '0.9rem' }}>
                    {i + 1}. {q.pregunta}
                  </p>
                  <div style={{ fontSize: '0.82rem', display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <span style={{ color: 'var(--text-muted)' }}>
                      Tu respuesta: <span style={{ color: noAnswer ? 'var(--text-muted)' : isCorrect ? 'var(--success)' : 'var(--danger)', fontStyle: noAnswer ? 'italic' : 'normal' }}>
                        {myAnswer || 'Sin respuesta'}
                      </span>
                    </span>
                    {!isOpen && !isCorrect && q.respuesta_correcta && (
                      <span style={{ color: 'var(--success)' }}>
                        Respuesta correcta: <strong>{q.respuesta_correcta}</strong>
                      </span>
                    )}
                    {isOpen && (
                      <span style={{ color: 'var(--info)', fontSize: '0.78rem' }}>
                        Esta pregunta será revisada manualmente por el profesor.
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )
        })}
      </div>

      <div style={{ textAlign: 'center', marginTop: 32 }}>
        <button className="btn btn-primary" onClick={() => navigate('/alumno')}>
          <Home size={16} /> Volver al inicio
        </button>
      </div>
    </div>
  )
}
