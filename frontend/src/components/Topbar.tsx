import { lang, t, toggleLang } from '@/lib/i18n'
import type { FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Menu, Moon, Plus, Search, Sun } from 'lucide-react'
import { useTheme } from '@/lib/theme'

interface TopbarProps {
  onMenuClick: () => void
}

// Mockup'taki ust bar - Layout icinde Sidebar'in sagindaki icerigin en ustunde,
// tum korumali sayfalarda ayni.
export function Topbar({ onMenuClick }: TopbarProps) {
  const displayName = localStorage.getItem('displayName') ?? t('Kullanıcı')
  const location = useLocation()
  // Projeler sayfasinin kendi "+ Yeni Proje" butonu var - ikisi ayni anda
  // gorununce ayni islev iki kere gosteriliyordu, o yuzden orada gizliyoruz.
  const isProjectsPage = location.pathname === '/projects'
  const navigate = useNavigate()
  const { isDark, toggleTheme } = useTheme()
  const themeLabel = isDark ? t('Gündüz moduna geç') : t('Gece moduna geç')

  // Enter'a basinca Projeler sayfasina aranan metinle gidiyoruz. Gorev arama
  // yok: butun projelerin gorevlerini tek seferde veren bir endpoint yok.
  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const query = String(new FormData(event.currentTarget).get('q') ?? '').trim()
    if (!query) return
    event.currentTarget.reset()
    navigate(`/projects?q=${encodeURIComponent(query)}`)
  }

  return (
    <header className="flex items-center gap-3 border-b border-border bg-background/85 px-4 py-4 backdrop-blur md:gap-4 md:px-8">
      {/* Sidebar mobilde gizli oldugu icin acma butonu burada; md'den itibaren
          sidebar zaten gorunur, buton gereksiz. */}
      <button
        type="button"
        onClick={onMenuClick}
        title={t('Menüyü aç')}
        aria-label={t('Menüyü aç')}
        className="grid size-9 shrink-0 place-items-center rounded-lg text-foreground/70 hover:bg-muted md:hidden"
      >
        <Menu className="size-5" />
      </button>

      {/* Projeler sayfasinin kendi arama kutusu var, orada gizliyoruz. Dar
          ekranda da yer kaplamasin diye gorunmuyor. */}
      {!isProjectsPage && (
        <form
          role="search"
          onSubmit={handleSearch}
          className="hidden max-w-md flex-1 items-center gap-2 rounded-xl bg-muted px-3.5 py-2.5 text-[13px] text-faint focus-within:ring-2 focus-within:ring-primary/30 sm:flex"
        >
          <Search className="size-[15px] shrink-0" />
          <input
            type="search"
            name="q"
            placeholder={t('Proje veya teknoloji ara...')}
            aria-label={t('Proje veya teknoloji ara')}
            className="w-full bg-transparent text-foreground outline-none placeholder:text-faint"
          />
        </form>
      )}

      <div className="ml-auto flex items-center gap-3">
        {/* ?new=1 - ProjectListPage bu parametreyi gorunce "yeni proje"
            modalini otomatik aciyor. */}
        {!isProjectsPage && (
          <Link
            to="/projects?new=1"
            className="flex items-center gap-1.5 rounded-xl bg-primary px-3 py-2.5 text-[13px] font-bold text-primary-foreground shadow-sm hover:bg-primary/90 sm:px-4"
          >
            <Plus className="size-[15px]" />
            <span className="hidden sm:inline">{t('Yeni Proje')}</span>
          </Link>
        )}

        {/* Dugmede gecilecek dilin kisaltmasi yaziyor. */}
        <button
          type="button"
          onClick={toggleLang}
          title={lang === 'tr' ? 'Switch to English' : 'Türkçeye geç'}
          aria-label={lang === 'tr' ? 'Switch to English' : 'Türkçeye geç'}
          className="grid h-[34px] min-w-[34px] place-items-center rounded-lg text-[12px] font-bold text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          {lang === 'tr' ? 'EN' : 'TR'}
        </button>

        <button
          type="button"
          onClick={toggleTheme}
          title={themeLabel}
          aria-label={themeLabel}
          className="grid size-[34px] place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          {isDark ? <Sun className="size-[18px]" /> : <Moon className="size-[18px]" />}
        </button>

        <div className="grid size-[34px] place-items-center rounded-full bg-gradient-to-br from-primary to-primary/70 text-[13px] font-bold text-primary-foreground">
          {displayName.slice(0, 2).toUpperCase()}
        </div>
      </div>
    </header>
  )
}
