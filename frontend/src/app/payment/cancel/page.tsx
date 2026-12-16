'use client'

import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { FiXCircle, FiArrowLeft, FiRefreshCw } from 'react-icons/fi'

export default function PaymentCancelPage() {
  const router = useRouter()

  return (
    <div className="min-h-screen bg-dark flex items-center justify-center px-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="glass-effect rounded-2xl p-8 max-w-md w-full text-center border border-red-500/20"
      >
        <div className="w-20 h-20 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
          <FiXCircle className="text-red-400 text-5xl" />
        </div>

        <h1 className="text-3xl font-display text-white font-bold mb-2">
          Pagamento Cancelado
        </h1>
        <p className="text-gray-400 mb-6">
          O pagamento foi cancelado. Você pode tentar novamente quando quiser.
        </p>

        <div className="flex flex-col space-y-3">
          <button
            onClick={() => router.push('/checkout')}
            className="btn-gold w-full flex items-center justify-center space-x-2"
          >
            <FiRefreshCw size={18} />
            <span>Tentar Novamente</span>
          </button>
          <button
            onClick={() => router.push('/')}
            className="btn-outline-gold w-full flex items-center justify-center space-x-2"
          >
            <FiArrowLeft size={18} />
            <span>Voltar para Home</span>
          </button>
        </div>
      </motion.div>
    </div>
  )
}
