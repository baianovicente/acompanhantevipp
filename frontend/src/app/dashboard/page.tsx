'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  FiUser, FiCamera, FiDollarSign, FiTrendingUp, 
  FiStar, FiShield, FiAward, FiBell, FiSettings, FiLogOut,
  FiPlus, FiEye, FiHeart, FiShare2, FiCopy, FiCheck,
  FiCreditCard, FiArrowUp, FiArrowDown, FiCalendar,
  FiBarChart2, FiInfo, FiChevronRight, FiChevronLeft,
  FiRefreshCw
} from 'react-icons/fi'
import { FaWhatsapp, FaPix, FaInstagram, FaTwitter, FaWallet } from 'react-icons/fa'
import Header from '@/components/common/Header'
import Footer from '@/components/common/Footer'
import api from '@/lib/api'

// ============================================================
// COMPONENTES DO DASHBOARD
// ============================================================

// 1. Card de Resumo
function SummaryCard({ title, value, icon: Icon, color, subtitle }: any) {
  return (
    <motion.div
      whileHover={{ y: -5 }}
      className="bg-dark-light/50 backdrop-blur-sm rounded-2xl p-6 border border-white/5 hover:border-gold/20 transition-all duration-300"
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-gray-400">{title}</p>
          <p className="text-2xl font-bold text-white mt-1">{value}</p>
          {subtitle && <p className="text-xs text-gray-500 mt-1">{subtitle}</p>}
        </div>
        <div className={`p-3 rounded-xl ${color}`}>
          <Icon size={20} className="text-white" />
        </div>
      </div>
    </motion.div>
  )
}

