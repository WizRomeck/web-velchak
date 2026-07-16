"use client";

import { useState, useEffect } from 'react';
import { Menu, X, MessageSquare, LogOut, User } from 'lucide-react';
import { supabase } from '@/lib/supabase';

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Obtener la sesión de autenticación actual
    const getSession = async () => {
      setLoading(true);
      const { data: { session } } = await supabase.auth.getSession();
      setUser(session?.user ?? null);
      setLoading(false);
    };

    getSession();

    // Escuchar cambios de estado en la autenticación (login / logout)
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      setLoading(false);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const loginWithDiscord = async () => {
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'discord',
        options: {
          redirectTo: typeof window !== 'undefined' ? window.location.origin : ''
        }
      });
      if (error) throw error;
    } catch (err) {
      console.error('Error al iniciar sesión con Discord:', err.message);
    }
  };

  const handleLogout = async () => {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
    } catch (err) {
      console.error('Error al cerrar sesión:', err.message);
    }
  };

  // Obtener nombre y avatar del usuario
  const displayName = user?.user_metadata?.custom_claims?.username || user?.user_metadata?.full_name || user?.user_metadata?.name || 'Usuario';
  const avatarUrl = user?.user_metadata?.avatar_url;

  return (
    <nav className="sticky top-0 z-50 w-full border-b border-white/10 bg-slate-950/70 backdrop-blur-md transition-colors duration-300">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between">
          {/* Logo */}
          <div className="flex-shrink-0">
            <a href="#inicio" className="text-xl font-bold tracking-wider bg-gradient-to-r from-purple-500 via-fuchsia-500 to-pink-500 bg-clip-text text-transparent hover:from-purple-400 hover:to-pink-400 transition-all duration-300">
              🎨 CREATOR HUB
            </a>
          </div>

          {/* Menú de Escritorio */}
          <div className="hidden md:block">
            <div className="ml-10 flex items-center space-x-8">
              <a
                href="#inicio"
                className="text-sm font-medium text-slate-300 hover:text-white transition-colors duration-200 relative group"
              >
                Inicio
                <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-purple-500 transition-all duration-300 group-hover:w-full"></span>
              </a>
              <a
                href="#galeria"
                className="text-sm font-medium text-slate-300 hover:text-white transition-colors duration-200 relative group"
              >
                Galería de Fanarts
                <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-purple-500 transition-all duration-300 group-hover:w-full"></span>
              </a>

              {/* Botón condicional de Autenticación */}
              {loading ? (
                <div className="h-9 w-28 rounded-full bg-slate-800 animate-pulse" />
              ) : user ? (
                <div className="flex items-center gap-4 pl-4 border-l border-white/10">
                  {/* Perfil del Usuario */}
                  <div className="flex items-center gap-2" title={`Conectado como ${displayName}`}>
                    {avatarUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={avatarUrl}
                        alt={displayName}
                        className="h-8 w-8 rounded-full border border-purple-500/50 object-cover"
                      />
                    ) : (
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-purple-950 text-purple-300 border border-purple-500/50">
                        <User className="h-4 w-4" />
                      </div>
                    )}
                    <span className="text-sm font-semibold text-slate-200 max-w-[120px] truncate">
                      {displayName}
                    </span>
                  </div>
                  {/* Botón Logout */}
                  <button
                    onClick={handleLogout}
                    title="Cerrar sesión"
                    className="rounded-full bg-slate-800/80 p-2 text-slate-400 hover:bg-red-950/40 hover:text-red-400 transition-all border border-white/5"
                  >
                    <LogOut className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <button
                  onClick={loginWithDiscord}
                  className="flex items-center gap-2 rounded-full bg-indigo-600 px-5 py-2 text-sm font-semibold text-white shadow-lg shadow-indigo-600/30 hover:bg-indigo-500 hover:shadow-indigo-500/40 hover:-translate-y-0.5 transition-all duration-200"
                >
                  <MessageSquare className="h-4 w-4" />
                  Login con Discord
                </button>
              )}
            </div>
          </div>

          {/* Botón de Menú Móvil */}
          <div className="flex md:hidden">
            <button
              onClick={() => setIsOpen(!isOpen)}
              type="button"
              className="inline-flex items-center justify-center rounded-md p-2 text-slate-400 hover:bg-slate-900 hover:text-white focus:outline-none"
              aria-controls="mobile-menu"
              aria-expanded={isOpen}
            >
              <span className="sr-only">Abrir menú principal</span>
              {isOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Menú Móvil */}
      <div
        className={`${isOpen ? "block animate-fade-in" : "hidden"
          } md:hidden border-t border-white/5 bg-slate-950/95 backdrop-blur-lg transition-all duration-300`}
        id="mobile-menu"
      >
        <div className="space-y-1 px-2 pb-3 pt-2 sm:px-3">
          <a
            href="#inicio"
            onClick={() => setIsOpen(false)}
            className="block rounded-md px-3 py-2 text-base font-medium text-slate-300 hover:bg-slate-900 hover:text-white"
          >
            Inicio
          </a>
          <a
            href="#galeria"
            onClick={() => setIsOpen(false)}
            className="block rounded-md px-3 py-2 text-base font-medium text-slate-300 hover:bg-slate-900 hover:text-white"
          >
            Galería de Fanarts
          </a>

          {/* Botón condicional móvil */}
          {loading ? (
            <div className="h-10 w-full rounded-md bg-slate-800 animate-pulse mt-2" />
          ) : user ? (
            <div className="mt-4 pt-4 border-t border-white/10 px-3">
              <div className="flex items-center gap-3 mb-3">
                {avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={avatarUrl}
                    alt={displayName}
                    className="h-10 w-10 rounded-full border border-purple-500/50"
                  />
                ) : (
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-purple-950 text-purple-300">
                    <User className="h-5 w-5" />
                  </div>
                )}
                <div className="flex flex-col">
                  <span className="text-sm font-semibold text-slate-200">{displayName}</span>
                  <span className="text-xs text-slate-500">Conectado por Discord</span>
                </div>
              </div>
              <button
                onClick={() => {
                  setIsOpen(false);
                  handleLogout();
                }}
                className="flex w-full items-center justify-center gap-2 rounded-md bg-red-950/40 px-3 py-2 text-sm font-semibold text-red-400 hover:bg-red-900/40 transition-colors"
              >
                <LogOut className="h-4 w-4" />
                Cerrar Sesión
              </button>
            </div>
          ) : (
            <button
              onClick={() => {
                setIsOpen(false);
                loginWithDiscord();
              }}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-md bg-indigo-600 px-3 py-2.5 text-base font-semibold text-white hover:bg-indigo-500"
            >
              <MessageSquare className="h-5 w-5" />
              Iniciar Sesión con Discord
            </button>
          )}
        </div>
      </div>
    </nav>
  );
}

