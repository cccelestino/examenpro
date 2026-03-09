import { useState, useEffect, useCallback, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { supabase } from '../../lib/supabase'
import { useAntiCheat } from '../../hooks/useAntiCheat'
import { useExamTimer } from '../../hooks/useExamTimer'
import { Clock, AlertTriangle, X, Send, ShieldAlert, CheckCircle } from 'lucide-react'

// ─── Violation Warning Overlay ───────────────────────────────────────────────
function ViolationWarning({ warning, onDismiss, violations }) {
  if (!warning) return null

  const config = {
    warning: {
      title: '⚠ Advertencia',
      color: 'var(--warning)',
      border: 'rgba(245,158,11,0.5)',
      action: 'Entendido',
      sub: 'Primera advertencia — evita estas acciones para no perder el examen.',
    },
    infraction: {
      title: '🚨 Infracción Registrada',
      color: 'var(--danger)',
      border: 'rgba(244,63,94,0.6)',
      action: 'Continuar examen',
      sub: '2da advertencia — la próxima acción terminará el examen automáticamente.',
    },
    terminate: {
      title: '⛔ Examen Terminado',
      color: 'var(--danger)',
      border: 'rgba(244,63,94,0.8)',
      action: null,
      sub: 'El examen fue terminado automáticamente por múltiples infracciones.',
    },
  }

  const cfg = config[warning.level] || config.warning

  return (
    <div className="violation-overlay">
      <div className="violation-modal" style={{ borderColor: cfg.border }}>
        <ShieldAlert size={44} style={{ color: cfg.color, margin: '0 auto 16px', display: 'block' }} />
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.2rem', marginBottom: 10, color: cfg.color }}>{cfg.title}</h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', marginBottom: 8 }}>{warning.message}</p>
        <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: 20 }}>{cfg.sub}</p>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, marginBottom: 16 }}>
          {[1, 2, 3].map(i => (
            <div key={i} style={{
              width: 10, height: 10, borderRadius: '50%',
              background: violations >= i ? cfg.color : 'var(--border)',
            }} />
          ))}
        </div>
        {cfg.action && (
          <button className="btn btn-secondary w-full" onClick={onDismiss}>{cfg.action}</button>
        )}
      </div>
    </div>
  )
}

// ─── Question Component ───────────────────────────────────────────────────────
function QuestionDisplay({ question, index, answer, onAnswer }) {
  const letters = ['A', 'B', 'C', 'D', 'E', 'F']
  const isAnswered = answer !== undefined && answer !== ''

  return (
    <div className={`question-card ${isAnswered ? 'answered' : ''}`}>
      <div className="question-number">Pregunta {index + 1}</div>
      <div className="question-text">{question.pregunta}</div>

      {question.tipo === 'multiple' && (
        <div className="options-list">
          {(question.opciones || []).map((opt, i) => (
            <button
              key={i}
              className={`option-btn ${answer === opt ? 'selected' : ''}`}
              onClick={() => onAnswer(opt)}
            >
              <span className="option-letter">{letters[i] || i}</span>
              {opt}
            </button>
          ))}
        </div>
      )}

      {question.tipo === 'verdadero_falso' && (
        <div className="options-list">
          {['Verdadero', 'Falso'].map(opt => (
            <button key={opt} className={`option-btn ${answer === opt ? 'selected' : ''}`} onClick={() => onAnswer(opt)}>
              <span className="option-letter">{opt[0]}</span>
              {opt}
            </button>
          ))}
        </div>
      )}

      {question.tipo === 'abierta' && (
        <textarea
          className="open-textarea"
          value={answer || ''}
          onChange={e => onAnswer(e.target.value)}
          placeholder="Escribe tu respuesta aquí..."
          rows={5}
        />
      )}
    </div>
  )
}