// 2. Progresso da Meta
function GoalProgress({ current, target, bonus, plan }: any) {
  const percentage = Math.min((current / target) * 100, 100)
  const isBasic = plan === 'free'
  
  return (
    <div className="bg-dark-light/50 backdrop-blur-sm rounded-2xl p-6 border border-white/5">
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-sm font-semibold text-white">🎯 Meta Mensal</h3>
        <span className="text-xs text-gold/60">{isBasic ? 'Comissão devolvida' : 'Bônus R$ ' + bonus}</span>
      </div>
      
      <div className="flex items-end justify-between mb-2">
        <div>
          <span className="text-2xl font-bold text-white">R$ {current.toFixed(2)}</span>
          <span className="text-sm text-gray-400 ml-2">de R$ {target.toFixed(2)}</span>
        </div>
        <span className="text-sm font-semibold text-gold">{percentage.toFixed(0)}%</span>
      </div>
      
      <div className="w-full h-2 bg-dark rounded-full overflow-hidden">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${percentage}%` }}
          transition={{ duration: 0.8 }}
          className="h-full bg-gradient-to-r from-gold to-yellow-500 rounded-full"
        />
      </div>
      
      {percentage >= 100 && (
        <div className="mt-3 flex items-center gap-2 text-green-400 text-sm">
          <FiCheck size={16} />
          <span>Meta atingida! Bônus de R$ {bonus.toFixed(2)} adicionado à carteira!</span>
        </div>
      )}
    </div>
  )
}

// 3. Carteira
function WalletCard({ 
  balance, 
  totalEarned, 
  totalWithdrawn, 
  commission, 
  plan,
  onWithdraw,
  loading 
}: any) {
  const [showWithdrawModal, setShowWithdrawModal] = useState(false)
  const [pixKey, setPixKey] = useState('')
  const [pixKeyType, setPixKeyType] = useState('cpf')
  const [pixName, setPixName] = useState('')
  const [withdrawAmount, setWithdrawAmount] = useState('')
  const [withdrawLoading, setWithdrawLoading] = useState(false)
  
  const handleWithdraw = async () => {
    if (!withdrawAmount || parseFloat(withdrawAmount) <= 0) {
      alert('Digite um valor válido')
      return
    }
    
    if (parseFloat(withdrawAmount) > balance) {
      alert('Saldo insuficiente')
      return
    }
    
    if (!pixKey || !pixName) {
      alert('Preencha todos os dados do PIX')
      return
    }
    
    setWithdrawLoading(true)
    try {
      await onWithdraw({
        amount: parseFloat(withdrawAmount),
        pixKey,
        pixKeyType,
        pixName
      })
      setShowWithdrawModal(false)
      setWithdrawAmount('')
      setPixKey('')
      setPixName('')
    } catch (error: any) {
      alert(error.message || 'Erro ao solicitar saque')
    } finally {
      setWithdrawLoading(false)
    }
  }
  
  const isBasic = plan === 'free'
  
  return (
    <>
      <div className="bg-dark-light/50 backdrop-blur-sm rounded-2xl p-6 border border-white/5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold text-white flex items-center gap-2">
            <FaWallet className="text-gold" />
            Minha Carteira
          </h3>
          {isBasic && (
            <span className="text-xs text-yellow-400 bg-yellow-400/10 px-2 py-0.5 rounded-full">
              Comissão: 10%
            </span>
          )}
        </div>
        
        <div className="text-center mb-6">
          <p className="text-4xl font-bold text-gold">R$ {balance.toFixed(2)}</p>
          <p className="text-sm text-gray-400">Saldo disponível</p>
        </div>
        
        <div className="grid grid-cols-3 gap-3 mb-6">
          <div className="text-center bg-dark/30 rounded-xl p-3">
            <p className="text-xs text-gray-400">Recebido</p>
            <p className="text-sm font-semibold text-white">R$ {totalEarned.toFixed(2)}</p>
          </div>
          <div className="text-center bg-dark/30 rounded-xl p-3">
            <p className="text-xs text-gray-400">Sacado</p>
            <p className="text-sm font-semibold text-white">R$ {totalWithdrawn.toFixed(2)}</p>
          </div>
          <div className="text-center bg-dark/30 rounded-xl p-3">
            <p className="text-xs text-gray-400">Comissão</p>
            <p className="text-sm font-semibold text-yellow-400">R$ {commission.toFixed(2)}</p>
          </div>
        </div>
        
        <div className="flex gap-3">
          <button
            onClick={() => setShowWithdrawModal(true)}
            disabled={balance <= 0 || loading}
            className={`flex-1 py-3 rounded-xl font-bold transition-all ${
              balance > 0 && !loading
                ? 'bg-gold text-dark hover:scale-105'
                : 'bg-gray-600 text-gray-400 cursor-not-allowed'
            }`}
          >
            {loading ? 'Carregando...' : '💸 Solicitar Saque'}
          </button>
          <button className="px-4 py-3 rounded-xl bg-white/5 text-gray-400 hover:text-white hover:bg-white/10 transition-all">
            <FiBarChart2 size={20} />
          </button>
        </div>
      </div>
      
      {/* Modal de Saque */}
      <AnimatePresence>
        {showWithdrawModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/90 backdrop-blur-xl flex items-center justify-center p-4"
            onClick={() => !withdrawLoading && setShowWithdrawModal(false)}
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="bg-dark-light rounded-2xl max-w-md w-full border border-white/10 p-6"
              onClick={(e) => e.stopPropagation()}
            >
              <h3 className="text-xl font-bold text-white mb-2">💸 Solicitar Saque</h3>
              <p className="text-sm text-gray-400 mb-6">Saldo disponível: R$ {balance.toFixed(2)}</p>
              
              <div className="space-y-4">
                <div>
                  <label className="text-sm text-gray-400 block mb-1">Valor do saque</label>
                  <input
                    type="number"
                    value={withdrawAmount}
                    onChange={(e) => setWithdrawAmount(e.target.value)}
                    placeholder="R$ 0,00"
                    max={balance}
                    className="w-full bg-dark/50 border border-white/10 rounded-lg px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-gold/50"
                    disabled={withdrawLoading}
                  />
                </div>
                
                <div>
                  <label className="text-sm text-gray-400 block mb-1">Tipo de chave PIX</label>
                  <select
                    value={pixKeyType}
                    onChange={(e) => setPixKeyType(e.target.value)}
                    className="w-full bg-dark/50 border border-white/10 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-gold/50"
                    disabled={withdrawLoading}
                  >
                    <option value="cpf">CPF</option>
                    <option value="email">E-mail</option>
                    <option value="phone">Telefone</option>
                    <option value="random">Chave Aleatória</option>
                  </select>
                </div>
                
                <div>
                  <label className="text-sm text-gray-400 block mb-1">Chave PIX</label>
                  <input
                    type="text"
                    value={pixKey}
                    onChange={(e) => setPixKey(e.target.value)}
                    placeholder="Digite sua chave PIX"
                    className="w-full bg-dark/50 border border-white/10 rounded-lg px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-gold/50"
                    disabled={withdrawLoading}
                  />
                </div>
                
                <div>
                  <label className="text-sm text-gray-400 block mb-1">Nome do titular</label>
                  <input
                    type="text"
                    value={pixName}
                    onChange={(e) => setPixName(e.target.value)}
                    placeholder="Nome completo"
                    className="w-full bg-dark/50 border border-white/10 rounded-lg px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-gold/50"
                    disabled={withdrawLoading}
                  />
                </div>
                
                <div className="flex gap-3 pt-2">
                  <button
                    onClick={() => setShowWithdrawModal(false)}
                    className="flex-1 py-3 rounded-xl bg-white/10 text-white font-medium hover:bg-white/20 transition-all"
                    disabled={withdrawLoading}
                  >
                    Cancelar
                  </button>
                  <button
                    onClick={handleWithdraw}
                    disabled={withdrawLoading}
                    className="flex-1 py-3 rounded-xl bg-gold text-dark font-bold hover:scale-105 transition-all disabled:opacity-50"
                  >
                    {withdrawLoading ? 'Processando...' : 'Solicitar'}
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}

// 4. Transações Recentes
function RecentTransactions({ transactions, onViewAll }: any) {
  const getTypeIcon = (type: string) => {
    if (type === 'payment' || type === 'commission') {
      return <FiArrowUp size={14} className="text-green-400" />
    }
    return <FiArrowDown size={14} className="text-red-400" />
  }
  
  const getTypeColor = (type: string) => {
    if (type === 'payment' || type === 'commission') {
      return 'bg-green-500/20'
    }
    return 'bg-red-500/20'
  }
  
  const getAmountColor = (type: string) => {
    if (type === 'payment' || type === 'commission') {
      return 'text-green-400'
    }
    return 'text-red-400'
  }
  
  const getAmountPrefix = (type: string) => {
    if (type === 'payment' || type === 'commission') {
      return '+'
    }
    return '-'
  }
  
  return (
    <div className="bg-dark-light/50 backdrop-blur-sm rounded-2xl p-6 border border-white/5">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-white flex items-center gap-2">
          <FiTrendingUp className="text-gold" />
          Últimas Transações
        </h3>
        <button 
          onClick={onViewAll}
          className="text-xs text-gold/60 hover:text-gold transition-colors"
        >
          Ver todas →
        </button>
      </div>
      
      <div className="space-y-3">
        {transactions.length === 0 ? (
          <p className="text-center text-gray-500 py-4 text-sm">Nenhuma transação ainda</p>
        ) : (
          transactions.slice(0, 5).map((tx: any, index: number) => (
            <div key={index} className="flex items-center justify-between p-3 bg-dark/30 rounded-xl">
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-full ${getTypeColor(tx.type)}`}>
                  {getTypeIcon(tx.type)}
                </div>
                <div>
                  <p className="text-sm text-white">{tx.description || tx.type}</p>
                  <p className="text-xs text-gray-500">{tx.formatted_date || tx.created_at}</p>
                </div>
              </div>
              <span className={`text-sm font-semibold ${getAmountColor(tx.type)}`}>
                {getAmountPrefix(tx.type)} R$ {parseFloat(tx.amount).toFixed(2)}
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  )
}

