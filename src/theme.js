{
  const root = document.documentElement
  const key = 'storage-fieldnotes-theme'
  const device = matchMedia('(prefers-color-scheme: dark)')

  // Apply a saved override before the stylesheet loads to avoid a flash.
  try {
    const saved = localStorage.getItem(key)
    if (saved === 'light' || saved === 'dark') root.dataset.theme = saved
  } catch {
    // The device theme still works when storage is blocked.
  }

  document.addEventListener(
    'DOMContentLoaded',
    () => {
      const toggle = document.querySelector('#theme-toggle')
      const isDark = () =>
        root.dataset.theme ? root.dataset.theme === 'dark' : device.matches
      const update = () => toggle.setAttribute('aria-pressed', String(isDark()))

      toggle.addEventListener('click', () => {
        const theme = isDark() ? 'light' : 'dark'
        root.dataset.theme = theme
        update()
        try {
          localStorage.setItem(key, theme)
        } catch {
          // The current page can still switch themes without storage.
        }
      })
      device.addEventListener('change', update)
      update()
      toggle.hidden = false
    },
    { once: true }
  )
}
