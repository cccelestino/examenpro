import { useState, useEffect } from 'react'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../context/AuthContext'
import { Plus, Trash2, Edit, X, AlertCircle, ShieldCheck, GraduationCap, Users } from 'lucide-react'

const ROLES = ['admin', 'profesor', 'alumno']
const ROLE_LABELS = { admin: 'Administrador', profesor: 'Profesor', alumno: 'Alumno' }
const ROLE_ICONS = { admin: ShieldCheck, profesor: GraduationCap, alumno: Users }
const ROLE_COLORS = { admin: 'badge-danger', profesor: 'badge-accent', alumno: 'badge-success' }

function UserModal({ user, onClose, onSave }) {
  const { signUp } = useAuth()
  const [form, setForm] = useState({
    nombre_completo: user?.nombre_completo || '',
    correo: user?.correo || '',
    rol: user?.rol || 'alumno',
    matricula: user?.alumnos?.matricula || '',
    cedula: user?.profesores?.cedula_profesional || '',
    password: '',
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const isEdit = !!user

  function set(k, v) { setForm(f => ({ ...f, [k]: v })) }

  async function handleSubmit() {
    setError('')
    if (!form.nombre_completo || !form.correo || !form.rol) { setError('Completa todos los campos requeridos'); return }
    if (!isEdit && !form.password) { setError('La contraseña es requerida para nuevos usuarios'); return }

    setLoading(true)
    try {
      let userId = user?.id

      if (!isEdit) {
        const { data, error: authErr } = await supabase.auth.admin.createUser({
          email: form.correo,
          password: form.password,
          email_confirm: true,
          user_metadata: { nombre_completo: form.nombre_completo, rol: form.rol }
        })
        if (authErr) throw authErr
        userId = data.user.id
      }

      // Upsert usuario
      const { error: upsertErr } = await supabase.from('usuarios').upsert({
        id: userId,
        nombre_completo: form.nombre_completo,
        correo: form.correo,
        rol: form.rol,
      })
      if (upsertErr) throw upsertErr

      // Role-specific records
      if (form.rol === 'alumno' && form.matricula) {
        await supabase.from('alumnos').upsert({ usuario_id: userId, matricula: form.matricula })
      }
      if (form.rol === 'profesor' && form.cedula) {
        await supabase.from('profesores').upsert({ usuario_id: userId, cedula_profesional: form.cedula })
      }

      onSave()
      onClose()
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="modal-overlay">
      <div className="modal">
        <div className="modal-header">
          <h3 className="modal-title">{isEdit ? 'Editar Usuario' : 'Nuevo Usuario'}</h3>
          <button className="btn btn-secondary btn-icon" onClick={onClose}><X size={16} /></button>
        </div>
        <div className="modal-body">
          {error && <div className="alert alert-danger"><AlertCircle size={16} />{error}</div>}
          <div className="form-group">
            <label className="form-label">Nombre completo *</label>
            <input value={form.nombre_completo} onChange={e => set('nombre_completo', e.target.value)} placeholder="Juan García López" />
          </div>
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label">Correo electrónico *</label>
              <input type="email" value={form.correo} onChange={e => set('correo', e.target.value)} placeholder="correo@ejemplo.com" disabled={isEdit} />
            </div>
            <div className="form-group">
              <label className="form-label">Rol *</label>
              <select value={form.rol} onChange={e => set('rol', e.target.value)}>
                {ROLES.map(r => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
              </select>
            </div>
          </div>

          {form.rol === 'alumno' && (
            <div className="form-group">
              <label className="form-label">Matrícula</label>
              <input value={form.matricula} onChange={e => set('matricula', e.target.value)} placeholder="2024001234" />
            </div>
          )}
          {form.rol === 'profesor' && (
            <div className="form-group">
              <label className="form-label">Cédula Profesional</label>
              <input value={form.cedula} onChange={e => set('cedula', e.target.value)} placeholder="12345678" />
            </div>
          )}
          {!isEdit && (
            <div className="form-group">
              <label className="form-label">Contraseña *</label>
              <input type="password" value={form.password} onChange={e => set('password', e.target.value)} placeholder="Mínimo 8 caracteres" />
            </div>
          )}
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>Cancelar</button>
          <button className="btn btn-primary" onClick={handleSubmit} disabled={loading}>
            {loading ? <><div className="spinner" /> Guardando...</> : 'Guardar'}
          </button>
        </div>
      </div>
    </div>
  )
}

export default function AdminUsers() {
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState(null) // null | 'new' | {user}
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('')

  useEffect(() => { loadUsers() }, [])

  async function loadUsers() {
    setLoading(true)
    const { data } = await supabase
      .from('usuarios')
      .select('*, profesores(*), alumnos(*)')
      .order('nombre_completo')
    setUsers(data || [])
    setLoading(false)
  }

  async function deleteUser(id) {
    if (!confirm('¿Eliminar este usuario? Esta acción no se puede deshacer.')) return
    await supabase.from('usuarios').delete().eq('id', id)
    loadUsers()
  }

  const filtered = users.filter(u => {
    const matchSearch = !search || u.nombre_completo?.toLowerCase().includes(search.toLowerCase()) || u.correo?.toLowerCase().includes(search.toLowerCase())
    const matchRole = !roleFilter || u.rol === roleFilter
    return matchSearch && matchRole
  })

  return (
    <div className="page">
      <div className="page-header">
        <div className="page-header-left">
          <h1 className="page-title">Gestión de Usuarios</h1>
          <p className="page-subtitle">{users.length} usuarios registrados</p>
        </div>
        <div className="page-header-actions">
          <button className="btn btn-primary" onClick={() => setModal('new')}>
            <Plus size={16} /> Nuevo Usuario
          </button>
        </div>
      </div>

      <div className="card mb-4" style={{ padding: 16, display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
        <input
          value={search} onChange={e => setSearch(e.target.value)}
          placeholder="Buscar por nombre o correo..."
          style={{ maxWidth: 300 }}
        />
        <select value={roleFilter} onChange={e => setRoleFilter(e.target.value)} style={{ maxWidth: 180 }}>
          <option value="">Todos los roles</option>
          {ROLES.map(r => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
        </select>
      </div>

      <div className="card" style={{ padding: 0 }}>
        {loading ? (
          <div style={{ padding: 40, textAlign: 'center' }}><div className="spinner" /></div>
        ) : filtered.length === 0 ? (
          <div className="empty-state">
            <Users size={40} />
            <h3>Sin usuarios</h3>
            <p>No se encontraron usuarios con ese criterio.</p>
          </div>
        ) : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Nombre</th>
                  <th>Correo</th>
                  <th>Rol</th>
                  <th>ID / Matrícula</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(u => {
                  const Icon = ROLE_ICONS[u.rol] || Users
                  return (
                    <tr key={u.id}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <div style={{ width: 32, height: 32, borderRadius: '50%', background: 'var(--bg-secondary)', border: '1px solid var(--border-light)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                            <Icon size={14} style={{ color: 'var(--text-muted)' }} />
                          </div>
                          <span className="text-primary-val">{u.nombre_completo}</span>
                        </div>
                      </td>
                      <td>{u.correo}</td>
                      <td><span className={`badge ${ROLE_COLORS[u.rol]}`}>{ROLE_LABELS[u.rol]}</span></td>
                      <td style={{ fontFamily: 'monospace', fontSize: '0.82rem' }}>
                        {u.alumnos?.matricula || u.profesores?.cedula_profesional || <span style={{ color: 'var(--text-muted)' }}>—</span>}
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button className="btn btn-secondary btn-sm btn-icon" onClick={() => setModal(u)} title="Editar">
                            <Edit size={14} />
                          </button>
                          <button className="btn btn-danger btn-sm btn-icon" onClick={() => deleteUser(u.id)} title="Eliminar">
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modal && (
        <UserModal
          user={modal === 'new' ? null : modal}
          onClose={() => setModal(null)}
          onSave={loadUsers}
        />
      )}
    </div>
  )
}
