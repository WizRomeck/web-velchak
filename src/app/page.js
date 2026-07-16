"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import FanartCard from "@/components/FanartCard";
import { MessageSquare, Compass, AlertCircle, RefreshCw, Sparkles, Image as ImageIcon, Heart, X, Calendar, User, Trash2, Send } from "lucide-react";

// Iconos locales para redes (Instagram y Twitter/X)
function InstagramIcon(props) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

function TwitterIcon(props) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="M4 4l11.733 16h4.267l-11.733 -16z" />
      <path d="M4 20l6.768 -6.768m2.46 -2.46l6.772 -6.772" />
    </svg>
  );
}

export default function Home() {
  const [fanarts, setFanarts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showScrollIndicator, setShowScrollIndicator] = useState(true);
  const [selectedFanart, setSelectedFanart] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);

  // Estados de comentarios
  const [comments, setComments] = useState([]);
  const [commentLoading, setCommentLoading] = useState(false);
  const [newComment, setNewComment] = useState("");
  const [submittingComment, setSubmittingComment] = useState(false);

  // Obtener la sesión y escuchar el estado de autenticación
  useEffect(() => {
    const getSession = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      setCurrentUser(session?.user ?? null);
    };

    getSession();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setCurrentUser(session?.user ?? null);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const fetchFanarts = async (currentUserId = currentUser?.id) => {
    try {
      setLoading(true);
      setError(null);

      // Consulta relacional para obtener los fanarts y la lista de likes
      const { data, error: supabaseError } = await supabase
        .from("fanarts")
        .select(`
          *,
          fanart_likes(user_id)
        `)
        .order("created_at", { ascending: false });

      if (supabaseError) {
        throw new Error(supabaseError.message);
      }

      // Mapear los datos de Supabase para añadir los campos calculados de likes
      const mapped = (data || []).map(item => ({
        ...item,
        likes_count: item.fanart_likes ? item.fanart_likes.length : 0,
        user_has_liked: item.fanart_likes ? item.fanart_likes.some(like => like.user_id === currentUserId) : false
      }));

      setFanarts(mapped);
    } catch (err) {
      console.error("Error al obtener fanarts de Supabase:", err);
      setError(err.message || "No se pudo establecer conexión con la base de datos.");
    } finally {
      setLoading(false);
    }
  };

  // Recargar la lista de fanarts cuando cambie el usuario (para recalcular likes)
  useEffect(() => {
    fetchFanarts(currentUser?.id);
  }, [currentUser]);

  // Cargar comentarios del fanart seleccionado
  const fetchComments = async (fanartId) => {
    try {
      setCommentLoading(true);
      const { data, error: commentError } = await supabase
        .from("fanart_comments")
        .select(`
          *,
          profiles(username, avatar_url)
        `)
        .eq("fanart_id", fanartId)
        .order("created_at", { ascending: true });

      if (commentError) throw commentError;
      setComments(data || []);
    } catch (err) {
      console.error("Error al cargar comentarios:", err.message);
    } finally {
      setCommentLoading(false);
    }
  };

  // Trigger para abrir el modal y disparar el fetch de comentarios
  const handleOpenModal = (fanart) => {
    setSelectedFanart(fanart);
    fetchComments(fanart.id);
  };

  // Lógica para dar/quitar likes
  const handleLikeToggle = async (fanart) => {
    if (!currentUser) {
      alert("Debes iniciar sesión con Discord para dar me gusta a los fanarts.");
      return;
    }

    const fanartId = fanart.id;
    const userId = currentUser.id;

    try {
      if (fanart.user_has_liked) {
        // Quitar like
        const { error: likeError } = await supabase
          .from("fanart_likes")
          .delete()
          .eq("fanart_id", fanartId)
          .eq("user_id", userId);

        if (likeError) throw likeError;

        // Actualizar estados locales de inmediato
        const updateState = (f) => f.id === fanartId ? { ...f, likes_count: Math.max(0, f.likes_count - 1), user_has_liked: false } : f;
        setFanarts(prev => prev.map(updateState));
        if (selectedFanart?.id === fanartId) {
          setSelectedFanart(prev => ({ ...prev, likes_count: Math.max(0, prev.likes_count - 1), user_has_liked: false }));
        }
      } else {
        // Dar like
        const { error: likeError } = await supabase
          .from("fanart_likes")
          .insert({ fanart_id: fanartId, user_id: userId });

        if (likeError) throw likeError;

        // Actualizar estados locales de inmediato
        const updateState = (f) => f.id === fanartId ? { ...f, likes_count: f.likes_count + 1, user_has_liked: true } : f;
        setFanarts(prev => prev.map(updateState));
        if (selectedFanart?.id === fanartId) {
          setSelectedFanart(prev => ({ ...prev, likes_count: prev.likes_count + 1, user_has_liked: true }));
        }
      }
    } catch (err) {
      console.error("Error al procesar el like:", err.message);
    }
  };

  // Lógica para agregar un nuevo comentario
  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!currentUser || !newComment.trim() || !selectedFanart) return;

    // Controlar que el usuario solo comente una vez (validación de frontend por seguridad)
    const alreadyCommented = comments.some(c => c.user_id === currentUser.id);
    if (alreadyCommented) {
      alert("Ya has comentado en este fanart. Solo se permite un comentario por persona.");
      return;
    }

    try {
      setSubmittingComment(true);
      const { data, error: insertError } = await supabase
        .from("fanart_comments")
        .insert({
          fanart_id: selectedFanart.id,
          user_id: currentUser.id,
          content: newComment.trim()
        })
        .select(`
          *,
          profiles(username, avatar_url)
        `);

      if (insertError) throw insertError;

      setNewComment("");
      setComments(prev => [...prev, data[0]]);
    } catch (err) {
      console.error("Error al publicar comentario:", err.message);
      alert("No se pudo publicar el comentario. Intenta de nuevo.");
    } finally {
      setSubmittingComment(false);
    }
  };

  // Lógica para borrar un comentario
  const handleDeleteComment = async (commentId) => {
    if (!confirm("¿Seguro que deseas eliminar tu comentario? Esta acción te permitirá escribir uno nuevo.")) return;

    try {
      const { error: deleteError } = await supabase
        .from("fanart_comments")
        .delete()
        .eq("id", commentId);

      if (deleteError) throw deleteError;

      setComments(prev => prev.filter(c => c.id !== commentId));
    } catch (err) {
      console.error("Error al borrar comentario:", err.message);
      alert("No se pudo eliminar el comentario.");
    }
  };

  // Iniciar sesión con Discord
  const loginWithDiscord = async () => {
    try {
      const { error: loginError } = await supabase.auth.signInWithOAuth({
        provider: "discord",
        options: {
          redirectTo: typeof window !== "undefined" ? window.location.origin : ""
        }
      });
      if (loginError) throw loginError;
    } catch (err) {
      console.error("Error OAuth:", err.message);
    }
  };

  // Ocultar indicador visual en scroll
  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 100) {
        setShowScrollIndicator(false);
      } else {
        setShowScrollIndicator(true);
      }
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Bloquear scroll de la página al abrir modal
  useEffect(() => {
    if (selectedFanart) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [selectedFanart]);

  // Cerrar modal con tecla Escape
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setSelectedFanart(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Verificar si el usuario actual ya tiene un comentario registrado en esta tarjeta
  const userComment = currentUser ? comments.find(c => c.user_id === currentUser.id) : null;

  return (
    <div className="relative w-full overflow-hidden">
      
      {/* Luces de Fondo (Glow Effect) */}
      <div className="absolute top-0 left-1/4 -z-10 h-[500px] w-[500px] rounded-full bg-purple-600/10 blur-[120px]" />
      <div className="absolute top-80 right-1/4 -z-10 h-[450px] w-[450px] rounded-full bg-pink-600/10 blur-[120px]" />
      <div className="absolute bottom-20 left-1/3 -z-10 h-[550px] w-[550px] rounded-full bg-indigo-600/10 blur-[130px]" />

      {/* HERO SECTION (#inicio) */}
      <section
        id="inicio"
        className="relative flex min-h-[85vh] flex-col items-center justify-center px-4 py-20 text-center sm:px-6 lg:px-8"
      >
        <div className="inline-flex items-center gap-2 rounded-full border border-purple-500/30 bg-purple-950/30 px-4 py-1.5 text-xs font-semibold text-purple-300 backdrop-blur-md mb-8 animate-pulse">
          <Sparkles className="h-3.5 w-3.5" />
          <span>¡Galería de la Comunidad Activa!</span>
        </div>

        <h1 className="max-w-4xl text-4xl font-extrabold tracking-tight text-white sm:text-6xl lg:text-7xl">
          El rincón del arte de{" "}
          <span className="bg-gradient-to-r from-purple-400 via-fuchsia-500 to-pink-500 bg-clip-text text-transparent drop-shadow-sm">
            nuestra Comunidad
          </span>
        </h1>

        <p className="mt-6 max-w-2xl text-base text-slate-400 sm:text-lg md:text-xl">
          Explora la increíble galería de ilustraciones y fanarts dibujados por
          los miembros de nuestro servidor. Cada obra es capturada directamente
          desde Discord y expuesta aquí para celebrar tu creatividad.
        </p>

        <div className="mt-10 flex flex-col gap-4 sm:flex-row sm:justify-center">
          <a
            href="#galeria"
            className="flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-purple-600 to-pink-600 px-8 py-4 text-base font-semibold text-white shadow-lg shadow-purple-600/30 hover:from-purple-500 hover:to-pink-500 hover:shadow-purple-500/40 hover:-translate-y-0.5 transition-all duration-300"
          >
            <Compass className="h-5 w-5" />
            Explorar Galería
          </a>
          <a
            href="https://discord.gg/9XuXCCGxGp"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 rounded-full border border-white/10 bg-white/5 px-8 py-4 text-base font-semibold text-slate-200 backdrop-blur-md hover:bg-white/10 hover:text-white hover:-translate-y-0.5 transition-all duration-300"
          >
            <MessageSquare className="h-5 w-5 text-indigo-400" />
            Enviar mi Fanart
          </a>
        </div>

        {/* Indicador visual Gamer inferior */}
        <div className={`absolute bottom-4 animate-bounce text-slate-500 transition-opacity duration-300 ${showScrollIndicator ? "opacity-100" : "opacity-0 pointer-events-none"}`}>
          <span className="text-xs font-semibold uppercase tracking-widest block mb-2">Deslizar</span>
          <div className="h-8 w-5 rounded-full border-2 border-slate-700 mx-auto flex justify-center pt-1.5">
            <div className="h-1.5 w-1.5 rounded-full bg-purple-500 animate-scroll" />
          </div>
        </div>
      </section>

      {/* SECCIÓN GALERÍA (#galeria) */}
      <section
        id="galeria"
        className="mx-auto max-w-7xl px-4 py-24 sm:px-6 lg:px-8 border-t border-white/5"
      >
        <div className="mb-12 text-center sm:text-left">
          <div className="flex items-center justify-center sm:justify-start gap-2 mb-2">
            <Heart className="h-5 w-5 text-pink-500 fill-pink-500" />
            <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Galería de Fanarts
            </h2>
          </div>
          <p className="text-slate-400 text-sm sm:text-base">
            Obras de arte digitales y tradicionales subidas por nuestra comunidad gamer y creativa.
          </p>
        </div>

        {/* Estado de Carga (Skeleton Loader) */}
        {loading && (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {[...Array(8)].map((_, i) => (
              <div
                key={i}
                className="overflow-hidden rounded-2xl border border-white/5 bg-slate-900/20 p-1 animate-pulse"
              >
                <div className="aspect-square w-full rounded-xl bg-slate-800" />
                <div className="p-4 flex justify-between items-center">
                  <div className="h-4 w-32 rounded bg-slate-800" />
                  <div className="flex gap-1.5">
                    <div className="h-7 w-7 rounded-full bg-slate-800" />
                    <div className="h-7 w-7 rounded-full bg-slate-800" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Estado de Error de Conexión */}
        {!loading && error && (
          <div className="mx-auto max-w-lg rounded-2xl border border-red-500/20 bg-red-950/20 p-6 text-center backdrop-blur-md">
            <AlertCircle className="mx-auto h-12 w-12 text-red-400 mb-4" />
            <h3 className="text-lg font-bold text-white mb-2">Conexión interrumpida</h3>
            <p className="text-sm text-red-300/80 mb-6">{error}</p>
            <button
              onClick={() => fetchFanarts()}
              className="inline-flex items-center gap-2 rounded-full bg-red-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-red-500 transition-colors"
            >
              <RefreshCw className="h-4 w-4" />
              Reintentar Conexión
            </button>
          </div>
        )}

        {/* Estado Vacío (Arreglo vacío) */}
        {!loading && !error && fanarts.length === 0 && (
          <div className="mx-auto max-w-md rounded-2xl border border-white/5 bg-slate-900/30 p-8 text-center backdrop-blur-md">
            <ImageIcon className="mx-auto h-16 w-16 text-slate-600 mb-4" />
            <h3 className="text-lg font-bold text-white mb-2">Aún no hay obras en la galería</h3>
            <p className="text-sm text-slate-400 mb-6">
              El bot de Discord aún no ha recolectado ningún fanart de los canales de arte. ¡Sé el primero en compartir el tuyo!
            </p>
            <a
              href="https://discord.gg/9XuXCCGxGp"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500 transition-colors"
            >
              <MessageSquare className="h-4 w-4" />
              Enviar Fanart en Discord
            </a>
          </div>
        )}

        {/* Visualización de la Grilla de Fanarts */}
        {!loading && !error && fanarts.length > 0 && (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {fanarts.map((fanart) => (
              <FanartCard
                key={fanart.id}
                fanart={fanart}
                onOpenModal={() => handleOpenModal(fanart)}
                onLikeToggle={() => handleLikeToggle(fanart)}
              />
            ))}
          </div>
        )}
      </section>

      {/* Modal Flotante (Popup de Detalle) */}
      {selectedFanart && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-md p-4 md:p-6"
          onClick={() => setSelectedFanart(null)}
        >
          {/* Contenedor del Modal */}
          <div
            className="relative w-full max-w-5xl rounded-3xl border border-white/10 bg-slate-950 overflow-hidden shadow-2xl shadow-purple-500/20 flex flex-col md:flex-row transition-all duration-300 max-h-[95vh] md:max-h-[85vh]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Botón de cerrar (esquina superior) */}
            <button
              onClick={() => setSelectedFanart(null)}
              className="absolute top-4 right-4 z-10 rounded-full bg-slate-900/80 p-2 text-slate-400 hover:bg-slate-800 hover:text-white transition-all border border-white/5"
            >
              <X className="h-5 w-5" />
            </button>

            {/* Lado Izquierdo: Imagen */}
            <div className="w-full md:w-[55%] bg-black flex items-center justify-center p-2 relative h-[35vh] md:h-auto min-h-[250px]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={selectedFanart.image_url}
                alt={`Fanart por ${selectedFanart.author_name || selectedFanart.discord_user}`}
                className="max-h-full max-w-full object-contain rounded-lg"
              />
              
              {/* Like flotante en la imagen */}
              <button
                onClick={() => handleLikeToggle(selectedFanart)}
                className="absolute bottom-4 right-4 flex items-center gap-1.5 rounded-full bg-slate-900/90 border border-white/10 px-3 py-1.5 text-slate-300 hover:text-pink-500 backdrop-blur-sm transition-all shadow-lg"
              >
                <Heart className={`h-4 w-4 ${selectedFanart.user_has_liked ? 'text-pink-500 fill-pink-500' : 'text-slate-400'}`} />
                <span className="text-xs font-bold">{selectedFanart.likes_count}</span>
              </button>
            </div>

            {/* Lado Derecho: Detalles e Interacciones */}
            <div className="w-full md:w-[45%] flex flex-col justify-between overflow-y-auto bg-slate-900/20 border-t md:border-t-0 md:border-l border-white/5 h-[60vh] md:h-auto">
              
              {/* Seccion Info Superior */}
              <div className="p-6 md:p-8 flex flex-col gap-6">
                <div>
                  <h3 className="text-xl font-bold text-white bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent inline-block">
                    Detalles de la Obra
                  </h3>
                  <div className="h-[2px] w-12 bg-purple-500 mt-1" />
                </div>

                {/* Autor */}
                <div className="flex flex-col gap-1">
                  <span className="text-xs uppercase tracking-wider text-slate-500 font-bold">Autor</span>
                  <div className="flex items-center gap-2">
                    <User className="h-5 w-5 text-purple-400" />
                    <span className="text-base font-bold text-slate-200">
                      {selectedFanart.author_name ? selectedFanart.author_name.trim() : selectedFanart.discord_user}
                    </span>
                    {!selectedFanart.author_name && (
                      <span className="text-[10px] rounded-full bg-indigo-500/20 px-2.5 py-0.5 text-indigo-300 font-semibold border border-indigo-500/30">
                        Discord
                      </span>
                    )}
                  </div>
                </div>

                {/* Fecha y hora */}
                <div className="flex flex-col gap-1">
                  <span className="text-xs uppercase tracking-wider text-slate-500 font-bold">Fecha de subida</span>
                  <div className="flex items-center gap-2">
                    <Calendar className="h-5 w-5 text-pink-400" />
                    <span className="text-sm font-medium text-slate-300">
                      {new Date(selectedFanart.created_at).toLocaleString("es-ES", {
                        day: "2-digit",
                        month: "long",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                        hour12: true
                      })}
                    </span>
                  </div>
                </div>

                {/* Redes Sociales del Artista */}
                {(selectedFanart.instagram || selectedFanart.twitter_x) && (
                  <div className="flex flex-col gap-2">
                    <span className="text-xs uppercase tracking-wider text-slate-500 font-bold">Redes del Artista</span>
                    <div className="flex items-center gap-3">
                      {selectedFanart.instagram && (
                        <a
                          href={selectedFanart.instagram.startsWith('http') ? selectedFanart.instagram : `https://instagram.com/${selectedFanart.instagram.replace('@', '').trim()}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-2 text-slate-300 hover:text-white rounded-lg bg-slate-900/50 hover:bg-slate-900 px-3 py-1.5 border border-white/5 transition-all text-xs font-semibold"
                        >
                          <InstagramIcon className="text-pink-500 h-4 w-4" />
                          <span>Instagram</span>
                        </a>
                      )}
                      {selectedFanart.twitter_x && (
                        <a
                          href={selectedFanart.twitter_x.startsWith('http') ? selectedFanart.twitter_x : `https://x.com/${selectedFanart.twitter_x.replace('@', '').trim()}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-2 text-slate-300 hover:text-white rounded-lg bg-slate-900/50 hover:bg-slate-900 px-3 py-1.5 border border-white/5 transition-all text-xs font-semibold"
                        >
                          <TwitterIcon className="text-sky-400 h-4 w-4" />
                          <span>Twitter/X</span>
                        </a>
                      )}
                    </div>
                  </div>
                )}

                {/* SECCIÓN COMENTARIOS */}
                <div className="border-t border-white/5 pt-6">
                  <span className="text-xs uppercase tracking-wider text-slate-500 font-bold block mb-3">Comentarios</span>
                  
                  {commentLoading ? (
                    <div className="space-y-3">
                      <div className="h-12 w-full rounded bg-slate-800/40 animate-pulse" />
                      <div className="h-12 w-full rounded bg-slate-800/40 animate-pulse" />
                    </div>
                  ) : comments.length === 0 ? (
                    <p className="text-xs italic text-slate-500 py-2">Aún no hay comentarios. ¡Sé el primero!</p>
                  ) : (
                    <div className="space-y-4 max-h-[220px] overflow-y-auto pr-2 custom-scrollbar">
                      {comments.map((comment) => (
                        <div key={comment.id} className="flex gap-3 bg-slate-900/30 rounded-xl p-3 border border-white/5">
                          {/* Avatar del comentario */}
                          {comment.profiles?.avatar_url ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={comment.profiles.avatar_url}
                              alt={comment.profiles.username}
                              className="h-8 w-8 rounded-full border border-purple-500/30 object-cover shrink-0"
                            />
                          ) : (
                            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-purple-950 text-purple-300 border border-purple-500/30 shrink-0">
                              <User className="h-4 w-4" />
                            </div>
                          )}
                          <div className="flex flex-col gap-1 min-w-0 w-full">
                            <div className="flex justify-between items-center gap-2">
                              <span className="text-xs font-bold text-slate-200 truncate">
                                {comment.profiles?.username || 'Usuario de Discord'}
                              </span>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <span className="text-[10px] text-slate-500">
                                  {new Date(comment.created_at).toLocaleDateString()}
                                </span>
                                {currentUser?.id === comment.user_id && (
                                  <button
                                    onClick={() => handleDeleteComment(comment.id)}
                                    title="Eliminar mi comentario"
                                    className="text-slate-500 hover:text-red-400 p-0.5 transition-colors"
                                  >
                                    <Trash2 className="h-3 w-3" />
                                  </button>
                                )}
                              </div>
                            </div>
                            <p className="text-xs text-slate-400 break-words leading-relaxed whitespace-pre-line">
                              {comment.content}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Caja de Comentar inferior (Fija) */}
              <div className="p-6 md:p-8 bg-slate-950/60 border-t border-white/5 mt-auto">
                {!currentUser ? (
                  <div className="text-center py-2">
                    <p className="text-xs text-slate-400 mb-3">Inicia sesión con Discord para agregar tu comentario.</p>
                    <button
                      onClick={loginWithDiscord}
                      className="inline-flex items-center justify-center gap-2 rounded-full bg-indigo-600 hover:bg-indigo-500 px-5 py-2 text-xs font-bold text-white transition-all shadow-md w-full"
                    >
                      <MessageSquare className="h-3.5 w-3.5" />
                      Login con Discord
                    </button>
                  </div>
                ) : userComment ? (
                  /* El usuario ya tiene un comentario en esta tarjeta */
                  <div className="bg-purple-950/20 border border-purple-500/20 rounded-xl p-3.5 text-center">
                    <p className="text-xs text-purple-200 font-semibold mb-2">Ya has dejado tu comentario para este fanart.</p>
                    <button
                      onClick={() => handleDeleteComment(userComment.id)}
                      className="inline-flex items-center justify-center gap-1.5 text-[11px] font-bold text-red-400 hover:text-red-300 transition-colors"
                    >
                      <Trash2 className="h-3 w-3" />
                      Eliminar comentario para escribir otro
                    </button>
                  </div>
                ) : (
                  /* Formulario de Comentarios */
                  <form onSubmit={handleAddComment} className="flex gap-2">
                    <input
                      type="text"
                      value={newComment}
                      onChange={(e) => setNewComment(e.target.value)}
                      maxLength={180}
                      placeholder="Escribe tu único comentario para esta obra..."
                      required
                      disabled={submittingComment}
                      className="w-full text-xs bg-slate-900 text-slate-200 placeholder-slate-500 rounded-full px-4 py-3 border border-white/5 focus:outline-none focus:border-purple-500/50 focus:ring-1 focus:ring-purple-500/20 transition-all disabled:opacity-50"
                    />
                    <button
                      type="submit"
                      disabled={submittingComment || !newComment.trim()}
                      className="rounded-full bg-purple-600 hover:bg-purple-500 text-white p-3 shadow-lg shadow-purple-600/20 flex items-center justify-center shrink-0 transition-all disabled:opacity-50 disabled:hover:bg-purple-600"
                    >
                      {submittingComment ? (
                        <RefreshCw className="h-4 w-4 animate-spin" />
                      ) : (
                        <Send className="h-4 w-4" />
                      )}
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Footer minimalista */}
      <footer className="w-full border-t border-white/5 bg-slate-950 py-8 text-center text-xs text-slate-500">
        <p>© {new Date().getFullYear()} Creator Hub. Todos los derechos reservados. Diseñado para comunidades creativas.</p>
      </footer>
    </div>
  );
}