// 5. Plano Atual - CORRIGIDO PARA REFLETIR MUDANÇAS
function PlanCard({ plan, planName, planPrice, features, onManage, onRefresh }: any) {
  const isBasic = plan === 'free'
  
  const getPlanBadge = () => {
    if (isBasic) return 'bg-gray-500/20 text-gray-400'
    if (plan === 'premium') return 'bg-purple-500/20 text-purple-400'
    if (plan === 'vip') return 'bg-gold/20 text-gold'
    if (plan === 'essencial') return 'bg-blue-500/20 text-blue-400'
    return 'bg-gray-500/20 text-gray-400'
  }
  
  return (
    <div className="bg-dark-light/50 backdrop-blur-sm rounded-2xl p-6 border border-white/5">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-white flex items-center gap-2">
          <FiAward className="text-gold" />
          Meu Plano
        </h3>
        <div className="flex items-center gap-2">
          <span className={`text-xs px-3 py-1 rounded-full ${getPlanBadge()}`}>
            {planName}
          </span>
          <button 
            onClick={onRefresh}
            className="p-1.5 rounded-full bg-white/5 text-gray-400 hover:text-white hover:bg-white/10 transition-colors"
            title="Atualizar plano"
          >
            <FiRefreshCw size={14} />
          </button>
        </div>
      </div>
      
      <div className="text-center mb-4">
        <p className="text-3xl font-bold text-white">R$ {planPrice}</p>
        <p className="text-sm text-gray-400">por mês</p>
      </div>
      
      <div className="space-y-2">
        {features?.map((feature: string, index: number) => (
          <div key={index} className="flex items-center gap-2 text-sm text-gray-300">
            <FiCheck size={14} className="text-green-400" />
            {feature}
          </div>
        ))}
      </div>
      
      {!isBasic && (
        <button 
          onClick={onManage}
          className="w-full mt-4 py-2 rounded-xl bg-gold/20 text-gold font-medium hover:bg-gold/30 transition-all text-sm"
        >
          Gerenciar Plano
        </button>
      )}
    </div>
  )
}

