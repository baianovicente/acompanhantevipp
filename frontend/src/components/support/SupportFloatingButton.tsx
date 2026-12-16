'use client';

import { useState } from 'react';
import { FiMessageCircle, FiX, FiMail, FiPhone, FiHelpCircle, FiSend } from 'react-icons/fi';
import { useRouter } from 'next/navigation';

export default function SupportFloatingButton() {
  const [isOpen, setIsOpen] = useState(false);
  const [showTicketForm, setShowTicketForm] = useState(false);
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleOpenTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !message.trim()) return;

    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        router.push('/login');
        return;
      }

      const response = await fetch('/api/support/tickets', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          subject: subject.trim(),
          category: 'geral',
          message: message.trim(),
          priority: 'medium'
        })
      });

      if (response.ok) {
        setIsOpen(false);
        setShowTicketForm(false);
        setSubject('');
        setMessage('');
        router.push('/dashboard/support');
      } else {
        alert('Erro ao abrir ticket. Tente novamente.');
      }
    } catch (error) {
      console.error('Erro:', error);
      alert('Erro ao abrir ticket. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  const faqs = [
    { question: 'Como funciona o site?', link: '/help' },
    { question: 'Como contratar uma acompanhante?', link: '/help#contratar' },
    { question: 'Como me cadastrar?', link: '/help#cadastrar' },
    { question: 'Formas de pagamento', link: '/help#pagamento' },
  ];

  return (
    <>
      {/* Botão Flutuante */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="fixed bottom-6 right-6 z-50 p-4 bg-gradient-to-r from-gold to-yellow-500 text-dark rounded-full shadow-2xl hover:scale-110 transition-all duration-300 flex items-center justify-center"
        style={{ width: '60px', height: '60px' }}
      >
        {isOpen ? (
          <FiX size={28} className="text-dark" />
        ) : (
          <FiMessageCircle size={28} className="text-dark" />
        )}
      </button>

      {/* Modal */}
      {isOpen && (
        <div className="fixed bottom-24 right-6 z-50 w-96 max-w-[calc(100vw-2rem)]">
          <div className="bg-dark border border-gold/20 rounded-2xl shadow-2xl overflow-hidden">
            {/* Header */}
            <div className="bg-gradient-to-r from-gold/20 to-yellow-500/20 p-4 border-b border-gold/10">
              <h3 className="text-white font-bold text-lg flex items-center gap-2">
                <FiHelpCircle className="text-gold" />
                Como posso ajudar?
              </h3>
              <p className="text-gray-400 text-sm">Estamos aqui para você! 💛</p>
            </div>

            {/* Content */}
            <div className="p-4 max-h-[60vh] overflow-y-auto">
              {/* Contato Direto */}
              <div className="mb-4">
                <h4 className="text-gray-300 text-sm font-medium mb-2">📞 Contato Direto</h4>
                <div className="space-y-2">
                  <a
                    href="https://wa.me/5592999999999"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-3 p-2 bg-green-500/10 hover:bg-green-500/20 rounded-lg transition-colors"
                  >
                    <FiPhone className="text-green-400" />
                    <span className="text-white text-sm">WhatsApp: (92) 99999-9999</span>
                  </a>
                  <a
                    href="mailto:suporte@acompanhantevipp.com"
                    className="flex items-center gap-3 p-2 bg-blue-500/10 hover:bg-blue-500/20 rounded-lg transition-colors"
                  >
                    <FiMail className="text-blue-400" />
                    <span className="text-white text-sm">suporte@acompanhantevipp.com</span>
                  </a>
                </div>
              </div>

              <div className="border-t border-gold/10 my-4" />

              {/* Abrir Ticket */}
              <div className="mb-4">
                <button
                  onClick={() => setShowTicketForm(!showTicketForm)}
                  className="w-full text-left text-gold font-medium text-sm hover:text-yellow-400 transition-colors"
                >
                  {showTicketForm ? '📋 Fechar formulário' : '📋 Abrir Ticket (Recomendado)'}
                </button>

                {showTicketForm && (
                  <form onSubmit={handleOpenTicket} className="mt-3 space-y-3">
                    <input
                      type="text"
                      placeholder="Assunto do ticket..."
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      className="w-full px-3 py-2 bg-dark/50 border border-gold/20 rounded-lg text-white placeholder-gray-400 focus:border-gold focus:outline-none text-sm"
                      required
                    />
                    <textarea
                      placeholder="Descreva seu problema..."
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      rows={3}
                      className="w-full px-3 py-2 bg-dark/50 border border-gold/20 rounded-lg text-white placeholder-gray-400 focus:border-gold focus:outline-none text-sm resize-none"
                      required
                    />
                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full py-2 bg-gold text-dark font-medium rounded-lg hover:bg-yellow-400 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                    >
                      {loading ? (
                        <>
                          <div className="w-4 h-4 border-2 border-dark border-t-transparent rounded-full animate-spin" />
                          Enviando...
                        </>
                      ) : (
                        <>
                          <FiSend size={16} />
                          Enviar Ticket
                        </>
                      )}
                    </button>
                  </form>
                )}
              </div>

              <div className="border-t border-gold/10 my-4" />

              {/* FAQs */}
              <div>
                <h4 className="text-gray-300 text-sm font-medium mb-2">❓ Perguntas Frequentes</h4>
                <div className="space-y-1">
                  {faqs.map((faq, index) => (
                    <a
                      key={index}
                      href={faq.link}
                      className="block text-gray-400 hover:text-gold text-sm py-1 transition-colors"
                    >
                      • {faq.question}
                    </a>
                  ))}
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="bg-dark/50 p-3 border-t border-gold/10">
              <p className="text-center text-xs text-gray-500">
                💛 Atendimento 24h - AcompanhanteVIPP
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
