'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { 
  FiPlus, FiEdit, FiTrash2, FiToggleLeft, FiToggleRight,
  FiMessageCircle, FiShield, FiImage, FiCamera, FiSave,
  FiAlertCircle, FiCheck, FiX, FiStar, FiAward, FiTrendingUp,
  FiZap, FiDollarSign, FiUser, FiGlobe
} from 'react-icons/fi'
import { adminAuth } from '@/lib/auth'

interface Plan {
  id: string
  name: string
  price: number
  whatsapp: boolean
  verified: boolean
  banner: boolean
  photos: number
  isActive: boolean
  period: string
  description: string
}

const PLAN_ORDER: { [key: string]: number } = {
  basic: 0,
  essential: 1,
  premium: 2,
  vip: 3
}

const DEFAULT_PLANS: Plan[] = [
  {
    id: 'basic',
    name: 'Básico',
    price: 0,
    whatsapp: false,
    verified: false,
    banner: false,
    photos: 5,
    isActive: true,
    period: 'mês',
    description: 'Comece sua jornada'
  },
  {
    id: 'essential',
    name: 'Essencial',
    price: 19.90,
    whatsapp: true,
    verified: false,
    banner: false,
    photos: 10,
    isActive: true,
    period: 'mês',
    description: 'Dê o próximo passo'
  },
  {
    id: 'premium',
    name: 'Premium',
    price: 89.90,
    whatsapp: true,
    verified: true,
    banner: false,
    photos: 20,
    isActive: true,
    period: 'mês',
    description: 'Para se destacar'
  },
  {
    id: 'vip',
    name: 'VIP',
    price: 199.90,
    whatsapp: true,
    verified: true,
    banner: true,
    photos: 999,
    isActive: true,
    period: 'mês',
    description: 'O máximo em visibilidade'
  }
]

const PLAN_ICONS: { [key: string]: { icon: JSX.Element; bg: string; border: string; text: string; label: string } } = {
  basic: {
    icon: <FiUser className="w-8 h-8" />,
    bg: 'bg-gray-500/10',
    border: 'border-gray-500/30',
    text: 'text-gray-400',
    label: 'Básico'
  },
  essential: {
    icon: <FiStar className="w-8 h-8" />,
    bg: 'bg-blue-500/10',
    border: 'border-blue-500/30',
    text: 'text-blue-400',
    label: 'Essencial'
  },
  premium: {
    icon: <FiAward className="w-8 h-8" />,
    bg: 'bg-purple-500/10',
    border: 'border-purple-500/30',
    text: 'text-purple-400',
    label: 'Premium'
  },
  vip: {
    icon: <FiTrendingUp className="w-8 h-8" />,
    bg: 'bg-gold/10',
    border: 'border-gold/30',
    text: 'text-gold',
    label: 'VIP'
  }
}

