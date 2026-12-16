/**
 * Utilitário para forçar atualização da Home
 */

export function forceRefreshHome() {
  
  // Método 1: Disparar evento personalizado
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('forceReloadHome', {
      detail: { 
        timestamp: Date.now(),
        source: 'forceRefresh'
      }
    }))
    
    // Método 2: Recarregar a página se necessário
    // window.location.reload()
  }
}

export function registerForceRefreshListener(callback: () => void) {
  if (typeof window === 'undefined') return () => {}
  
  const handler = (e: Event) => {
    callback()
  }
  
  window.addEventListener('forceReloadHome', handler)
  return () => window.removeEventListener('forceReloadHome', handler)
}
