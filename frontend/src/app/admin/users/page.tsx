'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { 
  FiSearch, FiUser, FiMail, FiCalendar, FiCheck, FiX,
  FiTrash2, FiEdit2, FiRefreshCw, FiAlertCircle, FiClock,
  FiUsers, FiAward, FiStar, FiDiamond, FiShield, FiSave
} from 'react-icons/fi'
import { adminAuth } from '@/lib/auth'
import { useRouter } from 'next/navigation'

interface User {
  id: string
  email: string
  user_type: string
  is_active: boolean
  is_verified: boolean
  created_at: string
  last_login: string | null
  plan?: string
  plan_expires_at?: string
  profile?: {
    id: string
    display_name: string
    is_visible: boolean
    category?: string
    avatar?: string
    is_highlight?: boolean
    banner_active?: boolean
  }
}

const PLANOS = [
  { value: 'free', label: 'Grátis', color: 'bg-gray-500/20 text-gray-400', icon: '📌', badge: 'gray' },
  { value: 'essencial', label: 'Essencial', color: 'bg-blue-500/20 text-blue-400', icon: '✨', badge: 'blue' },
  { value: 'vip', label: 'VIP', color: 'bg-purple-500/20 text-purple-400', icon: '💎', badge: 'purple' },
  { value: 'premium', label: 'Premium', color: 'bg-gold/20 text-gold', icon: '⭐', badge: 'gold' }
]

const PLAN_OPTIONS = [
  { value: 'free', label: '📌 Grátis' },
  { value: 'essencial', label: '✨ Essencial' },
  { value: 'vip', label: '💎 VIP' },
  { value: 'premium', label: '⭐ Premium' }
]

