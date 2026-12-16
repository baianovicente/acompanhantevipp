'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { FiCheckCircle, FiArrowRight, FiHome, FiUser } from 'react-icons/fi'

export default function PaymentSuccessPage() {
  const router = useRouter()

  useEffect(() => {
    // Limpar dados de pagamento do localStorage
    localStorage.removeItem('pendingPayment')
  }, [])

  return (
    <div className="min-h-screen bg-dark flex items-center justify-center px-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="glass-effect rounded-2xl p-8 max-w-md w-full text-center border border-gold/20"
      >
        <div className="w-20 h-20 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
          <FiCheckCircle className="text-green-400 text-5xl" />
        </div>

        <h1 className="text-3xl font-display gold-text font-bold mb-2">
          Pagamento Confirmado!
        </h1>
        <p className="text-gray-400 mb-6">
          Seu plano foi ativado com sucesso. Você já pode aproveitar todos os benefícios.
        </p>

        <div className="bg-dark-light rounded-xl p-4 mb-6 border border-gold/10">
          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-400">Status</span>
            <span className="text-green-400 font-medium">✅ Ativo</span>
          </div>
          <div className="flex items-center justify-between text-sm mt-2">
            <span className="text-gray-400">Plano</span>
            <span className="text-white font-medium">VIP</span>
          </div>
          <div className="flex items-center justify-between text-sm mt-2">
            <span className="text-gray-400">Válido até</span>
            <span className="text-white font-medium">30 dias</span>
          </div>
        </div>

        <div className="flex flex-col space-y-3">
          <button
            onClick={() => router.push('/perfil')}
            className="btn-gold w-full flex items-center justify-center space-x-2"
          >
            <FiUser size={18} />
            <span>Ver meu Perfil</span>
          </button>
          <button
            onClick={() => router.push('/')}
            className="btn-outline-gold w-full flex items-center justify-center space-x-2"
          >
            <FiHome size={18} />
            <span>Ir para Home</span>
          </button>
        </div>
      </motion.div>
    </div>
  )
}
