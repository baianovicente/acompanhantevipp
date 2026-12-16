'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import { FiCopy, FiCheck, FiDollarSign, FiClock, FiCode } from 'react-icons/fi'

interface PixPaymentProps {
  amount: number
  description: string
  onSuccess?: () => void
}

export function PixPayment({ amount, description, onSuccess }: PixPaymentProps) {
  const [step, setStep] = useState<'initial' | 'processing' | 'success'>('initial')
  const [copied, setCopied] = useState(false)
  const [pixCode] = useState('00020101021226820014BR.GOV.BCB.PIX0136a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6q7r8s9t0u1v2w3x4y5z6')

  const handleCopy = () => {
    navigator.clipboard.writeText(pixCode)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handleSimulatePayment = async () => {
    setStep('processing')
    await new Promise(resolve => setTimeout(resolve, 2000))
    setStep('success')
    if (onSuccess) onSuccess()
  }

  return (
    <div className="glass-effect rounded-2xl p-6 border border-gold/10">
      {step === 'initial' && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div className="text-center mb-6">
            <div className="text-5xl mb-4">💳</div>
            <h3 className="text-xl font-display text-gold font-bold">Pague com PIX</h3>
            <p className="text-gray-400 text-sm mt-1">{description}</p>
          </div>

          <div className="flex justify-center mb-6">
            <div className="bg-white p-4 rounded-xl">
              <FiCode size={120} className="text-dark" />
            </div>
          </div>

          <div className="bg-dark-light rounded-xl p-4 mb-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-400">Código PIX</span>
              <button
                onClick={handleCopy}
                className="text-gold hover:text-gold-light transition-colors text-sm flex items-center space-x-1"
              >
                {copied ? <FiCheck /> : <FiCopy />}
                <span>{copied ? 'Copiado!' : 'Copiar'}</span>
              </button>
            </div>
            <p className="text-xs text-gray-500 mt-1 break-all font-mono">
              {pixCode}
            </p>
          </div>

          <div className="flex items-center justify-between text-sm mb-4">
            <span className="text-gray-400">Valor</span>
            <span className="text-gold font-bold text-lg">R$ {amount.toFixed(2)}</span>
          </div>

          <button
            onClick={handleSimulatePayment}
            className="w-full btn-gold py-3"
          >
            Simular Pagamento
          </button>

          <p className="text-xs text-gray-500 text-center mt-3">
            ⏱️ O pagamento será confirmado em até 5 minutos
          </p>
        </motion.div>
      )}

      {step === 'processing' && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-center py-8"
        >
          <div className="text-5xl mb-4 animate-pulse">⏳</div>
          <h3 className="text-white font-semibold text-lg mb-2">Processando Pagamento</h3>
          <p className="text-gray-400 text-sm">Aguardando confirmação do PIX...</p>
          <div className="mt-4 w-full h-1 bg-dark-light rounded-full overflow-hidden">
            <div className="h-full bg-gold animate-progress" style={{ animationDuration: '2s' }} />
          </div>
        </motion.div>
      )}

      {step === 'success' && (
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center py-8"
        >
          <div className="text-6xl mb-4">✅</div>
          <h3 className="text-2xl font-display text-green-400 font-bold mb-2">
            Pagamento Confirmado!
          </h3>
          <p className="text-gray-400">
            Seu pagamento foi processado com sucesso.
          </p>
          <button
            onClick={() => window.location.reload()}
            className="mt-6 btn-gold px-6 py-2"
          >
            Continuar
          </button>
        </motion.div>
      )}
    </div>
  )
}