# ExamenPro 📚

Sistema de evaluaciones en línea con anti-trampas, gestión de roles y resultados en tiempo real.

**Stack:** React + Vite · Supabase (PostgreSQL + Auth) · Vercel

---

## 🗂 Estructura del Proyecto

```
examenpro/
├── src/
│   ├── context/
│   │   └── AuthContext.jsx       # Provider de autenticación global
│   ├── hooks/
│   │   ├── useAntiCheat.js       # Sistema anti-trampas
│   │   └── useExamTimer.js       # Cronómetro regresivo
│   ├── lib/
│   │   └── supabase.js           # Cliente de Supabase
│   ├── pages/
│   │   ├── LoginPage.jsx
│   │   ├── admin/
│   │   │   ├── AdminDashboard.jsx
│   │   │   ├── AdminUsers.jsx
│   │   │   └── AdminExams.jsx
│   │   ├── professor/
│   │   │   ├── ProfessorDashboard.jsx
│   │   │   ├── ProfessorExams.jsx
│   │   │   ├── ExamEditor.jsx    # Crear/editar exámenes y preguntas
│   │   │   └── ProfessorResults.jsx
│   │   ├── student/
│   │   │   ├── StudentDashboard.jsx
│   │   │   └── StudentExams.jsx
│   │   └── exam/
│   │       ├── TakeExam.jsx      # Presentar examen (fullscreen)
│   │       └── ExamResult.jsx    # Resultados del alumno
│   ├── components/
│   │   └── shared/
│   │       └── DashboardLayout.jsx
│   ├── styles/
│   │   └── global.css
│   ├── App.jsx
│   └── main.jsx
├── supabase/
│   └── schema.sql               # Tablas, RLS, triggers
├── .env.example
├── vite.config.js
└── package.json
```

---

## ⚙️ Instalación Local

### 1. Clonar y dependencias

```bash
git clone https://github.com/tu-usuario/examenpro.git
cd examenpro
npm install
```

### 2. Variables de entorno

```bash
cp .env.example .env
```

Edita `.env`:

```env
VITE_SUPABASE_URL=https://TU_PROJECT_ID.supabase.co
VITE_SUPABASE_ANON_KEY=TU_ANON_KEY
```

### 3. Servidor de desarrollo

```bash
npm run dev
# → http://localhost:5173
```

---

## 🗄️ Configuración de Supabase

### Paso 1 — Crear proyecto

