'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { 
  FiArrowLeft, FiCheck, FiStar, FiShield, 
  FiCamera, FiAward, FiClock,
  FiX, FiAlertCircle, FiPackage,
  FiMessageCircle, FiUserCheck,
  FiImage, FiRefreshCw
} from 'react-icons/fi'
import Header from '@/components/common/Header'
import Footer from '@/components/common/Footer'

interface Plan {
  id: string
  name: string
  price: number
  period: string
  description: string
  features: {
    whatsapp: boolean
    verified: boolean
    banner: boolean
    photos: number
  }
  isActive: boolean
  isPopular?: boolean
  isHighlight?: boolean
  badge?: string
}

interface Subscription {
  id: string
  plan_id: string
  plan_name: string
  status: 'active' | 'inactive' | 'cancelled' | 'expired'
  start_date: string
  end_date: string
  auto_renew: boolean
  price: number
  currency: string
}

// ✅ ORDEM CORRETA DOS PLANOS
const PLAN_ORDER: { [key: string]: number } = {
  basic: 0,
  essential: 1,
  premium: 2,
  vip: 3
}

const getPlanIcon = (id: string) => {
  switch(id) {
    case 'basic': return <FiUserCheck className="text-white text-xl" />
    case 'essential': return <FiShield className="text-white text-xl" />
    case 'premium': return <FiStar className="text-white text-xl" />
    case 'vip': return <FiAward className="text-white text-xl" />
    default: return <FiPackage className="text-white text-xl" />
  }
}

const getPlanColor = (id: string) => {
  switch(id) {
    case 'basic': return 'from-gray-600 to-gray-700'
    case 'essential': return 'from-blue-500 to-blue-600'
    case 'premium': return 'from-gold to-gold-dark'
    case 'vip': return 'from-yellow-400 to-yellow-600'
    default: return 'from-gray-500 to-gray-600'
  }
}

