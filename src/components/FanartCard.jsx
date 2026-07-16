import { Palette, Heart } from 'lucide-react';

// Icono personalizado de Instagram en SVG
function InstagramIcon(props) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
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

// Icono personalizado de Twitter/X en SVG
function TwitterIcon(props) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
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

export default function FanartCard({ fanart, onOpenModal, onLikeToggle }) {
  const {
    image_url,
    author_name,
    instagram,
    twitter_x,
    discord_user,
    likes_count = 0,
    user_has_liked = false
  } = fanart;

  // Formatear enlaces a redes sociales si no tienen la URL completa
  const getInstagramUrl = (handle) => {
    if (!handle) return '#';
    if (handle.startsWith('http')) return handle;
    const cleanHandle = handle.replace('@', '').trim();
    return `https://instagram.com/${cleanHandle}`;
  };

  const getTwitterUrl = (handle) => {
    if (!handle) return '#';
    if (handle.startsWith('http')) return handle;
    const cleanHandle = handle.replace('@', '').trim();
    return `https://x.com/${cleanHandle}`;
  };

  // Nombre a mostrar, priorizando author_name, luego discord_user
  const displayName = author_name ? author_name.trim() : (discord_user ? discord_user.trim() : 'Artista de la Comunidad');

  return (
    <div
      onClick={onOpenModal}
      className="group cursor-pointer overflow-hidden rounded-2xl border border-white/5 bg-slate-900/40 backdrop-blur-sm transition-all duration-300 hover:scale-[1.02] hover:border-purple-500/30 hover:bg-slate-900/60 hover:shadow-xl hover:shadow-purple-500/10"
    >
      {/* Contenedor de la Imagen */}
      <div className="relative aspect-square overflow-hidden bg-slate-950">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={image_url}
          alt={`Fanart de ${displayName}`}
          className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
          loading="lazy"
        />
        {/* Overlay en Hover */}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/20 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
      </div>

      {/* Pie de foto / Metadata */}
      <div className="p-4">
        <div className="flex items-center justify-between gap-3">
          {/* Autor */}
          <div className="flex items-center gap-2 min-w-0">
            <Palette className="h-4 w-4 shrink-0 text-purple-400" />
            <span className="truncate text-sm font-semibold text-slate-200" title={displayName}>
              {displayName}
            </span>
          </div>

          {/* Interacciones y Redes */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Botón de Like */}
            <button
              onClick={(e) => {
                e.stopPropagation();
                onLikeToggle();
              }}
              title={user_has_liked ? "Quitar like" : "Dar like"}
              className="flex items-center gap-1.5 rounded-lg bg-slate-800/60 px-2 py-1 text-slate-400 hover:bg-slate-800 hover:text-pink-500 transition-all duration-200 border border-white/5"
            >
              <Heart className={`h-3.5 w-3.5 ${user_has_liked ? 'text-pink-500 fill-pink-500 animate-pulse' : 'text-slate-400'}`} />
              <span className="text-xs font-bold text-slate-300">{likes_count}</span>
            </button>

            {instagram && (
              <a
                href={getInstagramUrl(instagram)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                aria-label={`Instagram de ${displayName}`}
                className="rounded-lg bg-slate-800/80 p-1.5 text-slate-400 hover:bg-pink-600 hover:text-white transition-all duration-200 hover:scale-110"
              >
                <InstagramIcon className="h-3.5 w-3.5" />
              </a>
            )}
            {twitter_x && (
              <a
                href={getTwitterUrl(twitter_x)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                aria-label={`Twitter/X de ${displayName}`}
                className="rounded-lg bg-slate-800/80 p-1.5 text-slate-400 hover:bg-slate-700 hover:text-white transition-all duration-200 hover:scale-110"
              >
                <TwitterIcon className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}