// 6. GRÁFICO DE EVOLUÇÃO MENSAL
function MonthlyChart({ data }: any) {
  if (!data || data.length === 0) {
    return (
      <div className="bg-dark-light/50 backdrop-blur-sm rounded-2xl p-6 border border-white/5">
        <p className="text-center text-gray-400 py-4">Sem dados para exibir</p>
      </div>
    )
  }
  
  const maxValue = Math.max(...data.map((d: any) => d.value))
  const minValue = Math.min(...data.map((d: any) => d.value))
  const range = maxValue - minValue || 1
  
  return (
    <div className="bg-dark-light/50 backdrop-blur-sm rounded-2xl p-6 border border-white/5">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-sm font-semibold text-white flex items-center gap-2">
          <FiBarChart2 className="text-gold" />
          Evolução Mensal
        </h3>
        <span className="text-xs text-gold/60">Últimos 6 meses</span>
      </div>
      
      <div className="relative h-64 pt-6">
        <div className="absolute inset-0 flex flex-col justify-between px-2">
          {[0, 25, 50, 75, 100].map((i) => (
            <div key={i} className="border-t border-white/5 w-full" />
          ))}
        </div>
        
        <div className="relative z-10 flex items-end justify-between h-full gap-2 pt-4">
          {data.map((item: any, index: number) => {
            const heightPercent = (item.value / maxValue) * 100
            const isCurrentMonth = index === data.length - 1
            const isHighest = item.value === maxValue
            const isLowest = item.value === minValue && item.value > 0
            
            return (
              <div key={index} className="flex flex-col items-center flex-1 h-full justify-end">
                <motion.div
                  initial={{ height: 0 }}
                  animate={{ height: `${Math.max(heightPercent, 4)}%` }}
                  transition={{ duration: 0.8, delay: index * 0.08 }}
                  className={`relative w-full max-w-[48px] rounded-t-lg cursor-pointer group transition-all duration-300 ${
                    isCurrentMonth 
                      ? 'bg-gradient-to-t from-gold via-yellow-400 to-gold/80 shadow-lg shadow-gold/20' 
                      : isHighest
                      ? 'bg-gradient-to-t from-emerald-400/60 to-emerald-300/40'
                      : isLowest
                      ? 'bg-gradient-to-t from-rose-400/40 to-rose-300/20'
                      : 'bg-gradient-to-t from-gold/40 to-gold/20'
                  }`}
                  style={{ height: `${Math.max(heightPercent, 4)}%`, minHeight: '4px' }}
                >
                  <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-dark/90 backdrop-blur-sm px-2 py-1 rounded text-xs text-white opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap border border-white/10">
                    R$ {item.value.toFixed(0)}
                  </div>
                  
                  {isCurrentMonth && (
                    <div className="absolute -top-1 -right-1 w-2 h-2 bg-gold rounded-full animate-pulse" />
                  )}
                </motion.div>
                
                <span className={`text-xs mt-2 font-medium ${
                  isCurrentMonth ? 'text-gold' : 'text-gray-400'
                }`}>
                  {item.month}
                </span>
              </div>
            )
          })}
        </div>
      </div>
      
      <div className="flex items-center justify-between mt-4 pt-4 border-t border-white/5">
        <div className="flex items-center gap-4 text-xs">
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded-sm bg-gradient-to-t from-gold to-yellow-400" />
            <span className="text-gray-400">Mês atual</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded-sm bg-gradient-to-t from-emerald-400/60 to-emerald-300/40" />
            <span className="text-gray-400">Melhor mês</span>
          </div>
        </div>
        <div className="text-xs text-gray-500">
          Total: <span className="text-white font-semibold">R$ {data.reduce((acc: number, d: any) => acc + d.value, 0).toFixed(0)}</span>
        </div>
      </div>
    </div>
  )
}

