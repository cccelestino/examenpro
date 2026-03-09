-- ═══════════════════════════════════════════════════════════════════
-- EXAMENPRO — Supabase SQL Schema
-- Ejecuta este script en el SQL Editor de tu proyecto Supabase
-- ═══════════════════════════════════════════════════════════════════

-- ─── EXTENSIONES ────────────────────────────────────────────────────
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ─── TABLAS ─────────────────────────────────────────────────────────

-- Tabla principal de usuarios (espejo de auth.users)
CREATE TABLE IF NOT EXISTS public.usuarios (
  id          UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  nombre_completo TEXT NOT NULL,
  correo      TEXT NOT NULL UNIQUE,
  rol         TEXT NOT NULL CHECK (rol IN ('admin', 'profesor', 'alumno')),
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- Perfil extendido para profesores
CREATE TABLE IF NOT EXISTS public.profesores (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  usuario_id      UUID NOT NULL UNIQUE REFERENCES public.usuarios(id) ON DELETE CASCADE,
  cedula_profesional TEXT,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- Perfil extendido para alumnos
CREATE TABLE IF NOT EXISTS public.alumnos (
  id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  usuario_id UUID NOT NULL UNIQUE REFERENCES public.usuarios(id) ON DELETE CASCADE,
  matricula  TEXT UNIQUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Exámenes
CREATE TABLE IF NOT EXISTS public.examenes (
  id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  titulo              TEXT NOT NULL,
  descripcion         TEXT,
  profesor_id         UUID NOT NULL REFERENCES public.usuarios(id) ON DELETE CASCADE,
  tiempo_limite       INTEGER NOT NULL DEFAULT 60,   -- minutos
  intentos_permitidos INTEGER NOT NULL DEFAULT 1,
  fecha_disponibilidad TIMESTAMPTZ,
  created_at          TIMESTAMPTZ DEFAULT NOW(),
  updated_at          TIMESTAMPTZ DEFAULT NOW()
);

-- Preguntas de cada examen
CREATE TABLE IF NOT EXISTS public.preguntas (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  examen_id         UUID NOT NULL REFERENCES public.examenes(id) ON DELETE CASCADE,
  tipo              TEXT NOT NULL CHECK (tipo IN ('multiple', 'verdadero_falso', 'abierta')),
  pregunta          TEXT NOT NULL,
  opciones          JSONB,                -- array de strings para opción múltiple / V-F
  respuesta_correcta TEXT,               -- null para preguntas abiertas
  puntos            INTEGER DEFAULT 1,
  orden             INTEGER DEFAULT 0,
  created_at        TIMESTAMPTZ DEFAULT NOW()
);

-- Intentos de examen (una fila por intento)
CREATE TABLE IF NOT EXISTS public.intentos_examen (
  id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  alumno_id           UUID NOT NULL REFERENCES public.usuarios(id) ON DELETE CASCADE,
  examen_id           UUID NOT NULL REFERENCES public.examenes(id) ON DELETE CASCADE,
  fecha_inicio        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  fecha_fin           TIMESTAMPTZ,
  infracciones        INTEGER DEFAULT 0,
  razon_finalizacion  TEXT,              -- 'manual' | 'time_up' | 'max_violations'
  created_at          TIMESTAMPTZ DEFAULT NOW()
);

-- Respuestas individuales por pregunta
CREATE TABLE IF NOT EXISTS public.respuestas (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  intento_id  UUID NOT NULL REFERENCES public.intentos_examen(id) ON DELETE CASCADE,
  alumno_id   UUID NOT NULL REFERENCES public.usuarios(id) ON DELETE CASCADE,
  examen_id   UUID NOT NULL REFERENCES public.examenes(id) ON DELETE CASCADE,
  pregunta_id UUID NOT NULL REFERENCES public.preguntas(id) ON DELETE CASCADE,
  respuesta   TEXT,
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (intento_id, pregunta_id)        -- una respuesta por pregunta por intento
);

-- ─── ÍNDICES ─────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_examenes_profesor ON public.examenes(profesor_id);
CREATE INDEX IF NOT EXISTS idx_preguntas_examen ON public.preguntas(examen_id);
CREATE INDEX IF NOT EXISTS idx_intentos_alumno ON public.intentos_examen(alumno_id);
CREATE INDEX IF NOT EXISTS idx_intentos_examen ON public.intentos_examen(examen_id);
CREATE INDEX IF NOT EXISTS idx_respuestas_intento ON public.respuestas(intento_id);

-- ─── TRIGGER: updated_at automático ──────────────────────────────────
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN NEW.updated_at = NOW(); RETURN NEW; END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_updated_at
  BEFORE UPDATE ON public.examenes
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ─── TRIGGER: crear usuario al registrarse en Auth ───────────────────
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.usuarios (id, nombre_completo, correo, rol)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'nombre_completo', split_part(NEW.email, '@', 1)),
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'rol', 'alumno')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ═══════════════════════════════════════════════════════════════════
-- ROW LEVEL SECURITY (RLS)
-- ═══════════════════════════════════════════════════════════════════

-- Habilitar RLS en todas las tablas
ALTER TABLE public.usuarios ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profesores ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.alumnos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.examenes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.preguntas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.intentos_examen ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.respuestas ENABLE ROW LEVEL SECURITY;

-- Helper para obtener el rol del usuario actual
CREATE OR REPLACE FUNCTION public.get_user_rol()
RETURNS TEXT AS $$
  SELECT rol FROM public.usuarios WHERE id = auth.uid();
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- ─── POLÍTICAS: usuarios ─────────────────────────────────────────────

-- Todos pueden ver usuarios (necesario para joins)
CREATE POLICY "usuarios_select" ON public.usuarios
  FOR SELECT USING (true);

-- Solo el propio usuario o admin puede editar
CREATE POLICY "usuarios_update" ON public.usuarios
  FOR UPDATE USING (auth.uid() = id OR public.get_user_rol() = 'admin');

-- Solo admins pueden insertar usuarios directamente
CREATE POLICY "usuarios_insert" ON public.usuarios
  FOR INSERT WITH CHECK (public.get_user_rol() = 'admin' OR auth.uid() = id);

-- Solo admins pueden eliminar
CREATE POLICY "usuarios_delete" ON public.usuarios
  FOR DELETE USING (public.get_user_rol() = 'admin');

-- ─── POLÍTICAS: profesores ───────────────────────────────────────────

CREATE POLICY "profesores_select" ON public.profesores FOR SELECT USING (true);

CREATE POLICY "profesores_insert" ON public.profesores
  FOR INSERT WITH CHECK (
    public.get_user_rol() = 'admin' OR
    (public.get_user_rol() = 'profesor' AND auth.uid() = usuario_id)
  );

CREATE POLICY "profesores_update" ON public.profesores
  FOR UPDATE USING (
    public.get_user_rol() = 'admin' OR auth.uid() = usuario_id
  );

-- ─── POLÍTICAS: alumnos ──────────────────────────────────────────────

CREATE POLICY "alumnos_select" ON public.alumnos FOR SELECT USING (true);

CREATE POLICY "alumnos_insert" ON public.alumnos
  FOR INSERT WITH CHECK (
    public.get_user_rol() = 'admin' OR
    (public.get_user_rol() = 'alumno' AND auth.uid() = usuario_id)
  );

CREATE POLICY "alumnos_update" ON public.alumnos
  FOR UPDATE USING (
    public.get_user_rol() = 'admin' OR auth.uid() = usuario_id
  );

-- ─── POLÍTICAS: examenes ─────────────────────────────────────────────

-- Alumnos y profesores pueden ver exámenes disponibles
CREATE POLICY "examenes_select" ON public.examenes
  FOR SELECT USING (
    public.get_user_rol() IN ('admin', 'profesor') OR
    (public.get_user_rol() = 'alumno' AND (
      fecha_disponibilidad IS NULL OR fecha_disponibilidad <= NOW()
    ))
  );

-- Solo el profesor dueño o admin puede insertar/editar/eliminar
CREATE POLICY "examenes_insert" ON public.examenes
  FOR INSERT WITH CHECK (
    public.get_user_rol() IN ('admin', 'profesor') AND
    (public.get_user_rol() = 'admin' OR auth.uid() = profesor_id)
  );

CREATE POLICY "examenes_update" ON public.examenes
  FOR UPDATE USING (
    public.get_user_rol() = 'admin' OR auth.uid() = profesor_id
  );

CREATE POLICY "examenes_delete" ON public.examenes
  FOR DELETE USING (
    public.get_user_rol() = 'admin' OR auth.uid() = profesor_id
  );

-- ─── POLÍTICAS: preguntas ────────────────────────────────────────────

CREATE POLICY "preguntas_select" ON public.preguntas
  FOR SELECT USING (true);

CREATE POLICY "preguntas_insert" ON public.preguntas
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.examenes
      WHERE id = examen_id AND (profesor_id = auth.uid() OR public.get_user_rol() = 'admin')
    )
  );

