import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { supabase } from '../../lib/supabase'
import {
  ArrowLeft, Plus, Trash2, Save, GripVertical, ChevronDown, ChevronUp,
  ToggleLeft, List, AlignLeft, AlertCircle, Check
} from 'lucide-react'

const QUESTION_TYPES = [
  { value: 'multiple', label: 'Opción múltiple', icon: List },
  { value: 'verdadero_falso', label: 'Verdadero / Falso', icon: ToggleLeft },
  { value: 'abierta', label: 'Pregunta abierta', icon: AlignLeft },
]

function QuestionEditor({ question, index, onChange, onDelete }) {
  const [expanded, setExpanded] = useState(true)
  const TypeIcon = QUESTION_TYPES.find(t => t.value === question.tipo)?.icon || List

  function setField(k, v) { onChange({ ...question, [k]: v }) }

  function addOption() {
    const opts = [...(question.opciones || []), '']
    onChange({ ...question, opciones: opts })
  }

  function setOption(i, v) {
    const opts = [...(question.opciones || [])]
    opts[i] = v
    onChange({ ...question, opciones: opts })
  }

  function removeOption(i) {
    const opts = (question.opciones || []).filter((_, idx) => idx !== i)
    onChange({ ...question, opciones: opts })
  }

  return (
    <div className="card" style={{ border: '1px solid var(--border-light)' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }} onClick={() => setExpanded(!expanded)}>
        <GripVertical size={16} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
        <div style={{ width: 28, height: 28, borderRadius: 6, background: 'var(--accent-dim)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          <TypeIcon size={14} style={{ color: 'var(--accent-light)' }} />
        </div>
        <span style={{ flex: 1, fontSize: '0.875rem', fontWeight: 500, color: question.pregunta ? 'var(--text-primary)' : 'var(--text-muted)' }}>
          {index + 1}. {question.pregunta || 'Nueva pregunta'}
        </span>
        <div style={{ display: 'flex', gap: 6 }} onClick={e => e.stopPropagation()}>
          <button className="btn btn-danger btn-sm btn-icon" onClick={onDelete}><Trash2 size={13} /></button>
          {expanded ? <ChevronUp size={16} style={{ color: 'var(--text-muted)' }} /> : <ChevronDown size={16} style={{ color: 'var(--text-muted)' }} />}
        </div>
      </div>

      {expanded && (
        <div style={{ marginTop: 16, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label">Tipo de pregunta</label>
              <select value={question.tipo} onChange={e => setField('tipo', e.target.value)}>
                {QUESTION_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Puntos</label>
              <input type="number" min={1} value={question.puntos || 1} onChange={e => setField('puntos', parseInt(e.target.value))} />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Enunciado de la pregunta</label>
            <textarea
              rows={2}
              value={question.pregunta}
              onChange={e => setField('pregunta', e.target.value)}
              placeholder="Escribe la pregunta aquí..."
            />
          </div>

          {question.tipo === 'multiple' && (
            <div>
              <label className="form-label" style={{ marginBottom: 8 }}>Opciones de respuesta</label>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {(question.opciones || []).map((opt, i) => (
                  <div key={i} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <button
                      className={`btn btn-sm ${question.respuesta_correcta === opt ? 'btn-success' : 'btn-secondary'}`}
                      style={{ flexShrink: 0, width: 32, height: 32, padding: 0, justifyContent: 'center' }}
                      onClick={() => setField('respuesta_correcta', opt)}
                      title="Marcar como correcta"
                    >
                      <Check size={13} />
                    </button>
                    <input value={opt} onChange={e => setOption(i, e.target.value)} placeholder={`Opción ${i + 1}`} />
                    <button className="btn btn-secondary btn-sm btn-icon" onClick={() => removeOption(i)}><Trash2 size={13} /></button>
                  </div>
                ))}
                <button className="btn btn-secondary btn-sm" style={{ alignSelf: 'flex-start' }} onClick={addOption}>
                  <Plus size={13} /> Agregar opción
                </button>
              </div>
              {question.respuesta_correcta && (
                <p style={{ fontSize: '0.75rem', color: 'var(--success)', marginTop: 6 }}>
                  ✓ Respuesta correcta: "{question.respuesta_correcta}"
                </p>
              )}
            </div>
          )}

          {question.tipo === 'verdadero_falso' && (
            <div className="form-group">
              <label className="form-label">Respuesta correcta</label>
              <select value={question.respuesta_correcta || ''} onChange={e => setField('respuesta_correcta', e.target.value)}>
                <option value="">Seleccionar...</option>
                <option value="Verdadero">Verdadero</option>
                <option value="Falso">Falso</option>
              </select>
            </div>
          )}

          {question.tipo === 'abierta' && (
            <div className="form-group">
              <label className="form-label">Respuesta esperada (referencia para calificación)</label>
              <textarea
                rows={2}
                value={question.respuesta_correcta || ''}
                onChange={e => setField('respuesta_correcta', e.target.value)}
                placeholder="Escribe la respuesta modelo..."
              />
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default function ExamEditor() {
  const { profile } = useAuth()
  const navigate = useNavigate()
  const { id } = useParams()
  const isEdit = !!id

  const [form, setForm] = useState({
    titulo: '',
    descripcion: '',
    tiempo_limite: 60,
    intentos_permitidos: 1,
    fecha_disponibilidad: '',
  })
  const [questions, setQuestions] = useState([])
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    if (isEdit) loadExam()
  }, [id])

  async function loadExam() {
    setLoading(true)
    const { data: exam } = await supabase.from('examenes').select('*').eq('id', id).single()
    const { data: preguntas } = await supabase.from('preguntas').select('*').eq('examen_id', id).order('orden')

    if (exam) {
      setForm({
        titulo: exam.titulo,
        descripcion: exam.descripcion || '',
        tiempo_limite: exam.tiempo_limite,
        intentos_permitidos: exam.intentos_permitidos || 1,
        fecha_disponibilidad: exam.fecha_disponibilidad ? exam.fecha_disponibilidad.slice(0, 16) : '',
      })
    }
    if (preguntas) setQuestions(preguntas)
    setLoading(false)
  }

  function addQuestion(tipo = 'multiple') {
    setQuestions(prev => [...prev, {
      _temp_id: Date.now(),
      tipo,
      pregunta: '',
      opciones: tipo === 'multiple' ? ['', '', '', ''] : tipo === 'verdadero_falso' ? ['Verdadero', 'Falso'] : [],
      respuesta_correcta: '',
      puntos: 1,
      orden: prev.length,
    }])
  }

  function updateQuestion(index, q) {
    setQuestions(prev => prev.map((item, i) => i === index ? q : item))
  }

  function deleteQuestion(index) {
    setQuestions(prev => prev.filter((_, i) => i !== index))
  }

  async function saveExam() {
    setError('')
    if (!form.titulo.trim()) { setError('El título del examen es requerido'); return }
    if (questions.length === 0) { setError('Agrega al menos una pregunta'); return }

    setSaving(true)
    try {
      let examId = id

      if (!isEdit) {
        const { data: newExam, error: examErr } = await supabase
          .from('examenes')
          .insert({
            ...form,
            profesor_id: profile.id,
            tiempo_limite: parseInt(form.tiempo_limite),
            intentos_permitidos: parseInt(form.intentos_permitidos),
            fecha_disponibilidad: form.fecha_disponibilidad || null,
          })
          .select()
          .single()
        if (examErr) throw examErr
        examId = newExam.id
      } else {
        const { error: updateErr } = await supabase
          .from('examenes')
          .update({
            ...form,
            tiempo_limite: parseInt(form.tiempo_limite),
            intentos_permitidos: parseInt(form.intentos_permitidos),
            fecha_disponibilidad: form.fecha_disponibilidad || null,
          })
          .eq('id', examId)
        if (updateErr) throw updateErr

        // Delete existing questions and re-insert
        await supabase.from('preguntas').delete().eq('examen_id', examId)
      }

      // Insert questions
      const questionData = questions.map((q, i) => ({
        examen_id: examId,
        tipo: q.tipo,
        pregunta: q.pregunta,
        opciones: q.opciones && q.opciones.length > 0 ? q.opciones : null,
        respuesta_correcta: q.respuesta_correcta || null,
        puntos: q.puntos || 1,
        orden: i,
      }))

      const { error: qErr } = await supabase.from('preguntas').insert(questionData)
      if (qErr) throw qErr

      setSaved(true)
      setTimeout(() => setSaved(false), 2000)
      if (!isEdit) navigate(`/profesor/examenes/${examId}/editar`)
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  if (loading) return (
    <div className="page" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div className="spinner" style={{ width: 36, height: 36 }} />
    </div>
  )

  return (
    <div className="page">
      <div className="page-header">
        <div className="page-header-left">
          <button className="btn btn-secondary btn-sm" onClick={() => navigate('/profesor/examenes')} style={{ marginBottom: 8 }}>
            <ArrowLeft size={14} /> Volver
          </button>
          <h1 className="page-title">{isEdit ? 'Editar Examen' : 'Nuevo Examen'}</h1>
          <p className="page-subtitle">{questions.length} pregunta(s) · {form.tiempo_limite} min</p>
        </div>
        <button className="btn btn-primary" onClick={saveExam} disabled={saving}>
          {saving ? <><div className="spinner" />Guardando...</> : saved ? <><Check size={16} />Guardado</> : <><Save size={16} />Guardar Examen</>}
        </button>
      </div>

      {error && <div className="alert alert-danger mb-4"><AlertCircle size={16} />{error}</div>}

      {/* Exam Metadata */}
      <div className="card mb-4">
        <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '0.95rem', marginBottom: 16 }}>Información del examen</h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="form-group">
            <label className="form-label">Título *</label>
            <input value={form.titulo} onChange={e => setForm(f => ({ ...f, titulo: e.target.value }))} placeholder="Ej: Examen parcial 1 — Álgebra Lineal" />
          </div>
          <div className="form-group">
            <label className="form-label">Descripción</label>
            <textarea rows={2} value={form.descripcion} onChange={e => setForm(f => ({ ...f, descripcion: e.target.value }))} placeholder="Instrucciones o descripción del examen..." />
          </div>
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label">Tiempo límite (minutos)</label>
              <input type="number" min={5} max={300} value={form.tiempo_limite} onChange={e => setForm(f => ({ ...f, tiempo_limite: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Intentos permitidos</label>
              <input type="number" min={1} max={10} value={form.intentos_permitidos} onChange={e => setForm(f => ({ ...f, intentos_permitidos: e.target.value }))} />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Fecha de disponibilidad (opcional)</label>
            <input type="datetime-local" value={form.fecha_disponibilidad} onChange={e => setForm(f => ({ ...f, fecha_disponibilidad: e.target.value }))} />
          </div>
        </div>
      </div>

      {/* Questions */}
      <div style={{ marginBottom: 12, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '0.95rem' }}>Preguntas ({questions.length})</h3>
        <div style={{ display: 'flex', gap: 8 }}>
          {QUESTION_TYPES.map(t => {
            const Icon = t.icon
            return (
              <button key={t.value} className="btn btn-secondary btn-sm" onClick={() => addQuestion(t.value)}>
                <Icon size={13} /> {t.label}
              </button>
            )
          })}
        </div>
      </div>

      {questions.length === 0 && (
        <div className="card">
          <div className="empty-state">
            <List size={36} />
            <h3>Sin preguntas</h3>
            <p>Agrega preguntas usando los botones de arriba.</p>
          </div>
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {questions.map((q, i) => (
          <QuestionEditor
            key={q.id || q._temp_id}
            question={q}
            index={i}
            onChange={updated => updateQuestion(i, updated)}
            onDelete={() => deleteQuestion(i)}
          />
        ))}
      </div>

      {questions.length > 0 && (
        <div style={{ textAlign: 'center', paddingTop: 16 }}>
          <button className="btn btn-primary btn-lg" onClick={saveExam} disabled={saving}>
            {saving ? <><div className="spinner" />Guardando...</> : <><Save size={16} />Guardar Examen</>}
          </button>
        </div>
      )}
    </div>
  )
}
