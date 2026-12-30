import { useState } from 'react'

// Gece modu <html> uzerindeki .dark class'i ile acilip kapaniyor. Ilk yuklemede
// class'i index.html'deki kucuk script koyuyor (sayfa once beyaz yanip sonra
// kararmasin diye), burasi sadece mevcut durumu okuyup degistiriyor.
export function useTheme() {
  const [isDark, setIsDark] = useState(() =>
    document.documentElement.classList.contains('dark'),
  )

  function toggleTheme() {
    const next = !isDark
    document.documentElement.classList.toggle('dark', next)
    localStorage.setItem('theme', next ? 'dark' : 'light')
    setIsDark(next)
  }

  return { isDark, toggleTheme }
}