// ─── Main TakeExam Component ─────────────────────────────────────────────────
export default function TakeExam() {
  const { id } = useParams()
  const { profile } = useAuth()
  const navigate = useNavigate()

  const [exam, setExam] = useState(null)
  const [questions, setQuestions] = useState([])
  const [answers, setAnswers] = useState({})
  const [attemptId, setAttemptId] = useState(null)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState('')
  const violationCountRef = useRef(0)

  useEffect(() => {
    if (profile?.id) loadExam()
  }, [profile, id])

  async function loadExam() {
    try {
      const { data: examData } = await supabase.from('examenes').select('*').eq('id', id).single()
      const { data: questionsData } = await supabase.from('preguntas').select('*').eq('examen_id', id).order('orden')

      if (!examData) { setError('Examen no encontrado'); return }

      setExam(examData)
      setQuestions(questionsData || [])

      // Create or resume attempt
      const { data: existing } = await supabase
        .from('intentos_examen')
        .select('*')
        .eq('alumno_id', profile.id)
        .eq('examen_id', id)
        .is('fecha_fin', null)
        .single()

      if (existing) {
        setAttemptId(existing.id)
        // Load saved answers
        const { data: savedAnswers } = await supabase
          .from('respuestas')
          .select('*')
          .eq('intento_id', existing.id)

        if (savedAnswers) {
          const answerMap = {}
          savedAnswers.forEach(a => { answerMap[a.pregunta_id] = a.respuesta })
          setAnswers(answerMap)
        }
      } else {
        const { data: newAttempt } = await supabase
          .from('intentos_examen')
          .insert({ alumno_id: profile.id, examen_id: id, fecha_inicio: new Date().toISOString(), infracciones: 0 })
          .select()
          .single()
        if (newAttempt) setAttemptId(newAttempt.id)
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  async function saveAnswer(questionId, response) {
    setAnswers(prev => ({ ...prev, [questionId]: response }))
    if (!attemptId) return

    // Upsert answer
    await supabase.from('respuestas').upsert({
      intento_id: attemptId,
      alumno_id: profile.id,
      examen_id: id,
      pregunta_id: questionId,
      respuesta: response,
    }, { onConflict: 'intento_id,pregunta_id' })
  }

  const submitExam = useCallback(async (reason = 'manual') => {
    if (submitting || submitted) return
    setSubmitting(true)

    try {
      await supabase.from('intentos_examen').update({
        fecha_fin: new Date().toISOString(),
        infracciones: violationCountRef.current,
        razon_finalizacion: reason,
      }).eq('id', attemptId)

      setSubmitted(true)
      setTimeout(() => navigate(`/examen/${id}/resultado`), 1500)
    } catch (err) {
      console.error(err)
    } finally {
      setSubmitting(false)
    }
  }, [attemptId, submitting, submitted, id, navigate])

  async function handleInfraction(count, type) {
    violationCountRef.current = count
    if (attemptId) {
      await supabase.from('intentos_examen').update({ infracciones: count }).eq('id', attemptId)
    }
  }

  const { violations, warning, dismissWarning } = useAntiCheat({
    onInfraction: handleInfraction,
    onTerminate: () => submitExam('max_violations'),
    enabled: !submitted && !loading,
  })

  const { formatted, urgency, stop } = useExamTimer({
    totalMinutes: exam?.tiempo_limite || 60,
    onTimeUp: () => submitExam('time_up'),
  })

  const answeredCount = Object.keys(answers).filter(k => answers[k] !== '').length

  if (loading) return (
    <div className="exam-shell" style={{ alignItems: 'center', justifyContent: 'center' }}>
      <div className="spinner" style={{ width: 40, height: 40 }} />
      <p style={{ color: 'var(--text-muted)', marginTop: 12 }}>Cargando examen...</p>
    </div>
  )

  if (error) return (
    <div className="exam-shell" style={{ alignItems: 'center', justifyContent: 'center' }}>
      <div className="alert alert-danger" style={{ maxWidth: 400 }}>
        <AlertTriangle size={16} />{error}
      </div>
    </div>
  )

  if (submitted) return (
    <div className="exam-shell" style={{ alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ textAlign: 'center' }}>
        <CheckCircle size={60} style={{ color: 'var(--success)', marginBottom: 16 }} />
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.4rem', marginBottom: 8 }}>¡Examen enviado!</h2>
        <p style={{ color: 'var(--text-muted)' }}>Redirigiendo a resultados...</p>
      </div>
    </div>
  )

  return (
    <div className="exam-shell">
      {/* Anti-cheat warning */}
      <ViolationWarning warning={warning} onDismiss={dismissWarning} violations={violations} />

      {/* Header */}
      <header className="exam-header">
        <div>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '1rem', marginBottom: 2 }}>{exam?.titulo}</h1>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
            {answeredCount} / {questions.length} respondidas
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          {violations > 0 && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.8rem', color: 'var(--danger)' }}>
              <AlertTriangle size={14} />
              {violations} infracción(es)
            </div>
          )}

          <div className={`exam-timer ${urgency}`}>
            <Clock size={16} />
            {formatted}
          </div>

          <button
            className="btn btn-primary"
            onClick={() => {
              if (confirm(`¿Enviar el examen ahora? Has respondido ${answeredCount} de ${questions.length} preguntas.`)) {
                stop()
                submitExam('manual')
              }
            }}
            disabled={submitting}
          >
            {submitting ? <div className="spinner" /> : <Send size={15} />}
            Enviar
          </button>
        </div>
      </header>

      {/* Progress bar */}
      <div className="progress-bar" style={{ borderRadius: 0, height: 3 }}>
        <div className="progress-fill" style={{ width: `${(answeredCount / Math.max(questions.length, 1)) * 100}%` }} />
      </div>

      {/* Questions */}
      <main className="exam-body">
        {exam?.descripcion && (
          <div className="alert alert-info mb-4">
            <span>{exam.descripcion}</span>
          </div>
        )}

        {questions.map((q, i) => (
          <QuestionDisplay
            key={q.id}
            question={q}
            index={i}
            answer={answers[q.id]}
            onAnswer={v => saveAnswer(q.id, v)}
          />
        ))}

        <div style={{ textAlign: 'center', marginTop: 32 }}>
          <button
            className="btn btn-primary btn-lg"
            onClick={() => {
              if (confirm(`¿Enviar el examen? Has respondido ${answeredCount} de ${questions.length} preguntas.`)) {
                stop()
                submitExam('manual')
              }
            }}
            disabled={submitting}
          >
            {submitting ? <><div className="spinner" />Enviando...</> : <><Send size={16} />Enviar Examen</>}
          </button>
        </div>
      </main>
    </div>
  )
}