// ============================================================
// DASHBOARD PRINCIPAL
// ============================================================

// ✅ MAPEAMENTO DOS PLANOS
const PLAN_NAMES: any = {
  'free': 'Básico',
  'essencial': 'Essencial',
  'vip': 'VIP',
  'premium': 'Premium'
}

const PLAN_PRICES: any = {
  'free': 0,
  'essencial': 19.90,
  'vip': 69.90,
  'premium': 149.90
}

const PLAN_FEATURES: any = {
  'free': ['20 fotos', 'Perfil básico'],
  'essencial': ['WhatsApp liberado', 'Selo Verificado', '20 fotos'],
  'vip': ['WhatsApp liberado', 'Selo Verificado', '20 fotos', 'Destaque VIP'],
  'premium': ['WhatsApp liberado', 'Selo Verificado', 'Banner personalizado', '20 fotos', 'Destaque VIP']
}

export default function DashboardPage() {
  const router = useRouter()
  const [user, setUser] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [userType, setUserType] = useState<string | null>(null)
  const [profile, setProfile] = useState<any>(null)
  const [walletData, setWalletData] = useState<any>(null)
  const [transactions, setTransactions] = useState<any[]>([])
  const [planData, setPlanData] = useState<any>(null)
  const [referralData, setReferralData] = useState<any>(null)
  const [chartData, setChartData] = useState<any[]>([])
  const [refreshKey, setRefreshKey] = useState(0)

  // ✅ FUNÇÃO PARA ATUALIZAR O PLANO
  const updatePlanData = (plan: string) => {
    setPlanData({
      plan: plan,
      name: PLAN_NAMES[plan] || 'Básico',
      price: PLAN_PRICES[plan] || 0,
      features: PLAN_FEATURES[plan] || ['20 fotos', 'Perfil básico']
    })
    
    // Salvar no localStorage
    localStorage.setItem('userPlan', plan)
  }

  // Função para solicitar saque
  const handleWithdraw = async (data: any) => {
    try {
      const response = await api.post('/wallet/withdraw', data)
      if (response.data.success) {
        alert('✅ Saque solicitado com sucesso!')
        loadAllData()
      }
    } catch (error: any) {
      throw new Error(error.response?.data?.error || 'Erro ao solicitar saque')
    }
  }

  // Função para compartilhar link de indicação
  const handleShareReferral = () => {
    if (navigator.share) {
      navigator.share({
        title: 'AcompanhanteVIPP - Indicação',
        text: 'Use meu link para se cadastrar no AcompanhanteVIPP!',
        url: referralData?.link || 'https://acompanhantevipp.com'
      })
    } else {
      navigator.clipboard.writeText(referralData?.link || 'https://acompanhantevipp.com')
      alert('✅ Link copiado para a área de transferência!')
    }
  }

  // Função para forçar recarregamento
  const forceRefresh = () => {
    setRefreshKey(prev => prev + 1)
  }

  // 🔥 FUNÇÃO CORRIGIDA - CARREGA DADOS DO SERVIDOR
  const loadAllData = async () => {
    try {
      setLoading(true)
      
      // ✅ BUSCAR DADOS ATUALIZADOS DO USUÁRIO
      const profileRes = await api.get('/profiles/me/complete')
      
      if (profileRes.data.success) {
        const data = profileRes.data.data
        setProfile(data.profile)
        setUser(data)
        
        // ✅ ATUALIZAR PLANO COM OS DADOS DO SERVIDOR
        const userPlan = data.plan || 'free'
        updatePlanData(userPlan)
        
        // Salvar no localStorage
        localStorage.setItem('userPlan', userPlan)
        localStorage.setItem('userData', JSON.stringify(data))
      } else {
        // ✅ SE A ROTA NÃO FUNCIONAR, TENTAR /users/me
        try {
          const userRes = await api.get('/users/me')
          if (userRes.data.success) {
            const data = userRes.data.data || userRes.data.user
            setUser(data)
            const userPlan = data.plan || 'free'
            updatePlanData(userPlan)
            localStorage.setItem('userPlan', userPlan)
          }
        } catch (userError) {
          console.error('❌ [DASHBOARD] Erro ao buscar /users/me:', userError)
        }
      }

      // Carregar carteira
      try {
        const [balanceRes, summaryRes, transactionsRes] = await Promise.all([
          api.get('/wallet/balance'),
          api.get('/wallet/summary'),
          api.get('/wallet/transactions?limit=10')
        ])

        if (balanceRes.data.success) {
          setWalletData(balanceRes.data.data)
        }

        if (summaryRes.data.success) {
          setWalletData((prev: any) => ({ ...prev, ...summaryRes.data.data }))
        }

        if (transactionsRes.data.success) {
          setTransactions(transactionsRes.data.data)
        }
      } catch (walletError) {
        console.error('❌ [DASHBOARD] Erro ao carregar carteira:', walletError)
      }

      // Carregar indicações
      try {
        const referralRes = await api.get('/referrals/stats')
        if (referralRes.data.success) {
          setReferralData(referralRes.data.data)
        }
      } catch (error) {
        setReferralData({ total: 0, target: 10, link: 'https://acompanhantevipp.com/ref/abc123' })
      }

      // Carregar gráfico
      try {
        const chartRes = await api.get('/wallet/monthly-earnings')
        if (chartRes.data.success) {
          setChartData(chartRes.data.data)
        }
      } catch (error) {
        const months = ['Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul']
        setChartData(months.map((month, i) => ({ month, value: 0, isCurrent: i === months.length - 1 })))
      }
    } catch (error) {
      console.error('❌ [DASHBOARD] Erro ao carregar dados:', error)
    } finally {
      setLoading(false)
    }
  }

  // Verificar usuário logado
  useEffect(() => {
    const storedToken = localStorage.getItem('userToken') || 
                        localStorage.getItem('token') || 
                        localStorage.getItem('adminToken')
    
    if (!storedToken) {
      router.push('/login')
      return
    }

    // Verificar tipo de usuário
    const type = localStorage.getItem('userType') || 
                 localStorage.getItem('user_type') ||
                 'client'
    
    let finalType = type
    if (type === 'acompanhante' || type === 'user' || type === 'companion') {
      finalType = 'companion'
    } else if (type === 'admin') {
      finalType = 'admin'
    } else {
      finalType = 'client'
    }
    
    setUserType(finalType)
    
    if (finalType === 'companion' || finalType === 'admin') {
      loadAllData()
      
      // ✅ ATUALIZAR A CADA 30 SEGUNDOS (POLLING)
      const interval = setInterval(() => {
        loadAllData()
      }, 30000)
      
      // ✅ RECARREGAR QUANDO A PÁGINA GANHAR FOCO
      const handleFocus = () => {
        loadAllData()
      }
      window.addEventListener('focus', handleFocus)
      
      return () => {
        clearInterval(interval)
        window.removeEventListener('focus', handleFocus)
      }
    } else {
      setLoading(false)
    }
  }, [refreshKey])

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-dark via-dark-light to-dark">
        <Header />
        <div className="pt-20 flex items-center justify-center h-screen">
          <div className="text-center">
            <div className="w-12 h-12 border-4 border-gold border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <div className="text-gold text-xl">Carregando dashboard...</div>
          </div>
        </div>
        <Footer />
      </div>
    )
  }

  // Renderizar o dashboard correto
  if (userType === 'companion' || userType === 'admin') {
    return <CompanionDashboardContent 
      user={profile}
      walletData={walletData}
      transactions={transactions}
      planData={planData}
      referralData={referralData}
      chartData={chartData}
      onWithdraw={handleWithdraw}
      onShareReferral={handleShareReferral}
      userType={userType}
      onRefresh={forceRefresh}
    />
  } else {
    return <ClientDashboardContent user={profile} />
  }
}