1. Ve a [supabase.com](https://supabase.com) y crea un nuevo proyecto
2. Guarda tu **Project URL** y **anon key** (Settings → API)

### Paso 2 — Ejecutar el schema

1. Ve al **SQL Editor** de tu proyecto
2. Copia el contenido de `supabase/schema.sql`
3. Haz clic en **Run** ✓

Esto crea:
- Tablas: `usuarios`, `profesores`, `alumnos`, `examenes`, `preguntas`, `intentos_examen`, `respuestas`
- Índices de rendimiento
- Triggers automáticos (updated_at, handle_new_user)
- Políticas RLS para cada tabla y rol

### Paso 3 — Crear usuarios demo

En Supabase → **Authentication → Users → Add User**:

| Email | Password | Metadata (JSON) |
|-------|----------|-----------------|
| admin@demo.com | Admin123 | `{"nombre_completo":"Admin Sistema","rol":"admin"}` |
| profesor@demo.com | Prof123 | `{"nombre_completo":"Dr. García López","rol":"profesor"}` |
| alumno@demo.com | Alumno123 | `{"nombre_completo":"María Pérez","rol":"alumno"}` |

> El trigger `handle_new_user` insertará automáticamente el registro en `public.usuarios`.

### Paso 4 — Configurar perfiles adicionales

Para el profesor, ejecuta en SQL Editor:
```sql
INSERT INTO public.profesores (usuario_id, cedula_profesional)
SELECT id, '12345678' FROM public.usuarios WHERE correo = 'profesor@demo.com';
```

Para el alumno:
```sql
INSERT INTO public.alumnos (usuario_id, matricula)
SELECT id, '2024001234' FROM public.usuarios WHERE correo = 'alumno@demo.com';
```

---

## 🔒 Sistema Anti-Trampas

El hook `useAntiCheat` en `src/hooks/useAntiCheat.js` detecta:

| Evento | Descripción |
|--------|-------------|
| `visibilitychange` | Cambio de pestaña o minimizar navegador |
| `blur` | Pérdida de foco de la ventana |
| `keydown` | Atajos de DevTools (F12, Ctrl+Shift+I, etc.) |
| `resize` | Cambio de tamaño sospechoso (pantalla dividida) |
| `copy / cut` | Intento de copiar texto |
| `contextmenu` | Clic derecho bloqueado |
| `PrintScreen` | Intento de captura de pantalla |

**Progresión:**

```
1ª vez → Advertencia visual (amarilla)
2ª vez → Infracción registrada en BD (roja) 
3ª vez → Examen finalizado automáticamente
```

Las infracciones se guardan en `intentos_examen.infracciones` y son visibles para el profesor en la vista de resultados.

---

## 🚀 Despliegue en Vercel

### Opción A — GitHub + Vercel (recomendado)

1. Sube el proyecto a GitHub
2. Ve a [vercel.com](https://vercel.com) → **New Project**
3. Importa tu repositorio
4. Configura las **Environment Variables**:

```
VITE_SUPABASE_URL     = https://TU_PROJECT_ID.supabase.co
VITE_SUPABASE_ANON_KEY = TU_ANON_KEY
```

5. Framework preset: **Vite**
6. Clic en **Deploy** ✓

### Opción B — CLI de Vercel

```bash
npm install -g vercel
vercel login
vercel --prod
# El CLI pedirá las env vars automáticamente
```

### Configuración de dominio personalizado

En Vercel → Settings → Domains agrega tu dominio.

En Supabase → Authentication → URL Configuration:
- **Site URL**: `https://tu-dominio.com`
- **Redirect URLs**: `https://tu-dominio.com/**`

---

## 👥 Roles y Permisos

| Acción | Admin | Profesor | Alumno |
|--------|:-----:|:--------:|:------:|
| Gestionar usuarios | ✓ | ✗ | ✗ |
| Ver todos los exámenes | ✓ | ✗ | ✗ |
| Crear/editar exámenes | ✓ | ✓ (propios) | ✗ |
| Eliminar exámenes | ✓ | ✓ (propios) | ✗ |
| Ver resultados | ✓ | ✓ (propios) | ✓ (propios) |
| Presentar examen | ✗ | ✗ | ✓ |
| Ver infracciones | ✓ | ✓ | ✗ |

---

## 📊 Modelo de Datos

```
usuarios (id, nombre_completo, correo, rol)
    ├── profesores (id, usuario_id, cedula_profesional)
    └── alumnos (id, usuario_id, matricula)

examenes (id, titulo, descripcion, profesor_id, tiempo_limite, intentos_permitidos, fecha_disponibilidad)
    └── preguntas (id, examen_id, tipo, pregunta, opciones, respuesta_correcta, puntos, orden)

intentos_examen (id, alumno_id, examen_id, fecha_inicio, fecha_fin, infracciones, razon_finalizacion)
    └── respuestas (id, intento_id, alumno_id, examen_id, pregunta_id, respuesta)
```

---

## 🛠️ Scripts disponibles

```bash
npm run dev      # Servidor de desarrollo (localhost:5173)
npm run build    # Build de producción → dist/
npm run preview  # Preview del build de producción
npm run lint     # ESLint
```

---

## 📝 Funcionalidades implementadas

- [x] Autenticación con Supabase Auth
- [x] 3 roles: Admin, Profesor, Alumno
- [x] Panel de administración (stats, usuarios, exámenes globales)
- [x] Gestión de profesores (cédula) y alumnos (matrícula)
- [x] Crear/editar/eliminar exámenes
- [x] 3 tipos de preguntas: opción múltiple, V/F, abierta
- [x] Configuración: tiempo, intentos, fecha disponibilidad
- [x] Presentación de examen con contador regresivo
- [x] Auto-guardado de respuestas en Supabase
- [x] Envío automático al terminar el tiempo
- [x] Sistema anti-trampas con 3 niveles
- [x] Registro de infracciones por intento
- [x] Calificación automática (múltiple y V/F)
- [x] Vista de resultados para alumno y profesor
- [x] Exportación de resultados a CSV
- [x] RLS en todas las tablas
- [x] Rutas protegidas por rol
- [x] Diseño responsive y moderno

---

## 🔧 Personalización

### Agregar nuevos tipos de preguntas

En `src/pages/professor/ExamEditor.jsx`:
```js
const QUESTION_TYPES = [
  { value: 'multiple', label: 'Opción múltiple', icon: List },
  { value: 'verdadero_falso', label: 'Verdadero / Falso', icon: ToggleLeft },
  { value: 'abierta', label: 'Pregunta abierta', icon: AlignLeft },
  { value: 'completar', label: 'Completar', icon: Edit }, // ← nuevo tipo
]
```

### Cambiar umbral de aprobación

En `src/pages/exam/ExamResult.jsx`:
```js
const aprobado = porcentaje >= 60 // Cambia 60 por el porcentaje deseado
```

### Ajustar sensibilidad anti-trampas

En `src/hooks/useAntiCheat.js`:
```js
const THROTTLE_MS = 2000 // Tiempo mínimo entre eventos detectados
```
