import { useNavigate } from 'react-router-dom'
import { Home } from 'lucide-react'

export default function NotFound() {
  const navigate = useNavigate()
  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 16, padding: 20 }}>
      <div style={{ fontFamily: 'var(--font-display)', fontSize: '6rem', fontWeight: 800, background: 'linear-gradient(135deg, var(--accent-light), var(--info))', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', lineHeight: 1 }}>
        404
      </div>
      <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.2rem' }}>Página no encontrada</h2>
      <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>La ruta que buscas no existe.</p>
      <button className="btn btn-primary" onClick={() => navigate('/')}>
        <Home size={16} /> Ir al inicio
      </button>
    </div>
  )
}