export default function AdminPlans() {
  const [plans, setPlans] = useState<Plan[]>(DEFAULT_PLANS)
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [editingPlan, setEditingPlan] = useState<Plan | null>(null)
  const [showModal, setShowModal] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  // ✅ CORRIGIDO: URL sem /api no final
  const API_URL = process.env.NEXT_PUBLIC_API_URL || 'https://acompanhantevipp.com/api'

  const normalizePlan = (plan: any): Plan => {
    const features = plan.features || {}
    
    return {
      id: plan.id,
      name: plan.name || '',
      price: typeof plan.price === 'string' ? parseFloat(plan.price) : Number(plan.price) || 0,
      whatsapp: features.whatsapp === true || features.whatsapp === 'true' || plan.whatsapp === true,
      verified: features.verified === true || features.verified === 'true' || plan.verified === true,
      banner: features.banner === true || features.banner === 'true' || plan.banner === true,
      photos: typeof features.photos === 'string' ? parseInt(features.photos) : Number(features.photos) || 5,
      isActive: plan.isActive === true || plan.isActive === 'true',
      period: plan.period || 'mês',
      description: plan.description || ''
    }
  }

  useEffect(() => {
    loadPlans()
  }, [])

  // ✅ CORRIGIDO: Adicionar /api/ na URL
  const loadPlans = async () => {
    try {
      setLoading(true)
      setError('')
      
      const token = adminAuth.getToken()
      if (!token) {
        setError('Token não encontrado. Faça login novamente.')
        return
      }

      const response = await fetch(`${API_URL}/api/plans`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      })

      if (response.ok) {
        const data = await response.json()
        
        if (data.plans && data.plans.length > 0) {
          const normalizedPlans = data.plans.map(normalizePlan)
          const sortedPlans = normalizedPlans.sort((a: Plan, b: Plan) => {
            return (PLAN_ORDER[a.id] ?? 99) - (PLAN_ORDER[b.id] ?? 99)
          })
          setPlans(sortedPlans)
        } else {
          setPlans(DEFAULT_PLANS)
        }
      } else if (response.status === 401) {
        setError('Sessão expirada. Faça login novamente.')
        adminAuth.removeToken()
      } else {
        const errorData = await response.json()
        setError(errorData.error || 'Erro ao carregar planos')
      }
    } catch (error) {
      console.error('Erro ao carregar planos:', error)
      setError('Erro ao carregar planos. Verifique a conexão.')
    } finally {
      setLoading(false)
    }
  }

  const handleToggle = (planId: string) => {
    setPlans(prev => prev.map(p => 
      p.id === planId ? { ...p, isActive: !p.isActive } : p
    ))
  }

  // ✅ CORRIGIDO: Adicionar /api/ na URL
  const handleSave = async () => {
    setSaving(true)
    setError('')
    setSuccess('')

    try {
      const token = adminAuth.getToken()
      if (!token) {
        setError('Token não encontrado. Faça login novamente.')
        return
      }

      let savedCount = 0
      const errors: string[] = []
      
      for (const plan of plans) {
        const payload = {
          name: plan.name,
          price: plan.price,
          features: {
            whatsapp: plan.whatsapp,
            verified: plan.verified,
            banner: plan.banner,
            photos: plan.photos
          },
          isActive: plan.isActive
        }
        
        let response = await fetch(`${API_URL}/api/plans/${plan.id}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify(payload)
        })

        if (response.status === 404) {
          response = await fetch(`${API_URL}/api/admin/plans/${plan.id}`, {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(payload)
          })
        }

        if (response.status === 404) {
          response = await fetch(`${API_URL}/api/admin/plans`, {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ ...payload, planId: plan.id })
          })
        }

        if (!response.ok) {
          const text = await response.text()
          let errorMessage = `Erro ao salvar plano ${plan.name}`
          try {
            const errorData = JSON.parse(text)
            errorMessage = errorData.error || errorMessage
          } catch (e) {
            if (text.includes('<!DOCTYPE')) {
              errorMessage = 'Sessão expirada. Faça login novamente.'
              adminAuth.removeToken()
            } else if (text.includes('SQL syntax') || text.includes('key')) {
              errorMessage = 'Erro no banco de dados. Contate o administrador.'
            } else {
              errorMessage = text || errorMessage
            }
          }
          errors.push(errorMessage)
        } else {
          savedCount++
        }
      }

      if (errors.length > 0) {
        throw new Error(errors.join('; '))
      }

      setSuccess(`✅ ${savedCount} planos salvos com sucesso!`)
      setTimeout(() => setSuccess(''), 3000)
      await loadPlans()
      
    } catch (error: any) {
      console.error('Erro ao salvar:', error)
      setError(error.message || 'Erro ao salvar planos')
      setTimeout(() => setError(''), 5000)
    } finally {
      setSaving(false)
    }
  }

  const handleEdit = (plan: Plan) => {
    setEditingPlan({ ...plan })
    setShowModal(true)
  }

  const handleDelete = (planId: string) => {
    if (planId === 'basic') {
      alert('❌ Não é possível excluir o plano Básico')
      return
    }
    if (confirm('Tem certeza que deseja excluir este plano?')) {
      setPlans(prev => prev.filter(p => p.id !== planId))
    }
  }

  const getFeatures = (plan: Plan) => {
    const features = []
    if (plan.whatsapp) features.push({ icon: <FiMessageCircle />, label: 'WhatsApp', active: true })
    else features.push({ icon: <FiMessageCircle />, label: 'WhatsApp', active: false })
    
    if (plan.verified) features.push({ icon: <FiShield />, label: 'Verificado', active: true })
    else features.push({ icon: <FiShield />, label: 'Verificado', active: false })
    
    if (plan.banner) features.push({ icon: <FiImage />, label: 'Banner', active: true })
    else features.push({ icon: <FiImage />, label: 'Banner', active: false })
    
    features.push({ 
      icon: <FiCamera />, 
      label: `${plan.photos === 999 ? '∞' : plan.photos} fotos`, 
      active: true 
    })
    return features
  }

  const getPlanStyle = (planId: string) => {
    return PLAN_ICONS[planId] || PLAN_ICONS.basic
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-gold border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <div className="text-gold text-xl">Carregando planos...</div>
        </div>
      </div>
    )
  }

  return (
    <div>
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8">
        <div>
          <h1 className="text-3xl font-display gold-text font-bold">💰 Gerenciar Planos</h1>
          <p className="text-gray-400 text-sm mt-1">Gerencie os planos de assinatura da plataforma</p>
        </div>
        <div className="flex space-x-3 mt-4 md:mt-0">
          <button 
            onClick={() => {
              setEditingPlan({
                id: `plan-${Date.now()}`,
                name: '',
                price: 0,
                whatsapp: false,
                verified: false,
                banner: false,
                photos: 5,
                isActive: true,
                period: 'mês',
                description: ''
              })
              setShowModal(true)
            }}
            className="btn-gold flex items-center space-x-2 text-sm px-4 py-2.5"
          >
            <FiPlus size={18} />
            <span>Novo Plano</span>
          </button>
          <button 
            onClick={handleSave}
            disabled={saving}
            className="btn-gold flex items-center space-x-2 text-sm px-4 py-2.5 disabled:opacity-50"
          >
            {saving ? (
              <div className="w-4 h-4 border-2 border-dark border-t-transparent rounded-full animate-spin" />
            ) : (
              <FiSave size={18} />
            )}
            <span>{saving ? 'Salvando...' : 'Salvar Planos'}</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-red-500/10 border border-red-500/20 text-red-400 px-4 py-3 rounded-lg mb-4 flex items-start space-x-2">
          <FiAlertCircle className="flex-shrink-0 mt-0.5" />
          <span className="text-sm">{error}</span>
        </div>
      )}

      {success && (
        <div className="bg-green-500/10 border border-green-500/20 text-green-400 px-4 py-3 rounded-lg mb-4">
          {success}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {plans.map((plan) => {
          const style = getPlanStyle(plan.id)
          const features = getFeatures(plan)
          
          return (
            <motion.div
              key={plan.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: (PLAN_ORDER[plan.id] ?? 0) * 0.1 }}
              className={`relative glass-effect rounded-2xl p-6 border-2 transition-all duration-300 ${
                plan.isActive 
                  ? `${style.border} hover:border-gold/60` 
                  : 'border-gray-700/50 opacity-60 hover:border-gray-600'
              } ${style.bg}`}
            >
              {/* Badge de Status */}
              <div className="absolute top-4 right-4">
                <span className={`text-xs px-2 py-1 rounded-full ${
                  plan.isActive 
                    ? 'bg-green-500/20 text-green-400' 
                    : 'bg-gray-500/20 text-gray-400'
                }`}>
                  {plan.isActive ? '✅ Ativo' : '⛔ Inativo'}
                </span>
              </div>

              {/* Ícone do Plano */}
              <div className={`flex items-center justify-center w-16 h-16 rounded-2xl ${style.bg} border ${style.border} mb-4`}>
                <div className={style.text}>
                  {style.icon}
                </div>
              </div>

              {/* Nome e Preço */}
              <h3 className="text-xl font-bold text-white">{plan.name}</h3>
              <div className="mt-2">
                {plan.price === 0 ? (
                  <span className="text-2xl font-bold text-gold">Grátis</span>
                ) : (
                  <>
                    <span className="text-2xl font-bold text-gold">R$ {Number(plan.price).toFixed(2)}</span>
                    <span className="text-gray-400 text-sm ml-1">/{plan.period}</span>
                  </>
                )}
              </div>
              <p className="text-gray-400 text-sm mt-1">{plan.description}</p>

              {/* Features com ícones coloridos */}
              <div className="mt-4 space-y-2">
                {features.map((feature, idx) => (
                  <div key={idx} className="flex items-center gap-2 text-sm">
                    <span className={feature.active ? 'text-gold' : 'text-gray-500'}>
                      {feature.active ? '✅' : '❌'}
                    </span>
                    <span className={feature.active ? 'text-gray-300' : 'text-gray-500'}>
                      {feature.icon}
                    </span>
                    <span className={feature.active ? 'text-gray-300' : 'text-gray-500'}>
                      {feature.label}
                    </span>
                  </div>
                ))}
              </div>

              {/* Ações */}
              <div className="mt-4 pt-4 border-t border-gold/10 flex items-center justify-between">
                <div className="flex space-x-2">
                  <button
                    onClick={() => handleEdit(plan)}
                    className="px-3 py-1.5 text-sm text-gold/70 hover:text-gold hover:bg-gold/10 rounded-lg transition-colors flex items-center space-x-1"
                  >
                    <FiEdit size={14} />
                    <span>Editar</span>
                  </button>
                  {plan.id !== 'basic' && (
                    <button
                      onClick={() => handleDelete(plan.id)}
                      className="px-3 py-1.5 text-sm text-red-400/70 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors flex items-center space-x-1"
                    >
                      <FiTrash2 size={14} />
                    </button>
                  )}
                </div>
                <button
                  onClick={() => handleToggle(plan.id)}
                  className="text-gold/60 hover:text-gold transition-colors"
                  title={plan.isActive ? 'Desativar plano' : 'Ativar plano'}
                >
                  {plan.isActive ? <FiToggleRight size={24} /> : <FiToggleLeft size={24} />}
                </button>
              </div>
            </motion.div>
          )
        })}
      </div>

      {/* Modal de Edição/Criação */}
      {showModal && (
        <div className="fixed inset-0 bg-dark/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="glass-effect rounded-2xl p-6 max-w-md w-full border border-gold/10 max-h-[90vh] overflow-y-auto"
          >
            <h2 className="text-2xl font-display text-gold font-bold mb-4 flex items-center gap-2">
              {editingPlan?.id && DEFAULT_PLANS.some(p => p.id === editingPlan.id) ? (
                <>✏️ Editar Plano</>
              ) : (
                <>✨ Novo Plano</>
              )}
            </h2>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm text-gray-400 mb-1">Nome do Plano</label>
                <input
                  type="text"
                  className="w-full input-dark"
                  placeholder="Ex: Premium"
                  value={editingPlan?.name || ''}
                  onChange={(e) => setEditingPlan(prev => prev ? { ...prev, name: e.target.value } : null)}
                />
              </div>
              
              <div>
                <label className="block text-sm text-gray-400 mb-1">Preço (R$)</label>
                <input
                  type="number"
                  className="w-full input-dark"
                  placeholder="Ex: 89.90"
                  value={editingPlan?.price || ''}
                  onChange={(e) => setEditingPlan(prev => prev ? { ...prev, price: parseFloat(e.target.value) } : null)}
                  step="0.01"
                />
              </div>
              
              <div>
                <label className="block text-sm text-gray-400 mb-1">Período</label>
                <select
                  className="w-full input-dark"
                  value={editingPlan?.period || 'mês'}
                  onChange={(e) => setEditingPlan(prev => prev ? { ...prev, period: e.target.value } : null)}
                >
                  <option value="mês">Mês</option>
                  <option value="trimestre">Trimestre</option>
                  <option value="semestre">Semestre</option>
                  <option value="ano">Ano</option>
                </select>
              </div>
              
              <div>
                <label className="block text-sm text-gray-400 mb-1">Descrição</label>
                <input
                  type="text"
                  className="w-full input-dark"
                  placeholder="Descrição do plano"
                  value={editingPlan?.description || ''}
                  onChange={(e) => setEditingPlan(prev => prev ? { ...prev, description: e.target.value } : null)}
                />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm text-gray-400 mb-1">WhatsApp</label>
                  <select
                    className="w-full input-dark"
                    value={editingPlan?.whatsapp ? 'true' : 'false'}
                    onChange={(e) => setEditingPlan(prev => prev ? { ...prev, whatsapp: e.target.value === 'true' } : null)}
                  >
                    <option value="true">✅ Sim</option>
                    <option value="false">❌ Não</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm text-gray-400 mb-1">Verificado</label>
                  <select
                    className="w-full input-dark"
                    value={editingPlan?.verified ? 'true' : 'false'}
                    onChange={(e) => setEditingPlan(prev => prev ? { ...prev, verified: e.target.value === 'true' } : null)}
                  >
                    <option value="true">✅ Sim</option>
                    <option value="false">❌ Não</option>
                  </select>
                </div>
              </div>
              
              <div>
                <label className="block text-sm text-gray-400 mb-1">Banner Personalizado</label>
                <select
                  className="w-full input-dark"
                  value={editingPlan?.banner ? 'true' : 'false'}
                  onChange={(e) => setEditingPlan(prev => prev ? { ...prev, banner: e.target.value === 'true' } : null)}
                >
                  <option value="true">✅ Sim</option>
                  <option value="false">❌ Não</option>
                </select>
              </div>
              
              <div>
                <label className="block text-sm text-gray-400 mb-1">Limite de Fotos</label>
                <input
                  type="number"
                  className="w-full input-dark"
                  placeholder="Ex: 20 (999 = ilimitado)"
                  value={editingPlan?.photos || ''}
                  onChange={(e) => setEditingPlan(prev => prev ? { ...prev, photos: parseInt(e.target.value) } : null)}
                />
              </div>

              <div className="flex space-x-3 pt-4 border-t border-white/5">
                <button 
                  onClick={() => {
                    setShowModal(false)
                    setEditingPlan(null)
                  }}
                  className="flex-1 btn-outline-gold text-sm py-2.5"
                >
                  Cancelar
                </button>
                <button 
                  onClick={() => {
                    if (editingPlan) {
                      setPlans(prev => {
                        const exists = prev.some(p => p.id === editingPlan.id)
                        if (exists) {
                          return prev.map(p => p.id === editingPlan.id ? editingPlan : p)
                        } else {
                          return [...prev, editingPlan]
                        }
                      })
                    }
                    setShowModal(false)
                    setEditingPlan(null)
                  }}
                  className="flex-1 btn-gold text-sm py-2.5 flex items-center justify-center gap-2"
                >
                  <FiSave size={16} />
                  Salvar
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  )
}