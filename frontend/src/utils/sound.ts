// 🔔 GERADOR DE SOM DE NOTIFICAÇÃO - SEM ARQUIVO EXTERNO
export const playNotificationSound = () => {
  try {
    if (typeof window === 'undefined') return;
    
    // Cria o contexto de áudio
    const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
    const audioContext = new AudioContext();
    
    // Verifica se o contexto está suspenso (autoplay policy)
    if (audioContext.state === 'suspended') {
      audioContext.resume();
    }
    
    // ============================================
    // SINO DE NOTIFICAÇÃO (Estilo Facebook)
    // ============================================
    
    // Primeiro tom (principal)
    const osc1 = audioContext.createOscillator();
    const gain1 = audioContext.createGain();
    osc1.connect(gain1);
    gain1.connect(audioContext.destination);
    osc1.frequency.value = 880; // A5
    osc1.type = 'sine';
    gain1.gain.setValueAtTime(0.3, audioContext.currentTime);
    gain1.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.25);
    osc1.start(audioContext.currentTime);
    osc1.stop(audioContext.currentTime + 0.25);
    
    // Segundo tom (harmônico - mais agudo)
    setTimeout(() => {
      try {
        const osc2 = audioContext.createOscillator();
        const gain2 = audioContext.createGain();
        osc2.connect(gain2);
        gain2.connect(audioContext.destination);
        osc2.frequency.value = 1100; // C#6
        osc2.type = 'sine';
        gain2.gain.setValueAtTime(0.2, audioContext.currentTime);
        gain2.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.2);
        osc2.start(audioContext.currentTime);
        osc2.stop(audioContext.currentTime + 0.2);
      } catch (e) {}
    }, 80);
    
    // Terceiro tom (mais grave - para dar corpo)
    setTimeout(() => {
      try {
        const osc3 = audioContext.createOscillator();
        const gain3 = audioContext.createGain();
        osc3.connect(gain3);
        gain3.connect(audioContext.destination);
        osc3.frequency.value = 660; // E5
        osc3.type = 'sine';
        gain3.gain.setValueAtTime(0.15, audioContext.currentTime);
        gain3.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3);
        osc3.start(audioContext.currentTime);
        osc3.stop(audioContext.currentTime + 0.3);
      } catch (e) {}
    }, 40);
    
    console.log('🔔 Som de notificação tocado (Web Audio)');
  } catch (error) {
    console.log('🔇 Não foi possível tocar o som:', error);
  }
};

// Versão mais simples (beep único)
export const playSimpleBeep = () => {
  try {
    if (typeof window === 'undefined') return;
    
    const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
    const audioContext = new AudioContext();
    
    if (audioContext.state === 'suspended') {
      audioContext.resume();
    }
    
    const osc = audioContext.createOscillator();
    const gain = audioContext.createGain();
    osc.connect(gain);
    gain.connect(audioContext.destination);
    osc.frequency.value = 800;
    osc.type = 'sine';
    gain.gain.setValueAtTime(0.2, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.2);
    osc.start(audioContext.currentTime);
    osc.stop(audioContext.currentTime + 0.2);
  } catch (e) {}
};