export default function SubscriptionPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [selectedPlan, setSelectedPlan] = useState<string | null>(null)
  const [plans, setPlans] = useState<Plan[]>([])
  const [subscription, setSubscription] = useState<Subscription | null>(null)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [processing, setProcessing] = useState(false)

  const API_URL = process.env.NEXT_PUBLIC_API_URL || 'https://acompanhantevipp.com'

  useEffect(() => {
    // ✅ VERIFICAR TODOS OS TIPOS DE TOKEN
    const token = localStorage.getItem('userToken') || 
                  localStorage.getItem('token') || 
                  localStorage.getItem('adminToken')
    
    
    if (!token) {
      router.push('/login')
      return
    }
    
    loadData()
  }, [router])

  const loadData = async () => {
    try {
      setLoading(true)
      setError('')
      
      const token = localStorage.getItem('userToken') || 
                    localStorage.getItem('token') || 
                    localStorage.getItem('adminToken')
      
      if (!token) {
        throw new Error('Token não encontrado')
      }


      // ✅ CORRIGIDO: Adicionar /api/ no início da URL
      // Buscar assinatura atual
      let subResponse = await fetch(`${API_URL}/subscriptions/current`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      })


      if (subResponse.ok) {
        const data = await subResponse.json()
        // Verificar se os dados estão em data.data ou data.subscription
        const subData = data.data || data.subscription
        if (subData) {
          setSubscription(subData)
        }
      } else if (subResponse.status === 404) {
        setSubscription(null)
      } else if (subResponse.status === 401) {
        throw new Error('Sessão expirada. Faça login novamente.')
      }

      // ✅ CORRIGIDO: Adicionar /api/ no início da URL
      // Buscar planos disponíveis
      let plansResponse = await fetch(`${API_URL}/api/plans`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      })


      if (!plansResponse.ok) {
        if (plansResponse.status === 401) {
          throw new Error('Sessão expirada. Faça login novamente.')
        }
        // Se a rota /api/plans não existir, usar planos padrão
        setPlans(getDefaultPlans())
        setSelectedPlan('basic')
        setLoading(false)
        return
      }

      const data = await plansResponse.json()
      
      // Processar os planos - verificar se os dados estão em data.plans ou data.data
      const plansList = data.plans || data.data || data || []
      const activePlans = plansList
        .filter((p: any) => p.isActive !== false && p.isActive !== 'false')
        .map((p: any) => ({
          id: p.id || p.plan_id || 'basic',
          name: p.name || p.plan_name || 'Plano',
          price: typeof p.price === 'string' ? parseFloat(p.price) : Number(p.price) || 0,
          period: p.period || p.interval || 'mês',
          description: p.description || getDefaultDescription(p.id),
          features: p.features || { whatsapp: false, verified: false, banner: false, photos: 5 },
          isActive: true,
          isPopular: p.id === 'premium' || p.isPopular,
          isHighlight: p.id === 'vip' || p.isHighlight,
          badge: p.id === 'vip' ? '🏆 EXCLUSIVO' : (p.isPopular ? 'MAIS POPULAR' : undefined)
        }))

      // Se não houver planos ativos, usar planos padrão
      if (activePlans.length === 0) {
        setPlans(getDefaultPlans())
        setSelectedPlan('basic')
        setLoading(false)
        return
      }

      // ✅ ORDENAR NA ORDEM CORRETA
      const sortedPlans = activePlans.sort((a: Plan, b: Plan) => {
        return (PLAN_ORDER[a.id] ?? 99) - (PLAN_ORDER[b.id] ?? 99)
      })
      
      setPlans(sortedPlans)
      if (sortedPlans.length > 0) {
        setSelectedPlan(sortedPlans[0].id)
      }

    } catch (error: any) {
      console.error('❌ [Subscription] Erro:', error)
      setError(error.message || 'Erro ao carregar dados')
      // Usar planos padrão em caso de erro
      setPlans(getDefaultPlans())
      setSelectedPlan('basic')
    } finally {
      setLoading(false)
    }
  }

  const getDefaultPlans = (): Plan[] => {
    return [
      {
        id: 'basic',
        name: 'Básico',
        price: 0,
        period: 'mês',
        description: 'Comece sua jornada',
        features: { whatsapp: false, verified: false, banner: false, photos: 5 },
        isActive: true,
        isPopular: false,
        isHighlight: false
      },
      {
        id: 'essential',
        name: 'Essencial',
        price: 49.90,
        period: 'mês',
        description: 'Dê o próximo passo',
        features: { whatsapp: true, verified: false, banner: false, photos: 10 },
        isActive: true,
        isPopular: false,
        isHighlight: false
      },
      {
        id: 'premium',
        name: 'Premium',
        price: 99.90,
        period: 'mês',
        description: 'Para se destacar',
        features: { whatsapp: true, verified: true, banner: true, photos: 20 },
        isActive: true,
        isPopular: true,
        isHighlight: false
      },
      {
        id: 'vip',
        name: 'VIP',
        price: 199.90,
        period: 'mês',
        description: 'O máximo em visibilidade',
        features: { whatsapp: true, verified: true, banner: true, photos: 999 },
        isActive: true,
        isPopular: false,
        isHighlight: true,
        badge: '🏆 EXCLUSIVO'
      }
    ]
  }

  const getDefaultDescription = (id: string) => {
    const descriptions: Record<string, string> = {
      basic: 'Comece sua jornada',
      essential: 'Dê o próximo passo',
      premium: 'Para se destacar',
      vip: 'O máximo em visibilidade'
    }
    return descriptions[id] || 'Plano disponível'
  }

  const getFeaturesList = (plan: Plan) => {
    const features = []
    
    if (plan.id === 'basic') {
      features.push('Perfil gratuito')
      features.push(`Até ${plan.features.photos || 5} fotos`)
      features.push('Visibilidade básica')
      features.push('❌ Sem WhatsApp direto')
      features.push('Suporte email')
    } else {
      const photosCount = plan.features.photos === 999 ? '∞' : plan.features.photos || 10
      features.push(`Até ${photosCount} fotos`)
      features.push(plan.features.whatsapp ? '✅ WhatsApp liberado' : '❌ WhatsApp')
      features.push(plan.features.verified ? '✅ Selo Verificado' : '❌ Selo Verificado')
      features.push(plan.features.banner ? '✅ Banner personalizado' : '❌ Banner')
      features.push('Suporte prioritário')
      features.push('Estatísticas avançadas')
      
      if (plan.id === 'premium' || plan.id === 'vip') {
        features.push('Prioridade na busca')
        if (plan.id === 'vip') {
          features.push('🖼️ Arte personalizada no banner')
          features.push('Destaque VIP máximo')
          features.push('Suporte 24h')
        }
      }
    }
    
    return features
  }

  const handleSubscribe = (planId: string) => {
    
    if (planId === 'basic') {
      setSelectedPlan('basic')
      setSuccess('✅ Plano Básico ativado!')
      setTimeout(() => setSuccess(''), 3000)
      return
    }

    router.push(`/checkout?plan=${planId}`)
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-dark">
        <Header />
        <div className="pt-20 flex items-center justify-center h-screen">
          <div className="text-center">
            <div className="w-12 h-12 border-4 border-gold border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <div className="text-gold text-xl">Carregando planos...</div>
          </div>
        </div>
        <Footer />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-dark">
      <Header />
      
      <div className="pt-20 container mx-auto px-4 py-8 max-w-7xl">
        <div className="flex items-center justify-between mb-6">
          <button
            onClick={() => router.back()}
            className="flex items-center space-x-2 text-gold/60 hover:text-gold transition-colors"
          >
            <FiArrowLeft size={20} />
            <span>Voltar</span>
          </button>
          <button
            onClick={loadData}
            className="text-gold/60 hover:text-gold transition-colors p-2"
            title="Recarregar"
          >
            <FiRefreshCw size={20} />
          </button>
        </div>

        <div className="text-center mb-12">
          <h1 className="text-4xl font-display gold-text font-bold flex items-center justify-center space-x-3">
            <FiPackage className="text-gold" />
            <span>Planos e Assinaturas</span>
          </h1>
          <p className="text-gray-400 text-lg mt-2">
            Escolha o plano ideal para alavancar seu perfil
          </p>
          {subscription && (
            <p className="text-sm text-gold mt-2">
              Plano atual: <span className="font-semibold">{subscription.plan_name}</span>
              {subscription.status === 'active' && ' ✅ Ativo'}
            </p>
          )}
        </div>

        {error && (
          <div className="bg-red-500/10 border border-red-500/20 text-red-400 px-4 py-3 rounded-lg mb-6 flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <FiAlertCircle />
              <span>{error}</span>
            </div>
            <button onClick={() => setError('')} className="text-red-400/60 hover:text-red-400">
              <FiX size={18} />
            </button>
          </div>
        )}

        {success && (
          <div className="bg-green-500/10 border border-green-500/20 text-green-400 px-4 py-3 rounded-lg mb-6 flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <FiCheck />
              <span>{success}</span>
            </div>
            <button onClick={() => setSuccess('')} className="text-green-400/60 hover:text-green-400">
              <FiX size={18} />
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {plans.map((plan) => {
            const features = getFeaturesList(plan)
            const isPopular = plan.isPopular || plan.id === 'premium'
            const isHighlight = plan.isHighlight || plan.id === 'vip'
            const isSelected = selectedPlan === plan.id
            
            return (
              <motion.div
                key={plan.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: (PLAN_ORDER[plan.id] ?? 0) * 0.1 }}
                className={`relative glass-effect rounded-2xl p-6 border transition-all duration-300 cursor-pointer ${
                  isSelected 
                    ? 'border-gold shadow-lg shadow-gold/20 scale-105' 
                    : 'border-gold/10 hover:border-gold/30 hover:scale-105'
                } ${isPopular ? 'ring-2 ring-gold ring-offset-2 ring-offset-dark' : ''}`}
                onClick={() => setSelectedPlan(plan.id)}
              >
                {isPopular && !isHighlight && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-gold text-dark text-xs font-bold px-4 py-1 rounded-full z-10">
                    MAIS POPULAR
                  </div>
                )}

                {isHighlight && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-gradient-to-r from-yellow-400 to-yellow-600 text-dark text-xs font-bold px-4 py-1 rounded-full z-10">
                    {plan.badge || '🏆 EXCLUSIVO'}
                  </div>
                )}

                <div className="text-center mb-4">
                  <div className={`inline-flex p-3 rounded-full bg-gradient-to-r ${getPlanColor(plan.id)} bg-opacity-20 mb-3`}>
                    {getPlanIcon(plan.id)}
                  </div>
                  <h3 className="text-xl font-semibold text-white">{plan.name}</h3>
                  <div className="mt-3">
                    {plan.price === 0 ? (
                      <span className="text-3xl font-bold text-gold">Grátis</span>
                    ) : (
                      <>
                        <span className="text-3xl font-bold text-gold">R$ {Number(plan.price).toFixed(2)}</span>
                        <span className="text-gray-400 text-sm ml-1">/{plan.period}</span>
                      </>
                    )}
                  </div>
                  <p className="text-gray-400 text-sm mt-2">{plan.description}</p>
                </div>

                <ul className="space-y-2 mb-6 max-h-48 overflow-y-auto">
                  {features.map((feature, index) => {
                    const isNegative = feature.includes('❌')
                    const isPositive = feature.includes('✅') || feature.includes('🖼️')
                    return (
                      <li key={index} className={`flex items-center space-x-2 text-sm ${
                        isNegative ? 'text-gray-500' : 
                        isPositive ? 'text-gray-200' : 'text-gray-300'
                      }`}>
                        {isNegative ? (
                          <FiX className="text-red-400 flex-shrink-0" size={14} />
                        ) : isPositive ? (
                          <FiCheck className="text-gold flex-shrink-0" size={14} />
                        ) : (
                          <FiCheck className="text-gold/50 flex-shrink-0" size={14} />
                        )}
                        <span>{feature}</span>
                      </li>
                    )
                  })}
                </ul>

                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    setSelectedPlan(plan.id)
                    handleSubscribe(plan.id)
                  }}
                  className={`w-full py-3 rounded-full font-semibold transition-all duration-300 ${
                    isSelected && plan.id !== 'basic'
                      ? 'bg-gold/20 text-gold cursor-default'
                      : plan.id === 'basic'
                      ? 'border-2 border-gold/30 text-gold hover:bg-gold/10'
                      : 'btn-gold hover:scale-105'
                  }`}
                >
                  {isSelected && plan.id !== 'basic' ? (
                    '✓ Plano Selecionado'
                  ) : plan.id === 'basic' ? (
                    'Ativar Gratuito'
                  ) : (
                    'Assinar Agora'
                  )}
                </button>
              </motion.div>
            )
          })}
        </div>

        {plans.length === 0 && (
          <div className="text-center py-12">
            <p className="text-gray-400">Nenhum plano disponível no momento.</p>
          </div>
        )}
      </div>

      <Footer />
    </div>
  )
}