CREATE POLICY "preguntas_delete" ON public.preguntas
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM public.examenes
      WHERE id = examen_id AND (profesor_id = auth.uid() OR public.get_user_rol() = 'admin')
    )
  );

-- ─── POLÍTICAS: intentos_examen ─────────────────────────────────────

-- Alumnos ven sus intentos; profesores ven los de sus exámenes
CREATE POLICY "intentos_select" ON public.intentos_examen
  FOR SELECT USING (
    public.get_user_rol() = 'admin' OR
    auth.uid() = alumno_id OR
    EXISTS (
      SELECT 1 FROM public.examenes
      WHERE id = examen_id AND profesor_id = auth.uid()
    )
  );

-- Alumnos insertan sus intentos
CREATE POLICY "intentos_insert" ON public.intentos_examen
  FOR INSERT WITH CHECK (auth.uid() = alumno_id);

-- Alumnos actualizan sus propios intentos (para guardar infracciones y fecha_fin)
CREATE POLICY "intentos_update" ON public.intentos_examen
  FOR UPDATE USING (auth.uid() = alumno_id OR public.get_user_rol() = 'admin');

-- ─── POLÍTICAS: respuestas ───────────────────────────────────────────

CREATE POLICY "respuestas_select" ON public.respuestas
  FOR SELECT USING (
    public.get_user_rol() = 'admin' OR
    auth.uid() = alumno_id OR
    EXISTS (
      SELECT 1 FROM public.examenes
      WHERE id = examen_id AND profesor_id = auth.uid()
    )
  );

