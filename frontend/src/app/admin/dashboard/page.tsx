'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { 
  FiUsers, FiImage, FiDollarSign, FiActivity,
  FiTrendingUp, FiUserCheck, FiUserX, FiEye,
  FiRefreshCw, FiAlertCircle
} from 'react-icons/fi'
import { adminAuth } from '@/lib/auth'

interface Stats {
  totalUsers: number
  totalProfiles: number
  activeBanners: number
  waitingList: number
  verifiedProfiles: number
  activeUsers: number
  totalViews: number
  highlightUsers: number
}

interface RecentActivity {
  id: string
  user: string
  action: string
  time: string
  type: 'media' | 'verification' | 'subscription' | 'profile'
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<Stats>({
    totalUsers: 0,
    totalProfiles: 0,
    activeBanners: 0,
    waitingList: 0,
    verifiedProfiles: 0,
    activeUsers: 0,
    totalViews: 0,
    highlightUsers: 0
  })

  const [recentActivities, setRecentActivities] = useState<RecentActivity[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [lastUpdate, setLastUpdate] = useState(new Date())

  // ✅ CORRIGIDO: URL sem /api no final
  const API_URL = process.env.NEXT_PUBLIC_API_URL || 'https://acompanhantevipp.com/api'

  const loadDashboardData = async () => {
    try {
      setLoading(true)
      setError('')
      
      const token = adminAuth.getToken()
      if (!token) {
        setError('Token não encontrado. Faça login novamente.')
        setLoading(false)
        return
      }


      // ✅ CORRIGIDO: Adicionar /api/ na URL
      const statsResponse = await fetch(`${API_URL}/api/admin/stats`, {
        headers: { 'Authorization': `Bearer ${token}` }
      })

      if (!statsResponse.ok) {
        throw new Error(`Erro ao carregar estatísticas: ${statsResponse.status}`)
      }

      const statsData = await statsResponse.json()

      // ✅ CORRIGIDO: Adicionar /api/ na URL
      let recentUsers: RecentActivity[] = []
      
      try {
        const usersResponse = await fetch(`${API_URL}/admin/users`, {
          headers: { 'Authorization': `Bearer ${token}` }
        })

        if (usersResponse.ok) {
          const usersData = await usersResponse.json()
          
          let usersList: any[] = []
          
          if (usersData && typeof usersData === 'object') {
            if (usersData.success === false) {
              console.warn('⚠️ Erro na API de usuários:', usersData.error)
            } else if (Array.isArray(usersData.users)) {
              usersList = usersData.users
            } else if (Array.isArray(usersData)) {
              usersList = usersData
            } else {
              console.warn('⚠️ usersData não é um array, tentando extrair...')
              usersList = []
            }
          }
          
          
          if (usersList.length > 0) {
            const uniqueUsers = usersList
              .filter((user: any, index: number, self: any[]) => 
                index === self.findIndex((u: any) => u && u.id && u.id === user.id)
              )
              .slice(0, 4)
              .map((u: any) => ({
                id: u?.id || `user-${Date.now()}`,
                user: u?.display_name || u?.profile?.display_name || u?.email?.split('@')[0] || 'Usuário',
                action: u?.user_type === 'admin' ? 'Acesso ao admin' : 
                        u?.user_type === 'acompanhante' ? 'Perfil criado' : 
                        'Usuário registrado',
                time: u?.created_at ? new Date(u.created_at).toLocaleString('pt-BR') : 'Data desconhecida',
                type: 'profile' as const
              }))
            
            recentUsers = uniqueUsers
          }
        } else {
          console.warn('⚠️ Falha ao buscar usuários:', usersResponse.status)
        }
      } catch (usersError) {
        console.warn('⚠️ Erro ao buscar usuários:', usersError)
      }

      const statsDataObj = statsData?.stats || {}
      setStats({
        totalUsers: statsDataObj.totalUsers || statsDataObj.users?.total || 0,
        totalProfiles: statsDataObj.totalProfiles || statsDataObj.profiles?.total || 0,
        activeBanners: statsDataObj.banners?.active || statsDataObj.activeBanners || 0,
        waitingList: statsDataObj.waitingList || 0,
        verifiedProfiles: statsDataObj.profiles?.verified || statsDataObj.verifiedProfiles || 0,
        activeUsers: statsDataObj.users?.active || statsDataObj.activeUsers || 0,
        totalViews: statsDataObj.totalViews || 0,
        highlightUsers: statsDataObj.profiles?.highlighted || statsDataObj.highlightUsers || 0
      })

      setRecentActivities(Array.isArray(recentUsers) ? recentUsers : [])
      setLastUpdate(new Date())

    } catch (error) {
      console.error('❌ Erro ao carregar dashboard:', error)
      setError(error instanceof Error ? error.message : 'Erro ao carregar dados do dashboard')
      setRecentActivities([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadDashboardData()
    const interval = setInterval(loadDashboardData, 60000)
    return () => clearInterval(interval)
  }, [])

  const statCards = [
    { 
      title: 'Total de Usuários', 
      value: stats.totalUsers, 
      icon: <FiUsers size={24} />, 
      color: 'text-blue-400',
      bg: 'bg-blue-400/10',
    },
    { 
      title: 'Perfis Ativos', 
      value: stats.totalProfiles, 
      icon: <FiUserCheck size={24} />, 
      color: 'text-green-400',
      bg: 'bg-green-400/10',
    },
    { 
      title: 'Banners Ativos', 
      value: stats.activeBanners, 
      icon: <FiImage size={24} />, 
      color: 'text-gold',
      bg: 'bg-gold/10',
    },
    { 
      title: 'Lista de Espera', 
      value: stats.waitingList, 
      icon: <FiTrendingUp size={24} />, 
      color: 'text-yellow-400',
      bg: 'bg-yellow-400/10',
    },
    { 
      title: 'Verificados', 
      value: stats.verifiedProfiles, 
      icon: <FiUserCheck size={24} />, 
      color: 'text-purple-400',
      bg: 'bg-purple-400/10',
    },
    { 
      title: 'Em Destaque', 
      value: stats.highlightUsers, 
      icon: <FiEye size={24} />, 
      color: 'text-orange-400',
      bg: 'bg-orange-400/10',
    },
  ]

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-gold border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <div className="text-gold text-xl">Carregando dashboard...</div>
        </div>
      </div>
    )
  }

  return (
    <div>
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8">
        <div>
          <h1 className="text-3xl font-display gold-text font-bold">Dashboard</h1>
          <p className="text-gray-400 text-sm mt-1">Visão geral da plataforma AcompanhanteVip</p>
        </div>
        <div className="flex items-center space-x-3 mt-4 md:mt-0">
          <button
            onClick={loadDashboardData}
            className="flex items-center space-x-2 px-4 py-2 bg-gold/10 hover:bg-gold/20 text-gold rounded-lg transition-colors"
          >
            <FiRefreshCw size={16} className={loading ? 'animate-spin' : ''} />
            <span>Atualizar</span>
          </button>
          <span className="text-xs text-gray-500">
            Última atualização: {lastUpdate.toLocaleString('pt-BR')}
          </span>
        </div>
      </div>

      {error && (
        <div className="bg-red-500/10 border border-red-500/20 text-red-400 px-4 py-3 rounded-lg mb-6 flex items-center space-x-2">
          <FiAlertCircle />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
        {statCards.map((card, index) => (
          <motion.div
            key={index}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05 }}
            className="glass-effect rounded-xl p-6 border border-gold/10 hover:border-gold/30 transition-all duration-300 hover:shadow-lg hover:shadow-gold/5"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-400 text-sm">{card.title}</p>
                <p className="text-2xl font-bold text-white mt-1">{card.value}</p>
              </div>
              <div className={`p-3 rounded-xl ${card.bg} ${card.color}`}>
                {card.icon}
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 glass-effect rounded-xl p-6 border border-gold/10">
          <h2 className="text-xl font-semibold text-gold mb-4">Atividades Recentes</h2>
          <div className="space-y-4">
            {recentActivities.length === 0 ? (
              <p className="text-gray-400 text-center py-8">Nenhuma atividade recente</p>
            ) : (
              recentActivities.map((activity) => (
                <div key={activity.id} className="flex items-start space-x-3 p-3 bg-dark-light/50 rounded-lg hover:bg-dark-light transition-colors">
                  <div className={`w-2 h-2 rounded-full mt-2 ${
                    activity.type === 'media' ? 'bg-blue-400' :
                    activity.type === 'verification' ? 'bg-purple-400' :
                    activity.type === 'subscription' ? 'bg-gold' :
                    'bg-green-400'
                  }`} />
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <span className="text-white font-medium">{activity.user}</span>
                      <span className="text-xs text-gray-500">{activity.time}</span>
                    </div>
                    <p className="text-sm text-gray-400">{activity.action}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="glass-effect rounded-xl p-6 border border-gold/10">
          <h2 className="text-xl font-semibold text-gold mb-4">Ações Rápidas</h2>
          <div className="space-y-3">
            <button 
              onClick={() => window.location.href = '/admin/users'}
              className="w-full btn-gold text-sm py-2.5"
            >
              Gerenciar Usuários
            </button>
            <button 
              onClick={() => window.location.href = '/admin/banners'}
              className="w-full btn-outline-gold text-sm py-2.5"
            >
              Gerenciar Banners
            </button>
            <button 
              onClick={() => window.location.href = '/admin/media'}
              className="w-full btn-outline-gold text-sm py-2.5"
            >
              Moderar Mídia
            </button>
            <button 
              onClick={() => window.location.href = '/admin/plans'}
              className="w-full btn-outline-gold text-sm py-2.5"
            >
              Configurar Planos
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}