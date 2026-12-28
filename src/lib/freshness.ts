const RELOADED = 'loterias-recarregado'

/**
 * Browsers may keep the published page for ten minutes, and an installed app can stay open for days.
 * Compares the running script with the published one and reloads when they differ.
 */
export async function loadLatestVersion(): Promise<void> {
  const running = document.querySelector<HTMLScriptElement>('script[type="module"][src]')?.src
  if (!running) return
  try {
    const response = await fetch(import.meta.env.BASE_URL, { cache: 'no-store' })
    if (!response.ok) return
    const published = (await response.text()).match(/src="([^"]*\/assets\/[^"]+\.js)"/)?.[1]
    if (!published || new URL(published, window.location.href).href === running) return
    // Once per version, so a page that insists on being old never reloads in a loop.
    if (sessionStorage.getItem(RELOADED) === published) return
    sessionStorage.setItem(RELOADED, published)
    window.location.reload()
  } catch {
    // Offline: the saved version keeps working.
  }
}