export default function AdminUsers() {
  const router = useRouter()
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [filterType, setFilterType] = useState('all')
  const [filterStatus, setFilterStatus] = useState('all')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [selectedUser, setSelectedUser] = useState<User | null>(null)
  const [showModal, setShowModal] = useState(false)
  const [showPlanModal, setShowPlanModal] = useState(false)
  const [editForm, setEditForm] = useState({ display_name: '', user_type: '' })
  const [planForm, setPlanForm] = useState({ plan: 'free', plan_expires_at: '' })
  const [refreshKey, setRefreshKey] = useState(0)
  const [savingPlan, setSavingPlan] = useState(false)

  const API_URL = process.env.NEXT_PUBLIC_API_URL || 'https://acompanhantevipp.com/api'

  useEffect(() => {
    if (!adminAuth.isAuthenticated()) {
      router.push('/admin/login')
      return
    }
    loadUsers()
  }, [router, refreshKey])

  // ✅ FUNÇÃO CORRIGIDA: CARREGAR USUÁRIOS E ORDENAR POR DATA (MAIS NOVO PRIMEIRO)
  const loadUsers = async () => {
    try {
      setLoading(true)
      setError('')
      const token = adminAuth.getToken()
      
      if (!token) {
        setError('Token não encontrado. Faça login novamente.')
        return
      }
      
      const response = await fetch(`${API_URL}/api/admin/users`, {
        headers: { 'Authorization': `Bearer ${token}` }
      })

      if (response.ok) {
        const data = await response.json()
        
        const usersList = (data.users || data.data || []).map((user: any) => {
          let createdAt = user.created_at || user.createdAt || user.register_date
          
          if (createdAt && typeof createdAt === 'object') {
            createdAt = createdAt.toISOString ? createdAt.toISOString() : null
          }
          
          if (!createdAt || createdAt === '' || createdAt === 'null' || createdAt === 'undefined') {
            createdAt = null
          }
          
          let lastLogin = user.last_login || user.lastLogin || user.last_login_at || null
          if (lastLogin && typeof lastLogin === 'object') {
            lastLogin = lastLogin.toISOString ? lastLogin.toISOString() : null
          }
          if (lastLogin === '' || lastLogin === 'null') {
            lastLogin = null
          }
          
          return {
            ...user,
            created_at: createdAt,
            last_login: lastLogin,
            plan: user.plan || 'free',
            plan_expires_at: user.plan_expires_at || null
          }
        })
        
        // Remover duplicatas
        const uniqueUsers = usersList.filter((user: any, index: number, self: any[]) => 
          index === self.findIndex((u: any) => u.id === user.id)
        )
        
        // 🔥 ORDENAR POR DATA DE CRIAÇÃO (MAIS NOVO PRIMEIRO)
        const sortedUsers = uniqueUsers.sort((a: any, b: any) => {
          const dateA = a.created_at ? new Date(a.created_at).getTime() : 0
          const dateB = b.created_at ? new Date(b.created_at).getTime() : 0
          return dateB - dateA // Mais novo primeiro
        })
        
        setUsers(sortedUsers)
      } else if (response.status === 401) {
        setError('Sessão expirada. Faça login novamente.')
        adminAuth.removeToken()
        router.push('/admin/login')
      } else {
        const errorData = await response.json()
        setError(errorData.error || 'Erro ao carregar usuários')
      }
    } catch (error) {
      console.error('❌ Erro:', error)
      setError('Erro ao carregar usuários.')
    } finally {
      setLoading(false)
    }
  }

  const formatDate = (date: any) => {
    if (!date || date === '' || date === 'null' || date === 'undefined') {
      return 'Data não disponível'
    }
    
    try {
      if (date instanceof Date) {
        return date.toLocaleDateString('pt-BR', {
          day: '2-digit',
          month: '2-digit',
          year: 'numeric'
        })
      }
      
      if (typeof date === 'string') {
        const parsedDate = new Date(date)
        if (isNaN(parsedDate.getTime())) {
          return 'Data inválida'
        }
        return parsedDate.toLocaleDateString('pt-BR', {
          day: '2-digit',
          month: '2-digit',
          year: 'numeric'
        })
      }
      
      if (typeof date === 'object' && date !== null) {
        const dateStr = JSON.stringify(date)
        if (dateStr === '{}' || dateStr === 'null') {
          return 'Data não disponível'
        }
        const parsedDate = new Date(date)
        if (!isNaN(parsedDate.getTime())) {
          return parsedDate.toLocaleDateString('pt-BR', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric'
          })
        }
      }
      
      return 'Data inválida'
    } catch (error) {
      console.error('❌ Erro ao formatar data:', error)
      return 'Data inválida'
    }
  }

  const handleEditPlan = (user: User) => {
    setSelectedUser(user)
    setPlanForm({
      plan: user.plan || 'free',
      plan_expires_at: user.plan_expires_at || ''
    })
    setShowPlanModal(true)
    setError('')
  }

  const handleSavePlan = async () => {
    if (!selectedUser) return

    setSavingPlan(true)
    setError('')
    setSuccess('')

    try {
      const token = adminAuth.getToken()
      if (!token) {
        setError('Token não encontrado.')
        return
      }

      const payload = {
        plan: planForm.plan,
        plan_expires_at: planForm.plan_expires_at || null
      }

      const response = await fetch(`${API_URL}/api/admin/users/${selectedUser.id}/plan`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      })

      if (response.ok) {
        const data = await response.json()
        
        const planLabel = PLANOS.find(p => p.value === planForm.plan)?.label || planForm.plan
        setSuccess(`✅ Plano atualizado para ${planLabel}`)
        setTimeout(() => setSuccess(''), 3000)
        setShowPlanModal(false)
        setRefreshKey(prev => prev + 1)
      } else if (response.status === 401) {
        setError('Sessão expirada.')
        adminAuth.removeToken()
        router.push('/admin/login')
      } else {
        const errorData = await response.json()
        setError(errorData.error || 'Erro ao atualizar plano')
      }
    } catch (error: any) {
      console.error('❌ Erro:', error)
      setError(error.message || 'Erro ao atualizar plano')
    } finally {
      setSavingPlan(false)
    }
  }

  const handleToggleActive = async (userId: string) => {
    try {
      const token = adminAuth.getToken()
      if (!token) {
        setError('Token não encontrado.')
        return
      }
      
      const user = users.find(u => u.id === userId)
      if (!user) return

      const currentStatus = user.is_active ?? true
      const newStatus = !currentStatus
      
      const response = await fetch(`${API_URL}/api/admin/users/${userId}/toggle`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ is_active: newStatus })
      })

      if (response.ok) {
        setUsers(prevUsers => 
          prevUsers.map(u => {
            if (u.id === userId) {
              return {
                ...u,
                is_active: newStatus,
                profile: {
                  ...u.profile,
                  id: u.profile?.id || '',
                  display_name: u.profile?.display_name || 'Sem nome',
                  is_visible: newStatus,
                  category: u.profile?.category || 'mulher',
                  avatar: u.profile?.avatar || '/images/avatars/default-avatar.svg'
                }
              }
            }
            return u
          })
        )
        setSuccess(`✅ Usuário ${newStatus ? 'ativado' : 'desativado'}!`)
        setTimeout(() => setSuccess(''), 3000)
      } else {
        const errorData = await response.json()
        setError(errorData.error || 'Erro ao alterar status')
      }
    } catch (error) {
      console.error('❌ Erro:', error)
      setError('Erro ao alterar status')
    }
  }

  const handleToggleVerified = async (userId: string, currentStatus: boolean) => {
    try {
      const token = adminAuth.getToken()
      if (!token) {
        setError('Token não encontrado.')
        return
      }
      
      const newStatus = !currentStatus
      
      const response = await fetch(`${API_URL}/api/admin/users/${userId}/verify`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ is_verified: newStatus })
      })

      if (response.ok) {
        setUsers(prev => prev.map(u => 
          u.id === userId ? { ...u, is_verified: newStatus } : u
        ))
        setSuccess(`✅ Usuário ${newStatus ? 'verificado' : 'desverificado'}!`)
        setTimeout(() => setSuccess(''), 3000)
      } else {
        const errorData = await response.json()
        setError(errorData.error || 'Erro ao verificar usuário')
      }
    } catch (error) {
      console.error('❌ Erro:', error)
      setError('Erro ao verificar usuário')
    }
  }

  const handleDeleteUser = async (userId: string, userName: string) => {
    if (!confirm(`Tem certeza que deseja excluir o usuário "${userName}"?`)) return
    
    try {
      const token = adminAuth.getToken()
      if (!token) {
        setError('Token não encontrado.')
        return
      }
      
      const response = await fetch(`${API_URL}/api/admin/users/${userId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      })

      if (response.ok) {
        setSuccess(`✅ Usuário "${userName}" excluído!`)
        setRefreshKey(prev => prev + 1)
        setTimeout(() => setSuccess(''), 3000)
      } else {
        const errorData = await response.json()
        setError(errorData.error || 'Erro ao excluir usuário')
      }
    } catch (error) {
      console.error('❌ Erro:', error)
      setError('Erro ao excluir usuário')
    }
  }

  const handleEditUser = (user: User) => {
    setSelectedUser(user)
    setEditForm({
      display_name: user.profile?.display_name || '',
      user_type: user.user_type || 'user'
    })
    setShowModal(true)
  }

  const handleSaveEdit = async () => {
    if (!selectedUser) return
    
    try {
      const token = adminAuth.getToken()
      if (!token) {
        setError('Token não encontrado.')
        return
      }
      
      const response = await fetch(`${API_URL}/api/admin/users/${selectedUser.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          display_name: editForm.display_name,
          user_type: editForm.user_type
        })
      })

      if (response.ok) {
        setSuccess('✅ Usuário atualizado!')
        setShowModal(false)
        setRefreshKey(prev => prev + 1)
        setTimeout(() => setSuccess(''), 3000)
      } else {
        const errorData = await response.json()
        setError(errorData.error || 'Erro ao atualizar usuário')
      }
    } catch (error) {
      console.error('❌ Erro:', error)
      setError('Erro ao atualizar usuário')
    }
  }

  const getPlanBadge = (plan: string) => {
    const planData = PLANOS.find(p => p.value === plan)
    if (!planData) return { label: 'Grátis', color: 'bg-gray-500/20 text-gray-400', icon: '📌' }
    return planData
  }

  // 🔥 FILTRAR USUÁRIOS (já ordenados)
  const filteredUsers = users.filter(user => {
    const matchesSearch = 
      user.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.profile?.display_name?.toLowerCase().includes(searchTerm.toLowerCase())
    
    const matchesType = filterType === 'all' || user.user_type === filterType
    const matchesStatus = filterStatus === 'all' || 
      (filterStatus === 'active' && user.is_active === true) ||
      (filterStatus === 'inactive' && user.is_active === false)
    
    return matchesSearch && matchesType && matchesStatus
  })

  const stats = {
    total: users.length,
    active: users.filter(u => u.is_active === true).length,
    inactive: users.filter(u => u.is_active === false).length,
    admins: users.filter(u => u.user_type === 'admin').length
  }

  if (loading && users.length === 0) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-gold border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <div className="text-gold text-xl">Carregando...</div>
        </div>
      </div>
    )
  }

  return (
    <div>
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6">
        <div>
          <h1 className="text-3xl font-display gold-text font-bold flex items-center space-x-2">
            <FiUsers className="text-gold" />
            <span>Usuários</span>
          </h1>
          <p className="text-gray-400 text-sm">Gerencie todos os usuários e seus planos</p>
        </div>
        <button onClick={loadUsers} className="flex items-center space-x-2 px-4 py-2 bg-gold/10 hover:bg-gold/20 text-gold rounded-lg">
          <FiRefreshCw className={loading ? 'animate-spin' : ''} size={16} />
          <span>Atualizar</span>
        </button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <div className="glass-effect rounded-xl p-4 border border-gold/10">
          <p className="text-sm text-gray-400">Total</p>
          <p className="text-2xl font-bold text-white">{stats.total}</p>
        </div>
        <div className="glass-effect rounded-xl p-4 border border-green-500/20">
          <p className="text-sm text-gray-400">Ativos</p>
          <p className="text-2xl font-bold text-green-400">{stats.active}</p>
        </div>
        <div className="glass-effect rounded-xl p-4 border border-red-500/20">
          <p className="text-sm text-gray-400">Inativos</p>
          <p className="text-2xl font-bold text-red-400">{stats.inactive}</p>
        </div>
        <div className="glass-effect rounded-xl p-4 border border-purple-500/20">
          <p className="text-sm text-gray-400">Admins</p>
          <p className="text-2xl font-bold text-purple-400">{stats.admins}</p>
        </div>
      </div>

      {error && (
        <div className="bg-red-500/10 border border-red-500/20 text-red-400 px-4 py-3 rounded-lg mb-4">
          {error}
        </div>
      )}

      {success && (
        <div className="bg-green-500/10 border border-green-500/20 text-green-400 px-4 py-3 rounded-lg mb-4">
          {success}
        </div>
      )}

      <div className="glass-effect rounded-xl p-4 border border-gold/10 mb-6">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1 relative">
            <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Buscar por email ou nome..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-dark/50 border border-gold/20 rounded-lg text-white focus:border-gold focus:outline-none"
            />
          </div>
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="px-4 py-2 bg-dark/50 border border-gold/20 rounded-lg text-white focus:border-gold focus:outline-none"
          >
            <option value="all">Todos</option>
            <option value="user">Usuários</option>
            <option value="admin">Admins</option>
          </select>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-4 py-2 bg-dark/50 border border-gold/20 rounded-lg text-white focus:border-gold focus:outline-none"
          >
            <option value="all">Todos</option>
            <option value="active">Ativos</option>
            <option value="inactive">Inativos</option>
          </select>
        </div>
      </div>

      <div className="space-y-3">
        {filteredUsers
          .filter((user, index, self) => 
            index === self.findIndex((u) => u.id === user.id)
          )
          .map((user) => {
            const planInfo = getPlanBadge(user.plan || 'free')
            return (
              <div key={user.id} className="glass-effect rounded-xl p-4 border border-gold/10 hover:border-gold/30 transition-all">
                <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                  <div className="flex items-start space-x-4">
                    <div className="w-10 h-10 rounded-full bg-gold/20 flex items-center justify-center">
                      <FiUser className="text-gold" />
                    </div>
                    <div>
                      <div className="flex items-center space-x-2 flex-wrap gap-1">
                        <span className="text-white font-medium">
                          {user.profile?.display_name || 'Sem nome'}
                        </span>
                        <span className="text-xs text-gray-500">#{user.id.slice(0, 8)}</span>
                        <span className={`text-xs px-2 py-0.5 rounded-full ${planInfo.color}`}>
                          {planInfo.icon} {planInfo.label}
                        </span>
                      </div>
                      <div className="text-sm text-gray-400 flex items-center space-x-2">
                        <FiMail size={14} />
                        <span>{user.email}</span>
                      </div>
                      <div className="text-xs text-gray-500 mt-1 flex flex-wrap items-center gap-2">
                        <span className="flex items-center space-x-1">
                          <FiCalendar size={12} />
                          <span>Cadastro: {formatDate(user.created_at)}</span>
                        </span>
                        {user.last_login && (
                          <span className="flex items-center space-x-1">
                            <FiClock size={12} />
                            <span>Último login: {formatDate(user.last_login)}</span>
                          </span>
                        )}
                        {user.plan_expires_at && user.plan_expires_at !== 'null' ? (
                          <span className="flex items-center space-x-1">
                            <FiClock size={12} className="text-gold" />
                            <span className="text-gold">Expira: {formatDate(user.plan_expires_at)}</span>
                          </span>
                        ) : (
                          <span className="flex items-center space-x-1">
                            <FiClock size={12} className="text-gray-500" />
                            <span className="text-gray-500">Nunca expira</span>
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      user.user_type === 'admin' 
                        ? 'bg-purple-500/20 text-purple-400'
                        : 'bg-gray-500/20 text-gray-400'
                    }`}>
                      {user.user_type === 'admin' ? '👑 Admin' : '👤 Usuário'}
                    </span>

                    {user.user_type !== 'admin' && (
                      <button
                        onClick={() => handleEditPlan(user)}
                        className="px-2 py-1 rounded-full text-xs font-medium bg-gold/20 text-gold hover:bg-gold/30 transition-all flex items-center space-x-1"
                      >
                        <FiAward size={12} />
                        <span>Plano</span>
                      </button>
                    )}

                    <button
                      onClick={() => handleToggleVerified(user.id, user.is_verified)}
                      className={`px-2 py-1 rounded-full text-xs font-medium flex items-center space-x-1 ${
                        user.is_verified
                          ? 'bg-green-500/20 text-green-400'
                          : 'bg-yellow-500/20 text-yellow-400'
                      }`}
                    >
                      {user.is_verified ? <FiCheck size={12} /> : <FiX size={12} />}
                      <span>{user.is_verified ? 'Verificado' : 'Pendente'}</span>
                    </button>

                    <button
                      onClick={() => handleToggleActive(user.id)}
                      className={`px-2 py-1 rounded-full text-xs font-medium flex items-center space-x-1 transition-all ${
                        user.is_active
                          ? 'bg-green-500/20 text-green-400 hover:bg-green-500/30'
                          : 'bg-red-500/20 text-red-400 hover:bg-red-500/30'
                      }`}
                    >
                      {user.is_active ? <FiCheck size={12} /> : <FiX size={12} />}
                      <span>{user.is_active ? 'Ativo' : 'Inativo'}</span>
                    </button>

                    <button
                      onClick={() => handleEditUser(user)}
                      className="p-2 text-blue-400/60 hover:text-blue-400 hover:bg-blue-500/10 rounded-lg"
                    >
                      <FiEdit2 size={18} />
                    </button>

                    {user.user_type !== 'admin' && (
                      <button
                        onClick={() => handleDeleteUser(user.id, user.profile?.display_name || user.email)}
                        className="p-2 text-red-400/60 hover:text-red-400 hover:bg-red-500/10 rounded-lg"
                      >
                        <FiTrash2 size={18} />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )
          })}

        {filteredUsers.length === 0 && (
          <div className="text-center py-12">
            <p className="text-gray-400 text-lg">Nenhum usuário encontrado</p>
          </div>
        )}
      </div>

      {/* Modal Editar Usuário */}
      {showModal && selectedUser && (
        <div className="fixed inset-0 bg-dark/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="glass-effect rounded-2xl p-6 max-w-md w-full border border-gold/10"
          >
            <h2 className="text-2xl font-display text-gold font-bold mb-4">Editar Usuário</h2>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm text-gray-400 mb-1">Nome</label>
                <input
                  type="text"
                  className="w-full input-dark"
                  value={editForm.display_name}
                  onChange={(e) => setEditForm(prev => ({ ...prev, display_name: e.target.value }))}
                />
              </div>
              
              <div>
                <label className="block text-sm text-gray-400 mb-1">Tipo</label>
                <select
                  className="w-full input-dark"
                  value={editForm.user_type}
                  onChange={(e) => setEditForm(prev => ({ ...prev, user_type: e.target.value }))}
                >
                  <option value="user">Usuário</option>
                  <option value="admin">Admin</option>
                </select>
              </div>

              <div className="flex space-x-3 pt-4">
                <button onClick={() => setShowModal(false)} className="flex-1 btn-outline-gold text-sm py-2.5">
                  Cancelar
                </button>
                <button onClick={handleSaveEdit} className="flex-1 btn-gold text-sm py-2.5">
                  Salvar
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}

      {/* Modal Editar Plano */}
      {showPlanModal && selectedUser && (
        <div className="fixed inset-0 bg-dark/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="glass-effect rounded-2xl p-6 max-w-md w-full border border-gold/10"
          >
            <h2 className="text-2xl font-display text-gold font-bold mb-2">Editar Plano</h2>
            <p className="text-sm text-gray-400 mb-4">
              Usuário: <span className="text-white font-medium">{selectedUser.profile?.display_name || selectedUser.email}</span>
            </p>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm text-gray-400 mb-1">Plano</label>
                <select
                  className="w-full input-dark"
                  value={planForm.plan}
                  onChange={(e) => setPlanForm(prev => ({ ...prev, plan: e.target.value }))}
                >
                  {PLAN_OPTIONS.map(option => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
                <p className="text-xs text-gray-500 mt-1">
                  {planForm.plan === 'free' && '📌 Sem benefícios especiais'}
                  {planForm.plan === 'essencial' && '✨ WhatsApp + Selo Verificado'}
                  {planForm.plan === 'vip' && '💎 Destaque + WhatsApp + Selo'}
                  {planForm.plan === 'premium' && '⭐ Todos os benefícios + Banner'}
                </p>
              </div>

              <div>
                <label className="block text-sm text-gray-400 mb-1">Data de Expiração</label>
                <input
                  type="datetime-local"
                  className="w-full input-dark"
                  value={planForm.plan_expires_at || ''}
                  onChange={(e) => setPlanForm(prev => ({ ...prev, plan_expires_at: e.target.value }))}
                />
                <p className="text-xs text-gray-500 mt-1">
                  Deixe em branco para SEM EXPIRAÇÃO (Nunca expira)
                </p>
              </div>

              {error && (
                <div className="bg-red-500/10 border border-red-500/20 text-red-400 px-3 py-2 rounded-lg text-sm">
                  {error}
                </div>
              )}

              <div className="flex space-x-3 pt-4">
                <button 
                  onClick={() => setShowPlanModal(false)} 
                  className="flex-1 btn-outline-gold text-sm py-2.5"
                >
                  Cancelar
                </button>
                <button 
                  onClick={handleSavePlan} 
                  disabled={savingPlan}
                  className="flex-1 btn-gold text-sm py-2.5 disabled:opacity-50 flex items-center justify-center space-x-2"
                >
                  {savingPlan ? (
                    <>
                      <div className="w-4 h-4 border-2 border-dark border-t-transparent rounded-full animate-spin" />
                      <span>Salvando...</span>
                    </>
                  ) : (
                    <>
                      <FiSave size={16} />
                      <span>Salvar Plano</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  )
}