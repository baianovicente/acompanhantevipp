'use client';

import { useState, useEffect, Suspense } from 'react';
import { useRouter } from 'next/navigation';
import { FiHelpCircle, FiPlus, FiSearch, FiChevronRight, FiClock } from 'react-icons/fi';
import { useSupport } from '@/hooks/useSupport';

const STATUS_COLORS = {
  open: 'text-yellow-400 bg-yellow-400/10',
  in_progress: 'text-blue-400 bg-blue-400/10',
  resolved: 'text-green-400 bg-green-400/10',
  closed: 'text-gray-400 bg-gray-400/10'
};

const STATUS_LABELS = {
  open: '🟡 Aberto',
  in_progress: '🔵 Em andamento',
  resolved: '🟢 Resolvido',
  closed: '⚫ Fechado'
};

function SupportContent() {
  const router = useRouter();
  const { tickets = [], loading, fetchTickets } = useSupport(); // ✅ VALOR PADRÃO
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    subject: '',
    category: 'geral',
    message: '',
    priority: 'medium'
  });

  useEffect(() => {
    fetchTickets(filterStatus);
  }, [filterStatus, fetchTickets]);

  // ✅ GARANTE QUE tickets É UM ARRAY
  const safeTickets = Array.isArray(tickets) ? tickets : [];
  
  const filteredTickets = safeTickets.filter(ticket =>
    ticket.subject?.toLowerCase().includes(searchTerm.toLowerCase()) || false
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    console.log('Criando ticket:', formData);
    setShowForm(false);
    setFormData({ subject: '', category: 'geral', message: '', priority: 'medium' });
  };

  if (loading && safeTickets.length === 0) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-gold border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gold text-lg">Carregando tickets...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto p-4">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-3xl font-display gold-text font-bold flex items-center gap-3">
          <FiHelpCircle className="text-gold" />
          Suporte
        </h1>
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-2 px-4 py-2 bg-gold text-dark rounded-lg font-medium hover:bg-yellow-400 transition-colors"
        >
          <FiPlus size={18} />
          Novo Ticket
        </button>
      </div>

      {showForm && (
        <div className="bg-dark/50 border border-gold/20 rounded-xl p-6 mb-6">
          <h3 className="text-white font-medium mb-4">📋 Abrir Ticket</h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <input
                type="text"
                placeholder="Assunto do ticket..."
                value={formData.subject}
                onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                className="w-full px-4 py-2 bg-dark/50 border border-gold/20 rounded-lg text-white placeholder-gray-400 focus:border-gold focus:outline-none"
                required
              />
            </div>
            <div>
              <select
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                className="w-full px-4 py-2 bg-dark/50 border border-gold/20 rounded-lg text-white focus:border-gold focus:outline-none"
              >
                <option value="geral">Geral</option>
                <option value="perfil">Perfil</option>
                <option value="pagamento">Pagamento</option>
                <option value="tecnico">Problema Técnico</option>
                <option value="duvida">Dúvida</option>
              </select>
            </div>
            <div>
              <textarea
                placeholder="Descreva seu problema..."
                value={formData.message}
                onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                rows={4}
                className="w-full px-4 py-2 bg-dark/50 border border-gold/20 rounded-lg text-white placeholder-gray-400 focus:border-gold focus:outline-none resize-none"
                required
              />
            </div>
            <div>
              <select
                value={formData.priority}
                onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                className="w-full px-4 py-2 bg-dark/50 border border-gold/20 rounded-lg text-white focus:border-gold focus:outline-none"
              >
                <option value="low">Baixa Prioridade</option>
                <option value="medium">Média Prioridade</option>
                <option value="high">Alta Prioridade</option>
                <option value="urgent">Urgente</option>
              </select>
            </div>
            <div className="flex gap-3">
              <button
                type="submit"
                className="flex-1 py-2 bg-gold text-dark rounded-lg font-medium hover:bg-yellow-400 transition-colors"
              >
                Enviar Ticket
              </button>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="px-4 py-2 border border-gold/20 text-gray-400 rounded-lg hover:bg-white/5 transition-colors"
              >
                Cancelar
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="flex flex-wrap gap-2 mb-6">
        <button
          onClick={() => setFilterStatus('all')}
          className={`px-4 py-1.5 rounded-full text-sm ${
            filterStatus === 'all'
              ? 'bg-gold text-dark'
              : 'bg-dark/50 text-gray-400 hover:text-white'
          } transition-colors`}
        >
          Todos
        </button>
        {Object.entries(STATUS_LABELS).map(([status, label]) => (
          <button
            key={status}
            onClick={() => setFilterStatus(status)}
            className={`px-4 py-1.5 rounded-full text-sm ${
              filterStatus === status
                ? 'bg-gold text-dark'
                : 'bg-dark/50 text-gray-400 hover:text-white'
            } transition-colors`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="mb-6">
        <div className="relative">
          <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
          <input
            type="text"
            placeholder="Buscar tickets..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-dark/50 border border-gold/20 rounded-lg text-white placeholder-gray-400 focus:border-gold focus:outline-none"
          />
        </div>
      </div>

      {filteredTickets.length === 0 ? (
        <div className="text-center py-16">
          <div className="text-6xl mb-4">🎫</div>
          <h3 className="text-xl text-white font-medium mb-2">Nenhum ticket</h3>
          <p className="text-gray-400">
            {searchTerm ? 'Nenhum resultado encontrado' : 'Abra um ticket para receber suporte'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredTickets.map((ticket) => (
            <button
              key={ticket.id}
              onClick={() => router.push(`/dashboard/support/${ticket.id}`)}
              className="w-full flex items-center gap-4 p-4 bg-dark/30 hover:bg-dark/50 rounded-xl border border-gold/10 hover:border-gold/30 transition-all group"
            >
              <div className="flex-1 text-left">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-white font-medium">{ticket.subject || 'Sem assunto'}</h3>
                  <span className={`px-2 py-0.5 rounded-full text-xs ${STATUS_COLORS[ticket.status] || 'text-gray-400 bg-gray-400/10'}`}>
                    {STATUS_LABELS[ticket.status] || ticket.status}
                  </span>
                </div>
                <div className="flex items-center gap-4 mt-1 text-xs text-gray-400 flex-wrap">
                  <span className="flex items-center gap-1">
                    <FiClock size={12} />
                    {ticket.created_at ? new Date(ticket.created_at).toLocaleDateString('pt-BR') : 'Data desconhecida'}
                  </span>
                  <span>Categoria: {ticket.category || 'geral'}</span>
                </div>
              </div>
              <FiChevronRight className="text-gray-400 group-hover:text-gold transition-colors" size={18} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function SupportPage() {
  return (
    <Suspense fallback={
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-gold border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gold text-lg">Carregando suporte...</p>
        </div>
      </div>
    }>
      <SupportContent />
    </Suspense>
  );
}