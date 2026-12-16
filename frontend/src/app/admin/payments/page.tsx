'use client'

import { useState, useEffect } from 'react'
import { 
  FiCreditCard, FiClock, FiCheck, FiX, FiSearch, 
  FiFilter, FiRefreshCw, FiEye, FiDollarSign,
  FiAlertCircle, FiCheckCircle, FiCopy
} from 'react-icons/fi'

interface Payment {
  id: string
  user_id: string
  payment_id: string
  status: string
  price_amount: number
  price_currency: string
  pay_amount: number
  pay_currency: string
  pay_address: string
  plan_type: string
  plan_days: number
  description: string
  created_at: string
  paid_at: string
  metadata: any
}

export default function AdminPaymentsPage() {
  const [payments, setPayments] = useState<Payment[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [selectedPayment, setSelectedPayment] = useState<Payment | null>(null)
  const [showModal, setShowModal] = useState(false)
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    finished: 0,
    failed: 0,
    totalRevenue: 0
  })

  const API_URL = process.env.NEXT_PUBLIC_API_URL || '${process.env.NEXT_PUBLIC_API_URL}'

  const statusColors: Record<string, string> = {
    pending: 'text-yellow-400 bg-yellow-500/20',
    waiting: 'text-blue-400 bg-blue-500/20',
    confirming: 'text-orange-400 bg-orange-500/20',
    finished: 'text-green-400 bg-green-500/20',
    failed: 'text-red-400 bg-red-500/20',
    expired: 'text-gray-400 bg-gray-500/20',
    refunded: 'text-purple-400 bg-purple-500/20'
  }

  const statusLabels: Record<string, string> = {
    pending: 'Pendente',
    waiting: 'Aguardando',
    confirming: 'Confirmando',
    finished: 'Concluído',
    failed: 'Falhou',
    expired: 'Expirado',
    refunded: 'Reembolsado'
  }

  const statusIcons: Record<string, any> = {
    pending: FiClock,
    waiting: FiClock,
    confirming: FiClock,
    finished: FiCheckCircle,
    failed: FiX,
    expired: FiAlertCircle,
    refunded: FiCopy
  }

  useEffect(() => {
    loadPayments()
  }, [])

  const loadPayments = async () => {
    try {
      setLoading(true)
      const token = localStorage.getItem('token')

      const response = await fetch(`${API_URL}/api/payments/admin/all`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      })

      if (response.status === 403 || response.status === 401) {
        throw new Error('Acesso negado. Você precisa ser administrador.')
      }

      if (!response.ok) {
        throw new Error('Erro ao carregar pagamentos')
      }

      const data = await response.json()
      setPayments(data.payments || [])
      
      // Calcular estatísticas
      const stats = (data.payments || []).reduce((acc: any, p: Payment) => {
        acc.total++
        if (p.status === 'pending' || p.status === 'waiting') acc.pending++
        if (p.status === 'finished') {
          acc.finished++
          acc.totalRevenue += parseFloat(String(p.price_amount))
        }
        if (p.status === 'failed' || p.status === 'expired') acc.failed++
        return acc
      }, { total: 0, pending: 0, finished: 0, failed: 0, totalRevenue: 0 })
      
      setStats(stats)

    } catch (error: any) {
      console.error('❌ Erro ao carregar pagamentos:', error)
      setError(error.message || 'Não foi possível carregar os pagamentos')
    } finally {
      setLoading(false)
    }
  }

  const getStatusBadge = (status: string) => {
    const Icon = statusIcons[status] || FiCreditCard
    return (
      <span className={`flex items-center space-x-1 px-2 py-1 rounded-full text-xs font-medium ${statusColors[status] || 'text-gray-400 bg-gray-500/20'}`}>
        <Icon size={12} />
        <span>{statusLabels[status] || status}</span>
      </span>
    )
  }

  const formatDate = (date: string) => {
    if (!date) return '-'
    return new Date(date).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const formatCurrency = (value: number, currency: string) => {
    if (currency === 'BRL') {
      return new Intl.NumberFormat('pt-BR', {
        style: 'currency',
        currency: 'BRL'
      }).format(value)
    }
    return `${value} ${currency}`
  }

  const getPlanLabel = (plan: string) => {
    const plans: Record<string, string> = {
      'basic': 'Básico',
      'essential': 'Essencial',
      'premium': 'Premium',
      'vip': 'VIP'
    }
    return plans[plan] || plan
  }

  const filteredPayments = payments.filter(p => {
    const matchSearch = p.description?.toLowerCase().includes(search.toLowerCase()) ||
                         p.payment_id?.toLowerCase().includes(search.toLowerCase()) ||
                         p.id?.toLowerCase().includes(search.toLowerCase())
    const matchStatus = statusFilter === 'all' || p.status === statusFilter
    return matchSearch && matchStatus
  })

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text)
    alert('Copiado!')
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gold text-xl">Carregando pagamentos...</div>
      </div>
    )
  }

  return (
    <div>
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6">
        <div>
          <h1 className="text-3xl font-display gold-text font-bold flex items-center space-x-2">
            <FiCreditCard className="text-gold" />
            <span>Pagamentos</span>
          </h1>
          <p className="text-gray-400 text-sm mt-1">
            Gerencie todos os pagamentos da plataforma
          </p>
        </div>
        <button
          onClick={loadPayments}
          className="btn-outline-gold flex items-center space-x-2 text-sm px-4 py-2.5 mt-4 md:mt-0"
        >
          <FiRefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          <span>Atualizar</span>
        </button>
      </div>

      {error && (
        <div className="bg-red-500/10 border border-red-500/20 text-red-400 px-4 py-3 rounded-lg mb-4 flex items-center space-x-2">
          <FiAlertCircle />
          <span>{error}</span>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
        <div className="glass-effect rounded-xl p-4 border border-gold/10">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-400">Total</p>
              <p className="text-2xl font-bold text-gold">{stats.total}</p>
            </div>
            <div className="p-3 rounded-full bg-gold/10 text-gold">
              <FiCreditCard size={20} />
            </div>
          </div>
        </div>

        <div className="glass-effect rounded-xl p-4 border border-yellow-500/20">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-400">Pendentes</p>
              <p className="text-2xl font-bold text-yellow-400">{stats.pending}</p>
            </div>
            <div className="p-3 rounded-full bg-yellow-500/10 text-yellow-400">
              <FiClock size={20} />
            </div>
          </div>
        </div>

        <div className="glass-effect rounded-xl p-4 border border-green-500/20">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-400">Concluídos</p>
              <p className="text-2xl font-bold text-green-400">{stats.finished}</p>
            </div>
            <div className="p-3 rounded-full bg-green-500/10 text-green-400">
              <FiCheck size={20} />
            </div>
          </div>
        </div>

        <div className="glass-effect rounded-xl p-4 border border-red-500/20">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-400">Falhas</p>
              <p className="text-2xl font-bold text-red-400">{stats.failed}</p>
            </div>
            <div className="p-3 rounded-full bg-red-500/10 text-red-400">
              <FiX size={20} />
            </div>
          </div>
        </div>

        <div className="glass-effect rounded-xl p-4 border border-gold/20 bg-gold/5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-400">Receita Total</p>
              <p className="text-2xl font-bold text-gold">
                {new Intl.NumberFormat('pt-BR', {
                  style: 'currency',
                  currency: 'BRL'
                }).format(stats.totalRevenue)}
              </p>
            </div>
            <div className="p-3 rounded-full bg-gold/10 text-gold">
              <FiDollarSign size={20} />
            </div>
          </div>
        </div>
      </div>

      {/* Filtros */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
        <div className="flex items-center space-x-2 w-full md:w-auto">
          <FiSearch className="text-gray-400" />
          <input
            type="text"
            placeholder="Buscar por ID, descrição..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="flex-1 md:w-64 input-dark text-sm"
          />
        </div>

        <div className="flex items-center space-x-2 w-full md:w-auto">
          <FiFilter className="text-gray-400" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full md:w-48 input-dark text-sm"
          >
            <option value="all">Todos os status</option>
            <option value="pending">Pendentes</option>
            <option value="waiting">Aguardando</option>
            <option value="confirming">Confirmando</option>
            <option value="finished">Concluídos</option>
            <option value="failed">Falhas</option>
            <option value="expired">Expirados</option>
          </select>
        </div>
      </div>

      {/* Lista de Pagamentos */}
      {filteredPayments.length === 0 ? (
        <div className="text-center py-16 glass-effect rounded-2xl border border-gold/10">
          <div className="text-6xl mb-4">💳</div>
          <h3 className="text-xl text-white font-semibold mb-2">Nenhum pagamento encontrado</h3>
          <p className="text-gray-400">
            {search || statusFilter !== 'all' 
              ? 'Tente ajustar os filtros de busca'
              : 'Os primeiros pagamentos aparecerão aqui'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredPayments.map((payment) => (
            <div
              key={payment.id}
              className="glass-effect rounded-xl p-4 border border-gold/10 hover:border-gold/30 transition-all duration-300"
            >
              <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center flex-wrap gap-2">
                    <span className="text-xs font-mono text-gray-500 bg-dark-light px-2 py-1 rounded">
                      #{payment.payment_id?.substring(0, 8)}
                    </span>
                    {getStatusBadge(payment.status)}
                    {payment.plan_type && (
                      <span className="text-xs px-2 py-1 bg-gold/10 text-gold rounded-full">
                        {getPlanLabel(payment.plan_type)}
                      </span>
                    )}
                    {payment.plan_days && (
                      <span className="text-xs px-2 py-1 bg-blue-500/10 text-blue-400 rounded-full">
                        {payment.plan_days} dias
                      </span>
                    )}
                  </div>

                  <p className="text-white font-medium mt-1">
                    {payment.description || 'Pagamento sem descrição'}
                  </p>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1 text-sm text-gray-400">
                    <span>
                      Valor: <span className="text-white font-medium">
                        {formatCurrency(payment.price_amount, payment.price_currency)}
                      </span>
                    </span>
                    {payment.pay_amount && (
                      <span>
                        Pagou: {payment.pay_amount} {payment.pay_currency}
                      </span>
                    )}
                    <span>
                      Criado: {formatDate(payment.created_at)}
                    </span>
                    {payment.paid_at && (
                      <span>
                        Pago: {formatDate(payment.paid_at)}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => {
                      setSelectedPayment(payment)
                      setShowModal(true)
                    }}
                    className="p-2 rounded-lg bg-purple-500/20 text-purple-400 hover:bg-purple-500/30 transition-colors"
                    title="Ver detalhes"
                  >
                    <FiEye size={18} />
                  </button>
                  {payment.pay_address && (
                    <button
                      onClick={() => copyToClipboard(payment.pay_address!)}
                      className="p-2 rounded-lg bg-blue-500/20 text-blue-400 hover:bg-blue-500/30 transition-colors"
                      title="Copiar endereço"
                    >
                      <FiCopy size={18} />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal de Detalhes */}
      {showModal && selectedPayment && (
        <div className="fixed inset-0 bg-dark/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="glass-effect rounded-2xl p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto border border-gold/10">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-display text-gold font-bold">Detalhes do Pagamento</h2>
              <button
                onClick={() => setShowModal(false)}
                className="text-gray-400 hover:text-white"
              >
                <FiX size={24} />
              </button>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-dark-light rounded-lg p-3">
                  <p className="text-xs text-gray-500">ID do Pagamento</p>
                  <p className="text-sm text-white font-mono">{selectedPayment.payment_id}</p>
                </div>
                <div className="bg-dark-light rounded-lg p-3">
                  <p className="text-xs text-gray-500">Status</p>
                  <div className="mt-1">{getStatusBadge(selectedPayment.status)}</div>
                </div>
                <div className="bg-dark-light rounded-lg p-3">
                  <p className="text-xs text-gray-500">Valor</p>
                  <p className="text-sm text-white font-bold">
                    {formatCurrency(selectedPayment.price_amount, selectedPayment.price_currency)}
                  </p>
                </div>
                <div className="bg-dark-light rounded-lg p-3">
                  <p className="text-xs text-gray-500">Plano</p>
                  <p className="text-sm text-white">
                    {selectedPayment.plan_type ? getPlanLabel(selectedPayment.plan_type) : '-'}
                    {selectedPayment.plan_days && ` - ${selectedPayment.plan_days} dias`}
                  </p>
                </div>
              </div>

              {selectedPayment.pay_address && (
                <div className="bg-dark-light rounded-lg p-3">
                  <p className="text-xs text-gray-500">Endereço para Pagamento</p>
                  <p className="text-sm text-white font-mono break-all">{selectedPayment.pay_address}</p>
                  <button
                    onClick={() => copyToClipboard(selectedPayment.pay_address!)}
                    className="mt-2 text-xs text-gold hover:text-gold-light transition-colors"
                  >
                    Copiar endereço
                  </button>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div className="bg-dark-light rounded-lg p-3">
                  <p className="text-xs text-gray-500">Criado em</p>
                  <p className="text-sm text-white">{formatDate(selectedPayment.created_at)}</p>
                </div>
                <div className="bg-dark-light rounded-lg p-3">
                  <p className="text-xs text-gray-500">Pago em</p>
                  <p className="text-sm text-white">{selectedPayment.paid_at ? formatDate(selectedPayment.paid_at) : '-'}</p>
                </div>
              </div>

              {selectedPayment.metadata && (
                <div className="bg-dark-light rounded-lg p-3">
                  <p className="text-xs text-gray-500">Metadados</p>
                  <pre className="text-xs text-gray-400 overflow-auto max-h-32 mt-1">
                    {JSON.stringify(selectedPayment.metadata, null, 2)}
                  </pre>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
