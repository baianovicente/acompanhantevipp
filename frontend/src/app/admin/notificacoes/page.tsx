'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  FiArrowLeft, FiSend, FiBell, FiClock, 
  FiCheck, FiX, FiUsers
} from 'react-icons/fi';

export default function AdminNotificacoesPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [showSendModal, setShowSendModal] = useState(false);
  const [notificationData, setNotificationData] = useState({
    title: '',
    message: '',
    type: 'info',
    link: '',
  });
  const [sending, setSending] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Verificar se está logado
    const token = localStorage.getItem('token') || localStorage.getItem('adminToken');
    if (!token) {
      router.push('/admin/login');
      return;
    }
    setLoading(false);
  }, [router]);

  const handleSendNotification = async () => {
    try {
      setSending(true);
      setError(null);
      setSuccess(null);

      const token = localStorage.getItem('token') || localStorage.getItem('adminToken');
      
      const response = await fetch('https://acompanhantevipp.com/api/notifications/admin/send-test', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          targetUserId: 'all',
          title: notificationData.title,
          message: notificationData.message,
          type: notificationData.type,
          link: notificationData.link || null
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Erro ao enviar notificação');
      }

      setSuccess('✅ Notificação enviada com sucesso para todos os usuários!');
      setShowSendModal(false);
      setNotificationData({
        title: '',
        message: '',
        type: 'info',
        link: '',
      });
    } catch (error: any) {
      setError(error.message || 'Erro ao enviar notificação');
    } finally {
      setSending(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-dark flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gold mx-auto"></div>
          <p className="mt-4 text-gray-400">Carregando...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-dark">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-4">
            <button
              onClick={() => router.push('/admin/dashboard')}
              className="p-2 bg-dark-light/50 rounded-xl hover:bg-dark-light transition-colors border border-white/5 group"
            >
              <FiArrowLeft className="w-5 h-5 text-gray-400 group-hover:text-gold transition-colors" />
            </button>
            <div>
              <h1 className="text-2xl font-bold text-white">Gerenciar Notificações</h1>
              <p className="text-sm text-gray-400">Envie notificações para todos os usuários</p>
            </div>
          </div>
          <button
            onClick={() => setShowSendModal(true)}
            className="px-4 py-2 bg-gold text-dark rounded-xl hover:bg-yellow-400 transition-all flex items-center gap-2 font-medium"
          >
            <FiSend className="w-4 h-4" />
            Enviar Notificação
          </button>
        </div>

        {/* Cards informativos */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          <div className="bg-dark-light/50 rounded-xl p-6 border border-white/5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-400">Status do Sistema</p>
                <p className="text-2xl font-bold text-green-400">✅ Ativo</p>
              </div>
              <div className="p-3 rounded-xl bg-green-500/20">
                <FiBell className="w-5 h-5 text-green-400" />
              </div>
            </div>
          </div>
          <div className="bg-dark-light/50 rounded-xl p-6 border border-white/5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-400">Destinatários</p>
                <p className="text-2xl font-bold text-purple-400">👥 Todos</p>
              </div>
              <div className="p-3 rounded-xl bg-purple-500/20">
                <FiUsers className="w-5 h-5 text-purple-400" />
              </div>
            </div>
          </div>
          <div className="bg-dark-light/50 rounded-xl p-6 border border-white/5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-400">Envio</p>
                <p className="text-2xl font-bold text-blue-400">📨 Ilimitado</p>
              </div>
              <div className="p-3 rounded-xl bg-blue-500/20">
                <FiSend className="w-5 h-5 text-blue-400" />
              </div>
            </div>
          </div>
        </div>

        {/* Informações */}
        <div className="bg-dark-light/50 rounded-xl p-6 border border-white/5">
          <h3 className="text-white font-medium mb-4">📋 Como funciona</h3>
          <ul className="text-sm text-gray-400 space-y-2">
            <li>• As notificações são enviadas para <strong>TODOS</strong> os usuários ativos</li>
            <li>• Aparecem no sino (🔔) no canto superior direito</li>
            <li>• Os usuários podem ver todas as notificações em /notificacoes</li>
            <li>• Você pode adicionar um link para direcionar o usuário</li>
          </ul>
        </div>

        {/* Modal de Envio */}
        <AnimatePresence>
          {showSendModal && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
              onClick={() => setShowSendModal(false)}
            >
              <motion.div
                initial={{ scale: 0.9, y: 20 }}
                animate={{ scale: 1, y: 0 }}
                exit={{ scale: 0.9, y: 20 }}
                className="bg-dark-light rounded-2xl p-6 max-w-2xl w-full border border-white/10 max-h-[90vh] overflow-y-auto"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-xl font-bold text-white flex items-center gap-2">
                    <FiSend className="text-gold" />
                    Enviar Notificação
                  </h2>
                  <button
                    onClick={() => setShowSendModal(false)}
                    className="p-2 hover:bg-white/10 rounded-lg transition-colors"
                  >
                    <FiX className="w-5 h-5 text-gray-400" />
                  </button>
                </div>

                {error && (
                  <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-3 rounded-lg mb-4 text-sm">
                    ❌ {error}
                  </div>
                )}

                {success && (
                  <div className="bg-green-500/10 border border-green-500/20 text-green-400 p-3 rounded-lg mb-4 text-sm">
                    {success}
                  </div>
                )}

                <div className="space-y-4">
                  <div>
                    <label className="text-sm text-gray-400 block mb-1">Título *</label>
                    <input
                      type="text"
                      value={notificationData.title}
                      onChange={(e) => setNotificationData({...notificationData, title: e.target.value})}
                      className="w-full bg-dark border border-white/10 rounded-lg px-4 py-2 text-white focus:border-gold focus:outline-none transition-colors"
                      placeholder="Ex: Nova funcionalidade disponível!"
                    />
                  </div>

                  <div>
                    <label className="text-sm text-gray-400 block mb-1">Mensagem *</label>
                    <textarea
                      value={notificationData.message}
                      onChange={(e) => setNotificationData({...notificationData, message: e.target.value})}
                      className="w-full bg-dark border border-white/10 rounded-lg px-4 py-2 text-white focus:border-gold focus:outline-none transition-colors resize-none"
                      rows={4}
                      placeholder="Digite a mensagem da notificação..."
                    />
                  </div>

                  <div>
                    <label className="text-sm text-gray-400 block mb-1">Tipo</label>
                    <select
                      value={notificationData.type}
                      onChange={(e) => setNotificationData({...notificationData, type: e.target.value})}
                      className="w-full bg-dark border border-white/10 rounded-lg px-4 py-2 text-white focus:border-gold focus:outline-none transition-colors"
                    >
                      <option value="info">ℹ️ Informação</option>
                      <option value="welcome">👋 Boas-vindas</option>
                      <option value="referral">👤 Indicação</option>
                      <option value="goal">🏆 Meta</option>
                      <option value="bonus">💰 Bônus</option>
                      <option value="test">🔔 Teste</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-sm text-gray-400 block mb-1">Link (opcional)</label>
                    <input
                      type="text"
                      value={notificationData.link}
                      onChange={(e) => setNotificationData({...notificationData, link: e.target.value})}
                      className="w-full bg-dark border border-white/10 rounded-lg px-4 py-2 text-white focus:border-gold focus:outline-none transition-colors"
                      placeholder="/dashboard/indicacoes"
                    />
                  </div>

                  <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-3">
                    <p className="text-sm text-blue-400">
                      📨 A notificação será enviada para <strong>TODOS</strong> os usuários ativos.
                    </p>
                  </div>

                  <button
                    onClick={handleSendNotification}
                    disabled={sending || !notificationData.title || !notificationData.message}
                    className={`w-full py-3 rounded-xl font-medium transition-all flex items-center justify-center gap-2 ${
                      sending || !notificationData.title || !notificationData.message
                        ? 'bg-gray-600 text-gray-400 cursor-not-allowed'
                        : 'bg-gold text-dark hover:bg-yellow-400'
                    }`}
                  >
                    {sending ? (
                      <>
                        <div className="animate-spin rounded-full h-5 w-5 border-2 border-dark border-t-transparent"></div>
                        Enviando...
                      </>
                    ) : (
                      <>
                        <FiSend className="w-4 h-4" />
                        Enviar Notificação
                      </>
                    )}
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}