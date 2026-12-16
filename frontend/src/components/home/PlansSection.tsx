'use client'

import { useState, useEffect } from 'react'
import { FiCheck, FiX, FiStar } from 'react-icons/fi'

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

export function PlansSection() {
  const [plans, setPlans] = useState<Plan[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetchPlans()
  }, [])

  const fetchPlans = async () => {
    try {
      setLoading(true)
      setError(null)
      
      const response = await fetch('/api/plans')
      
      if (!response.ok) {
        throw new Error(`Erro ${response.status}: ${response.statusText}`)
      }
      
      const data = await response.json()
      
      if (data.success && data.plans) {
        setPlans(data.plans)
      } else {
        setPlans([])
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar planos')
      setPlans([])
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <section className="container mx-auto px-4 py-12">
        <div className="text-center">
          <div className="w-8 h-8 border-4 border-gold border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-gray-400 mt-4">Carregando planos...</p>
        </div>
      </section>
    )
  }

  if (error || plans.length === 0) {
    return null
  }

  const activePlans = plans.filter(p => p.isActive !== false)

  return (
    <section className="container mx-auto px-4 py-12">
      <div className="text-center mb-8">
        <h2 className="text-3xl font-display gold-text font-bold">
          Escolha seu Plano
        </h2>
        <p className="text-gray-400 mt-2">
          Aumente sua visibilidade e destaque-se na plataforma
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {activePlans.map((plan) => {
          const isPopular = plan.id === 'premium' || plan.id === 'vip'
          
          return (
            <div
              key={plan.id}
              className={`relative glass-effect rounded-2xl p-6 border transition-all duration-300 ${
                isPopular 
                  ? 'border-gold/40 shadow-gold/10 shadow-lg' 
                  : 'border-gold/10'
              } hover:scale-[1.02]`}
            >
              {isPopular && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-gold text-dark text-xs font-bold px-4 py-1 rounded-full">
                  ⭐ {plan.id === 'vip' ? 'VIP' : 'Popular'}
                </div>
              )}
              
              <h3 className="text-xl font-semibold text-white mb-2">{plan.name}</h3>

              <div className="mb-4">
                {plan.price === 0 ? (
                  <span className="text-3xl font-bold text-gold">Grátis</span>
                ) : (
                  <>
                    <span className="text-3xl font-bold text-gold">R$ {Number(plan.price).toFixed(2)}</span>
                    <span className="text-gray-400 text-sm ml-1">/mês</span>
                  </>
                )}
              </div>

              <p className="text-gray-400 text-sm mb-4">{plan.description || ''}</p>

              <ul className="space-y-2 mb-6">
                <li className="flex items-center space-x-2 text-sm">
                  {plan.whatsapp ? (
                    <FiCheck className="text-gold flex-shrink-0" size={16} />
                  ) : (
                    <FiX className="text-gray-500 flex-shrink-0" size={16} />
                  )}
                  <span className={plan.whatsapp ? 'text-white' : 'text-gray-500'}>
                    {plan.whatsapp ? 'WhatsApp liberado' : 'Sem WhatsApp'}
                  </span>
                </li>
                <li className="flex items-center space-x-2 text-sm">
                  {plan.verified ? (
                    <FiCheck className="text-gold flex-shrink-0" size={16} />
                  ) : (
                    <FiX className="text-gray-500 flex-shrink-0" size={16} />
                  )}
                  <span className={plan.verified ? 'text-white' : 'text-gray-500'}>
                    {plan.verified ? 'Perfil verificado' : 'Sem verificação'}
                  </span>
                </li>
                <li className="flex items-center space-x-2 text-sm">
                  {plan.banner ? (
                    <FiCheck className="text-gold flex-shrink-0" size={16} />
                  ) : (
                    <FiX className="text-gray-500 flex-shrink-0" size={16} />
                  )}
                  <span className={plan.banner ? 'text-white' : 'text-gray-500'}>
                    {plan.banner ? 'Banner personalizado' : 'Sem banner'}
                  </span>
                </li>
                <li className="flex items-center space-x-2 text-sm">
                  <span className="text-gold flex-shrink-0">📸</span>
                  <span className="text-white">
                    {plan.photos === 999 ? 'Fotos ilimitadas' : `${plan.photos} fotos`}
                  </span>
                </li>
              </ul>

              <button
                className={`w-full py-2.5 rounded-lg font-medium transition-colors ${
                  plan.id === 'basic'
                    ? 'bg-gold/10 text-gold hover:bg-gold/20'
                    : 'btn-gold'
                }`}
              >
                {plan.id === 'basic' ? 'Plano Atual' : 'Assinar Agora'}
              </button>
            </div>
          )
        })}
      </div>
    </section>
  )
}
