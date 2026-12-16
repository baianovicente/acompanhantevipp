// ⚠️ POLLING MANAGER COM POLLING DESATIVADO
// O sistema agora usa carregamento único. Este arquivo mantém compatibilidade
// mas NÃO executa polling em loop.

type PollingCallback = () => Promise<void>;

class PollingManager {
  private static instance: PollingManager;
  private intervals: Map<string, NodeJS.Timeout> = new Map();
  private isRunning: boolean = false;
  private callbacks: Map<string, PollingCallback> = new Map();
  private activePages: Set<string> = new Set();
  
  // ✅ CONTROLE PARA EVITAR POLLING
  private isPollingEnabled: boolean = false;
  private hasWarned: boolean = false;

  private constructor() {
    // ⚠️ AVISO ÚNICO SOBRE POLLING DESATIVADO
    if (!this.hasWarned) {
      this.hasWarned = true;
      console.warn(
        '%c⚠️ POLLING DESATIVADO NO PollingManager',
        'background: #ff0000; color: #ffffff; font-size: 14px; font-weight: bold; padding: 8px; border-radius: 4px;'
      );
      console.warn(
        'O sistema agora usa carregamento único de dados.\n' +
        'Para atualizações em tempo real, considere implementar WebSockets ou SSE.\n' +
        'Todos os setInterval foram substituídos por carregamento único.'
      );
    }
  }

  static getInstance(): PollingManager {
    if (!PollingManager.instance) {
      PollingManager.instance = new PollingManager();
    }
    return PollingManager.instance;
  }

  /**
   * ✅ REGISTRA UMA PÁGINA - MAS NÃO CRIA POLLING
   * Apenas armazena a referência e executa o callback UMA VEZ
   */
  register(pageId: string, callback: PollingCallback, interval: number = 30000): void {
    console.log(`📝 [PollingManager] Registrando página: ${pageId} (POLLING DESATIVADO)`);
    
    // Armazena o callback
    this.callbacks.set(pageId, callback);
    this.activePages.add(pageId);
    
    // ✅ EXECUTA O CALLBACK UMA ÚNICA VEZ (não em loop)
    console.log(`🔵 [PollingManager] Executando callback UMA VEZ para ${pageId}`);
    callback().catch((error) => {
      console.error(`❌ [PollingManager] Erro no callback único para ${pageId}:`, error);
    });
    
    // ⚠️ NÃO CRIA setInterval - POLLING DESATIVADO
    console.log(`⏭️ [PollingManager] Polling NÃO iniciado para ${pageId} (desativado)`);
    
    // Apenas para compatibilidade, cria um intervalo que NÃO faz nada
    const dummyInterval = setInterval(() => {
      // Não faz nada - apenas mantém compatibilidade
      // Este intervalo é limpo no unregister
    }, interval);
    
    this.intervals.set(pageId, dummyInterval);
  }

  /**
   * ✅ DESREGISTRA UMA PÁGINA
   */
  unregister(pageId: string): void {
    console.log(`🗑️ [PollingManager] Desregistrando página: ${pageId}`);
    
    this.activePages.delete(pageId);
    this.callbacks.delete(pageId);
    
    const intervalId = this.intervals.get(pageId);
    if (intervalId) {
      clearInterval(intervalId);
      this.intervals.delete(pageId);
      console.log(`✅ [PollingManager] Intervalo removido para ${pageId}`);
    }
  }

  /**
   * ✅ VERIFICA SE UMA PÁGINA ESTÁ REGISTRADA
   */
  isRegistered(pageId: string): boolean {
    return this.activePages.has(pageId);
  }

  /**
   * ✅ PARA TODOS OS POLLINGS
   */
  stopAll(): void {
    console.log('⏹️ [PollingManager] Parando todos os intervalos');
    this.intervals.forEach((intervalId) => {
      clearInterval(intervalId);
    });
    this.intervals.clear();
    this.activePages.clear();
    this.callbacks.clear();
    console.log('✅ [PollingManager] Todos os intervalos parados');
  }

  /**
   * ✅ EXECUTA UM CALLBACK MANUALMENTE (útil para atualizações manuais)
   */
  async executeOnce(pageId: string): Promise<void> {
    const callback = this.callbacks.get(pageId);
    if (callback) {
      console.log(`🔄 [PollingManager] Executando callback manual para ${pageId}`);
      await callback();
    } else {
      console.warn(`⚠️ [PollingManager] Nenhum callback encontrado para ${pageId}`);
    }
  }

  /**
   * ✅ OBTÉM STATUS ATUAL
   */
  getStatus(): { activePages: string[]; intervals: number; pollingEnabled: boolean } {
    return {
      activePages: Array.from(this.activePages),
      intervals: this.intervals.size,
      pollingEnabled: this.isPollingEnabled
    };
  }

  /**
   * ✅ HABILITA/DESABILITA POLLING (mantido para compatibilidade)
   */
  setPollingEnabled(enabled: boolean): void {
    this.isPollingEnabled = enabled;
    console.log(`🔧 [PollingManager] Polling ${enabled ? 'HABILITADO' : 'DESATIVADO'}`);
    
    if (!enabled) {
      // Se desabilitado, para todos os pollings ativos
      this.stopAll();
    }
  }

  /**
   * ✅ LIMPA TODOS OS DADOS
   */
  clearAll(): void {
    console.log('🧹 [PollingManager] Limpando todos os dados');
    this.stopAll();
    this.callbacks.clear();
    this.activePages.clear();
  }
}

// ✅ CLEANUP AUTOMÁTICO
if (typeof window !== 'undefined') {
  window.addEventListener('beforeunload', () => {
    const manager = PollingManager.getInstance();
    manager.stopAll();
  });

  // ✅ EXPORTA PARA DEBUG
  (window as any).__pollingManager = PollingManager.getInstance();
}

export default PollingManager;

// ✅ HOOK PARA USAR O POLLING MANAGER
import { useEffect, useRef } from 'react';

export function usePollingManager(pageId: string, callback?: PollingCallback, interval?: number) {
  const manager = PollingManager.getInstance();
  const hasRegistered = useRef(false);

  useEffect(() => {
    // ✅ REGISTRA APENAS UMA VEZ
    if (!hasRegistered.current && callback) {
      hasRegistered.current = true;
      console.log(`🔵 [usePollingManager] Registrando página: ${pageId}`);
      manager.register(pageId, callback, interval || 30000);
    }

    // ✅ CLEANUP
    return () => {
      if (hasRegistered.current) {
        console.log(`🔴 [usePollingManager] Desregistrando página: ${pageId}`);
        manager.unregister(pageId);
      }
    };
  }, [pageId, callback, interval, manager]);

  // ✅ RETORNA FUNÇÕES ÚTEIS
  return {
    refresh: () => manager.executeOnce(pageId),
    isRegistered: manager.isRegistered(pageId),
    status: manager.getStatus(),
    stopPolling: () => manager.unregister(pageId),
  };
}

// ✅ EXPORTA INSTÂNCIA SINGLETON
export const pollingManager = PollingManager.getInstance();