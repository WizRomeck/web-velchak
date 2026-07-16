-- =========================================================================
-- SCRIPT DE CONFIGURACIÓN PARA SUPABASE: PERFILES, LIKES Y COMENTARIOS
-- =========================================================================
-- Instrucciones: Copia todo este código y ejecútalo en la consola de tu 
-- proyecto de Supabase, en la pestaña "SQL Editor" -> "New Query".
-- =========================================================================

-- 1. CREACIÓN DE LA TABLA DE PERFILES DE USUARIOS (public.profiles)
-- Esta tabla almacena la información pública de los usuarios.
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    username TEXT NOT NULL,
    avatar_url TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. DISPARADOR (TRIGGER) PARA CREACIÓN AUTOMÁTICA DE PERFIL
-- Esta función inserta automáticamente un registro en public.profiles
-- cuando un usuario se registra por primera vez mediante el OAuth de Discord.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
    INSERT INTO public.profiles (id, username, avatar_url)
    VALUES (
        new.id,
        COALESCE(
            new.raw_user_meta_data->>'full_name',                 -- Discord Full Name
            new.raw_user_meta_data->>'name',                      -- Fallback Name
            new.raw_user_meta_data->'custom_claims'->>'username', -- Discord username
            'Usuario de Discord'                                  -- Default Fallback
        ),
        COALESCE(
            new.raw_user_meta_data->>'avatar_url',                 -- Discord Avatar
            null
        )
    );
    RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Vinculamos el trigger a la tabla auth.users de Supabase
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();


-- 3. CREACIÓN DE LA TABLA DE LIKES / CORAZONES (public.fanart_likes)
CREATE TABLE IF NOT EXISTS public.fanart_likes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    fanart_id UUID NOT NULL REFERENCES public.fanarts(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    
    -- Restricción UNIQUE para asegurar que un usuario solo dé 1 like por fanart
    CONSTRAINT unique_fanart_user_like UNIQUE (fanart_id, user_id)
);


-- 4. CREACIÓN DE LA TABLA DE COMENTARIOS (public.fanart_comments)
CREATE TABLE IF NOT EXISTS public.fanart_comments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    fanart_id UUID NOT NULL REFERENCES public.fanarts(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    content TEXT NOT NULL CHECK (char_length(trim(content)) > 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    
    -- Restricción UNIQUE para asegurar que un usuario solo escriba máximo 1 comentario por fanart
    CONSTRAINT unique_fanart_user_comment UNIQUE (fanart_id, user_id)
);


-- 5. (RECOMENDADO) HABILITAR ROW LEVEL SECURITY (RLS)
-- Esto protege tus datos de inserciones maliciosas fuera de la web.

-- Habilitar RLS en perfiles
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Lectura pública de perfiles" ON public.profiles FOR SELECT USING (true);
CREATE POLICY "Usuarios pueden actualizar su propio perfil" ON public.profiles FOR UPDATE USING (auth.uid() = id);

-- Habilitar RLS en likes
ALTER TABLE public.fanart_likes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Lectura pública de likes" ON public.fanart_likes FOR SELECT USING (true);
CREATE POLICY "Usuarios autenticados pueden dar likes" ON public.fanart_likes FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Usuarios pueden retirar sus propios likes" ON public.fanart_likes FOR DELETE USING (auth.uid() = user_id);

-- Habilitar RLS en comentarios
ALTER TABLE public.fanart_comments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Lectura pública de comentarios" ON public.fanart_comments FOR SELECT USING (true);
CREATE POLICY "Usuarios autenticados pueden comentar" ON public.fanart_comments FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Usuarios pueden editar/borrar sus propios comentarios" ON public.fanart_comments FOR ALL USING (auth.uid() = user_id);
