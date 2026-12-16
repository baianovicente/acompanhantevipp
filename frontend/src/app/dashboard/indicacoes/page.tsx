'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { 
  FiUser, FiDollarSign, FiTrendingUp, FiAward, FiShare2, 
  FiCopy, FiCheck, FiUsers, FiArrowLeft, FiGift,
  FiClock, FiXCircle, FiExternalLink, FiTarget, FiHome
} from 'react-icons/fi'
import { FaWhatsapp, FaTelegram, FaTwitter, FaFacebook } from 'react-icons/fa'
import Header from '@/components/common/Header'
import Footer from '@/components/common/Footer'
import api from '@/lib/api'

interface ReferralStats {
  total: number
  pending: number
  active: number
  completed: number
  canceled: number
  bonus_paid: number
  total_earned: number
  referral_code: string
  referral_link: string
  goal: number
  goal_progress: number
  goal_reached: boolean
  goal_bonus: number
  goal_message: string
}

interface Referral {
  id: string
  referred_email: string
  referred_name?: string
  status: string
  bonus_amount: number
  bonus_paid: number
  created_at: string
  formatted_date: string
}

export default function IndicacoesPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState<ReferralStats | null>(null)
  const [referrals, setReferrals] = useState<Referral[]>([])
  const [copied, setCopied] = useState(false)
  const [activeTab, setActiveTab] = useState('indicacoes')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const token = localStorage.getItem('token') || localStorage.getItem('userToken')
    
    if (!token) {
      router.push('/login')
      return
    }
    
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      setLoading(true)
      setError(null)
      
      
      const statsRes = await api.get('/referrals/stats')
      
      if (statsRes.data.success) {
        setStats(statsRes.data.data)
      } else {
        setError(statsRes.data.message || 'Erro ao carregar estatísticas')
      }

      const listRes = await api.get('/referrals/list?limit=50')
      
      if (listRes.data.success) {
        setReferrals(listRes.data.data.referrals || [])
      }
      
    } catch (error: any) {
      console.error('❌ Erro ao buscar dados:', error)
      
      if (error.response?.status === 401) {
        localStorage.removeItem('token')
        localStorage.removeItem('userToken')
        router.push('/login')
        return
      }
      
      setError(error.response?.data?.message || error.message || 'Erro ao carregar dados')
    } finally {
      setLoading(false)
    }
  }

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 3000)
    } catch (error) {
      console.error('Erro ao copiar:', error)
    }
  }

  const getStatusBadge = (status: string) => {
    const styles: Record<string, string> = {
      pending: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
      active: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
      completed: 'bg-green-500/20 text-green-400 border-green-500/30',
      canceled: 'bg-red-500/20 text-red-400 border-red-500/30'
    }
    const labels: Record<string, string> = {
      pending: '⏳ Pendente',
      active: '🔄 Ativo',
      completed: '✅ Concluído',
      canceled: '❌ Cancelado'
    }
    return {
      className: styles[status] || 'bg-gray-500/20 text-gray-400 border-gray-500/30',
      label: labels[status] || status
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-dark">
        <Header />
        <div className="flex items-center justify-center h-[70vh] pt-20">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gold mx-auto"></div>
            <p className="mt-4 text-gray-400">Carregando suas indicações...</p>
          </div>
        </div>
        <Footer />
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen bg-dark">
        <Header />
        <div className="flex items-center justify-center h-[70vh] pt-20">
          <div className="text-center max-w-md mx-auto px-4">
            <div className="text-red-400 text-6xl mb-4">⚠️</div>
            <h2 className="text-xl font-bold text-white mb-2">Erro ao carregar</h2>
            <p className="text-gray-400">{error}</p>
            <button
              onClick={() => fetchData()}
              className="mt-4 px-6 py-2 bg-gold text-dark rounded-lg hover:bg-yellow-400 transition-colors font-medium"
            >
              Tentar novamente
            </button>
          </div>
        </div>
        <Footer />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-dark">
      <Header />
      
      {/* Container principal com padding-top para compensar o header fixo */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pt-24 md:pt-28">
        {/* Header com Voltar - AGORA VAI PARA HOME */}
        <div className="flex items-center gap-4 mb-8">
          <button
            onClick={() => router.push('/')}
            className="p-2 bg-dark-light/50 rounded-lg hover:bg-dark-light transition-colors border border-white/5 group"
            title="Voltar para a página inicial"
          >
            <FiArrowLeft className="w-5 h-5 text-gray-400 group-hover:text-gold transition-colors" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-white">Sistema de Indicação</h1>
            <p className="text-gray-400 text-sm">
              Indique {stats?.goal || 10} amigos e ganhe R$ {stats?.goal_bonus || 100},00!
            </p>
          </div>
        </div>

        {/* Meta de Indicação - Destaque */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className={`rounded-2xl p-6 mb-8 border-2 ${
            stats?.goal_reached 
              ? 'bg-green-900/30 border-green-500/50' 
              : 'bg-gradient-to-r from-purple-900/30 to-blue-900/30 border-purple-500/30'
          }`}
        >
          <div className="flex items-center gap-3 mb-2">
            <FiTarget className={`w-6 h-6 ${stats?.goal_reached ? 'text-green-400' : 'text-purple-400'}`} />
            <h3 className="font-semibold text-white">
              {stats?.goal_reached ? '🎉 Meta Alcançada!' : '🎯 Meta de Indicações'}
            </h3>
          </div>
          
          <p className="text-sm text-gray-300 mb-3">
            {stats?.goal_message || `Indique ${stats?.goal || 10} amigos para ganhar R$ ${stats?.goal_bonus || 100},00`}
          </p>

          {/* Barra de Progresso */}
          <div className="flex items-center gap-4">
            <div className="flex-1">
              <div className="w-full h-3 bg-dark rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.min(stats?.goal_progress || 0, 100)}%` }}
                  transition={{ duration: 0.8 }}
                  className={`h-full rounded-full ${
                    stats?.goal_reached 
                      ? 'bg-gradient-to-r from-green-500 to-emerald-400' 
                      : 'bg-gradient-to-r from-purple-500 to-blue-500'
                  }`}
                />
              </div>
            </div>
            <div className="flex-shrink-0">
              <span className="text-sm font-semibold text-white">
                {stats?.active || 0}/{stats?.goal || 10}
              </span>
            </div>
          </div>

          {stats?.goal_reached && (
            <div className="mt-3 flex items-center gap-2 text-green-400 text-sm">
              <FiCheck className="w-4 h-4" />
              <span>🎉 Parabéns! Você ganhou R$ {stats?.goal_bonus || 100},00!</span>
            </div>
          )}
        </motion.div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <motion.div
            whileHover={{ y: -5 }}
            className="bg-dark-light/50 backdrop-blur-sm rounded-2xl p-6 border border-white/5 hover:border-gold/20 transition-all duration-300"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-400">Total de Indicações</p>
                <p className="text-2xl font-bold text-white mt-1">{stats?.total || 0}</p>
              </div>
              <div className="p-3 rounded-xl bg-purple-500/20">
                <FiUsers className="w-5 h-5 text-purple-400" />
              </div>
            </div>
          </motion.div>

          <motion.div
            whileHover={{ y: -5 }}
            className="bg-dark-light/50 backdrop-blur-sm rounded-2xl p-6 border border-white/5 hover:border-gold/20 transition-all duration-300"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-400">Ativas</p>
                <p className="text-2xl font-bold text-blue-400 mt-1">{stats?.active || 0}</p>
              </div>
              <div className="p-3 rounded-xl bg-blue-500/20">
                <FiTrendingUp className="w-5 h-5 text-blue-400" />
              </div>
            </div>
          </motion.div>

          <motion.div
            whileHover={{ y: -5 }}
            className="bg-dark-light/50 backdrop-blur-sm rounded-2xl p-6 border border-white/5 hover:border-gold/20 transition-all duration-300"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-400">Concluídas</p>
                <p className="text-2xl font-bold text-green-400 mt-1">{stats?.completed || 0}</p>
              </div>
              <div className="p-3 rounded-xl bg-green-500/20">
                <FiCheck className="w-5 h-5 text-green-400" />
              </div>
            </div>
          </motion.div>

          <motion.div
            whileHover={{ y: -5 }}
            className="bg-dark-light/50 backdrop-blur-sm rounded-2xl p-6 border border-white/5 hover:border-gold/20 transition-all duration-300"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-400">Total Ganho</p>
                <p className="text-2xl font-bold text-gold mt-1">
                  R$ {stats?.total_earned?.toFixed(2) || '0,00'}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-gold/20">
                <FiDollarSign className="w-5 h-5 text-gold" />
              </div>
            </div>
          </motion.div>
        </div>

        {/* Link de Indicação */}
        {stats?.referral_link && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-gradient-to-r from-purple-900/30 to-blue-900/30 rounded-2xl p-6 mb-8 border border-purple-500/30"
          >
            <div className="flex items-center gap-2 mb-2">
              <FiGift className="w-5 h-5 text-purple-400" />
              <h3 className="font-semibold text-white">Seu Link de Indicação</h3>
            </div>
            <p className="text-sm text-gray-400 mb-3">
              Compartilhe este link e ganhe R$ {stats?.goal_bonus || 100},00 quando atingir {stats?.goal || 10} indicações ativas!
            </p>
            <div className="flex flex-col sm:flex-row gap-2">
              <div className="flex-1 bg-dark rounded-lg px-4 py-2 flex items-center border border-white/10">
                <span className="text-sm text-gray-300 truncate">{stats.referral_link}</span>
              </div>
              <button
                onClick={() => copyToClipboard(stats.referral_link!)}
                className="flex items-center justify-center gap-2 px-4 py-2 bg-gold text-dark rounded-lg hover:bg-yellow-400 transition-colors font-medium"
              >
                {copied ? <FiCheck className="w-4 h-4" /> : <FiCopy className="w-4 h-4" />}
                {copied ? 'Copiado!' : 'Copiar Link'}
              </button>
            </div>
            
            {/* Botões de Compartilhamento */}
            <div className="flex flex-wrap gap-2 mt-3">
              <a
                href={`https://api.whatsapp.com/send?text=${encodeURIComponent(`🎯 Indique 10 amigos e ganhe R$ 100,00! Use meu link para se cadastrar no AcompanhanteVIPP: ${stats.referral_link}`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-sm"
              >
                <FaWhatsapp className="w-4 h-4" />
                WhatsApp
              </a>
              <a
                href={`https://t.me/share/url?url=${encodeURIComponent(stats.referral_link)}&text=${encodeURIComponent('Indique 10 amigos e ganhe R$ 100,00 no AcompanhanteVIPP!')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm"
              >
                <FaTelegram className="w-4 h-4" />
                Telegram
              </a>
              <a
                href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(`🎯 Indique 10 amigos e ganhe R$ 100,00! ${stats.referral_link}`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 px-4 py-2 bg-gray-800 text-white rounded-lg hover:bg-gray-700 transition-colors text-sm"
              >
                <FaTwitter className="w-4 h-4" />
                Twitter
              </a>
              <a
                href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(stats.referral_link)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 px-4 py-2 bg-blue-800 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm"
              >
                <FaFacebook className="w-4 h-4" />
                Facebook
              </a>
            </div>
          </motion.div>
        )}

        {/* Tabs */}
        <div className="flex gap-2 mb-6 border-b border-white/10">
          <button
            onClick={() => setActiveTab('indicacoes')}
            className={`px-4 py-2 font-medium text-sm transition-colors ${
              activeTab === 'indicacoes'
                ? 'text-gold border-b-2 border-gold'
                : 'text-gray-400 hover:text-gray-300'
            }`}
          >
            <FiUsers className="w-4 h-4 inline mr-1" />
            Minhas Indicações
          </button>
          <button
            onClick={() => setActiveTab('ranking')}
            className={`px-4 py-2 font-medium text-sm transition-colors ${
              activeTab === 'ranking'
                ? 'text-gold border-b-2 border-gold'
                : 'text-gray-400 hover:text-gray-300'
            }`}
          >
            <FiAward className="w-4 h-4 inline mr-1" />
            Ranking
          </button>
        </div>

        {/* Lista de Indicações */}
        {activeTab === 'indicacoes' && (
          <div className="bg-dark-light/50 backdrop-blur-sm rounded-2xl border border-white/5 overflow-hidden">
            {referrals.length === 0 ? (
              <div className="text-center py-12">
                <FiUsers className="w-16 h-16 text-gray-600 mx-auto mb-4" />
                <p className="text-gray-400">Você ainda não tem indicações</p>
                <p className="text-sm text-gray-500 mt-1">
                  Compartilhe seu link para começar a ganhar!
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-dark">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                        Email
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                        Status
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                        Bônus
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                        Data
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {referrals.map((ref) => {
                      const status = getStatusBadge(ref.status)
                      return (
                        <tr key={ref.id} className="hover:bg-white/5 transition-colors">
                          <td className="px-6 py-4 text-sm text-gray-300">
                            {ref.referred_email || 'N/A'}
                          </td>
                          <td className="px-6 py-4">
                            <span className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full border ${status.className}`}>
                              {status.label}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-sm text-gray-300">
                            R$ {ref.bonus_amount?.toFixed(2) || '0,00'}
                            {ref.bonus_paid === 1 && (
                              <span className="ml-1 text-green-400 text-xs">✓ Pago</span>
                            )}
                          </td>
                          <td className="px-6 py-4 text-sm text-gray-500">
                            {ref.formatted_date || new Date(ref.created_at).toLocaleDateString('pt-BR')}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Ranking */}
        {activeTab === 'ranking' && (
          <div className="bg-dark-light/50 backdrop-blur-sm rounded-2xl border border-white/5 p-6">
            <div className="text-center py-8">
              <FiAward className="w-16 h-16 text-gray-600 mx-auto mb-4" />
              <p className="text-gray-400">📊 Ranking de indicações</p>
              <p className="text-sm text-gray-500 mt-1">
                Em breve você poderá ver os melhores indicadores!
              </p>
            </div>
          </div>
        )}

        {/* Informações */}
        <div className="mt-8 bg-blue-900/20 rounded-2xl p-4 border border-blue-500/20">
          <div className="flex items-start gap-3">
            <div className="flex-shrink-0 mt-0.5">
              <div className="w-8 h-8 bg-blue-500/20 rounded-full flex items-center justify-center">
                <span className="text-blue-400 text-lg">ℹ️</span>
              </div>
            </div>
            <div>
              <h4 className="font-semibold text-white text-sm">Como funciona o sistema de indicação?</h4>
              <ul className="text-sm text-gray-400 mt-1 list-disc list-inside space-y-1">
                <li>Compartilhe seu link exclusivo com amigos</li>
                <li>Cada amigo que se cadastrar e contratar um plano vira uma indicação ativa</li>
                <li>Quando você atingir <strong>10 indicações ativas</strong>, ganha <strong>R$ 100,00</strong></li>
                <li>O bônus é creditado automaticamente na sua carteira</li>
                <li>Quanto mais indicações, mais perto você fica do bônus!</li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  )
}