// ============================================================
// COMPANION DASHBOARD CONTENT
// ============================================================

function CompanionDashboardContent({ 
  user, 
  walletData, 
  transactions, 
  planData,
  referralData,
  chartData,
  onWithdraw,
  onShareReferral,
  userType,
  onRefresh
}: any) {
  const router = useRouter()
  
  const balance = parseFloat(walletData?.balance || 0)
  const totalEarned = parseFloat(walletData?.total_earned || 0)
  const totalWithdrawn = parseFloat(walletData?.total_withdrawn || 0)
  const monthlyEarnings = parseFloat(walletData?.monthly_earnings || 0)
  const commission = 0
  
  const planName = planData?.name || 'Básico'
  const planPrice = parseFloat(planData?.price || 0)
  const planFeatures = planData?.features || ['8 fotos', 'Perfil básico']
  const plan = planData?.plan || 'free'
  
  const goalCurrent = parseFloat(walletData?.current_goal?.achieved_amount || 0)
  const goalTarget = parseFloat(walletData?.current_goal?.target_amount || 2000)
  const goalBonus = parseFloat(walletData?.current_goal?.bonus_amount || 0)
  
  const referralsTotal = referralData?.total || 0
  const referralsTarget = referralData?.target || 10

  const displayName = user?.display_name || user?.name || 'Usuário'

  return (
    <div className="min-h-screen bg-gradient-to-br from-dark via-dark-light to-dark">
      <Header />
      
      <div className="container mx-auto px-4 py-24 max-w-7xl">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-white">👋 Olá, {displayName}</h1>
            <p className="text-gray-400 text-sm">Bem-vindo ao seu dashboard</p>
          </div>
          <div className="flex items-center gap-3">
            {/* ✅ BOTÃO DE RECARREGAR MANUAL */}
            <button 
              onClick={onRefresh}
              className="p-2 rounded-full bg-gold/20 text-gold hover:bg-gold/30 transition-colors"
              title="Atualizar dados"
            >
              <FiRefreshCw size={20} />
            </button>
            <button className="p-2 rounded-full bg-dark-light/50 text-gray-400 hover:text-white transition-colors">
              <FiBell size={20} />
            </button>
            <button className="p-2 rounded-full bg-dark-light/50 text-gray-400 hover:text-white transition-colors">
              <FiSettings size={20} />
            </button>
            <button 
              onClick={() => {
                localStorage.removeItem('userToken')
                localStorage.removeItem('token')
                localStorage.removeItem('userType')
                router.push('/login')
              }}
              className="flex items-center gap-2 px-4 py-2 rounded-full bg-red-500/20 text-red-400 hover:bg-red-500/30 transition-all text-sm"
            >
              <FiLogOut size={16} />
              Sair
            </button>
          </div>
        </div>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <SummaryCard
            title="Saldo Disponível"
            value={`R$ ${balance.toFixed(2)}`}
            icon={FaWallet}
            color="bg-gradient-to-r from-gold to-yellow-500"
          />
          <SummaryCard
            title="Faturamento Mensal"
            value={`R$ ${monthlyEarnings.toFixed(2)}`}
            icon={FiDollarSign}
            color="bg-gradient-to-r from-green-500 to-emerald-500"
          />
          <SummaryCard
            title="Plano Atual"
            value={planName}
            icon={FiAward}
            color="bg-gradient-to-r from-purple-500 to-pink-500"
            subtitle={`R$ ${planPrice}/mês`}
          />
          <SummaryCard
            title="Indicações"
            value={`${referralsTotal}/${referralsTarget}`}
            icon={FiShare2}
            color="bg-gradient-to-r from-blue-500 to-cyan-500"
            subtitle="Ganhe R$ 100,00"
          />
        </div>
        
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <MonthlyChart data={chartData} />
            
            <GoalProgress
              current={goalCurrent}
              target={goalTarget}
              bonus={goalBonus}
              plan={plan}
            />
            
            <RecentTransactions 
              transactions={transactions} 
              onViewAll={() => router.push('/dashboard/carteira')}
            />
          </div>
          
          <div className="space-y-6">
            <WalletCard
              balance={balance}
              totalEarned={totalEarned}
              totalWithdrawn={totalWithdrawn}
              commission={commission}
              plan={plan}
              onWithdraw={onWithdraw}
              loading={false}
            />
            
            <PlanCard
              plan={plan}
              planName={planName}
              planPrice={planPrice}
              features={planFeatures}
              onManage={() => router.push('/dashboard/planos')}
              onRefresh={onRefresh}
            />
          </div>
        </div>
        
        <div className="mt-8 text-center text-xs text-gray-500 border-t border-white/5 pt-6">
          <p>© 2024 AcompanhanteVIPP - Todos os direitos reservados</p>
        </div>
      </div>
      
      <Footer />
    </div>
  )
}

// ============================================================
// CLIENT DASHBOARD CONTENT
// ============================================================

function ClientDashboardContent({ user }: any) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-dark via-dark-light to-dark">
      <Header />
      <div className="container mx-auto px-4 py-24 max-w-7xl">
        <div className="text-center py-12">
          <h1 className="text-2xl font-bold text-white">👋 Olá, {user?.display_name || user?.name || 'Cliente'}</h1>
          <p className="text-gray-400 mt-2">Dashboard do cliente em desenvolvimento</p>
          <button 
            onClick={() => {
              localStorage.removeItem('userToken')
              localStorage.removeItem('token')
              localStorage.removeItem('userType')
              window.location.href = '/login'
            }}
            className="mt-4 px-6 py-2 bg-red-500/20 text-red-400 rounded-lg hover:bg-red-500/30 transition-all"
          >
            Sair
          </button>
        </div>
      </div>
      <Footer />
    </div>
  )
}