CREATE POLICY "respuestas_insert" ON public.respuestas
  FOR INSERT WITH CHECK (auth.uid() = alumno_id);

CREATE POLICY "respuestas_update" ON public.respuestas
  FOR UPDATE USING (auth.uid() = alumno_id);

-- ═══════════════════════════════════════════════════════════════════
-- DATOS DE EJEMPLO (Demo seed)
-- Ejecuta esto DESPUÉS de crear los usuarios en Supabase Auth
-- ═══════════════════════════════════════════════════════════════════

/*
-- Una vez que crees los usuarios desde la app o Supabase Dashboard,
-- puedes insertar un examen de ejemplo así:

INSERT INTO public.examenes (titulo, descripcion, profesor_id, tiempo_limite, intentos_permitidos)
VALUES (
  'Examen de Ejemplo — Matemáticas',
  'Examen de demostración con preguntas de muestra.',
  '<UUID_DEL_PROFESOR>',
  30,
  2
);

-- Luego agrega preguntas:
INSERT INTO public.preguntas (examen_id, tipo, pregunta, opciones, respuesta_correcta, puntos, orden)
VALUES
  ('<EXAM_UUID>', 'multiple', '¿Cuánto es 2 + 2?',
   '["3", "4", "5", "6"]', '4', 1, 0),
  ('<EXAM_UUID>', 'verdadero_falso', '¿El número π es racional?',
   '["Verdadero", "Falso"]', 'Falso', 1, 1),
  ('<EXAM_UUID>', 'abierta', 'Explica el Teorema de Pitágoras.',
   NULL, 'a² + b² = c² ...', 2, 2);
*/
