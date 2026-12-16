'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { FiCircle, FiClock, FiAlertCircle } from 'react-icons/fi'

interface StatusToggleProps {
  userId: string
  initialStatus?: boolean
  onStatusChange?: (isAvailable: boolean) => void
}

export function StatusToggle({ userId, initialStatus = false, onStatusChange }: StatusToggleProps) {
  const [isAvailable, setIsAvailable] = useState(initialStatus)
  const [loading, setLoading] = useState(false)
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date())

  const toggleStatus = async () => {
    setLoading(true)
    const newStatus = !isAvailable
    
    try {
      // Simular chamada à API
      await new Promise(resolve => setTimeout(resolve, 500))
      
      setIsAvailable(newStatus)
      setLastUpdated(new Date())
      
      if (onStatusChange) {
        onStatusChange(newStatus)
      }

      // Atualizar no localStorage para outros componentes
      localStorage.setItem(`status_${userId}`, JSON.stringify({
        isAvailable: newStatus,
        lastUpdated: new Date().toISOString()
      }))

    } catch (error) {
      console.error('Erro ao atualizar status:', error)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="glass-effect rounded-xl p-4 border border-gold/10">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="relative">
            <FiCircle 
              size={24} 
              className={`${
                isAvailable ? 'text-green-400' : 'text-gray-500'
              } transition-colors duration-300`}
            />
            <motion.div
              initial={false}
              animate={{
                scale: isAvailable ? [1, 1.5, 1] : 1,
                opacity: isAvailable ? [0.5, 0, 0.5] : 0
              }}
              transition={{
                duration: 2,
                repeat: isAvailable ? Infinity : 0,
                repeatType: 'loop'
              }}
              className="absolute -inset-1 rounded-full bg-green-400/20"
            />
          </div>
          <div>
            <p className="font-semibold text-white">
              {isAvailable ? 'Disponível Agora' : 'Indisponível'}
            </p>
            <p className="text-xs text-gray-400 flex items-center space-x-1">
              <FiClock size={12} />
              <span>
                {isAvailable ? 'Você está visível na home' : 'Você está offline'}
              </span>
            </p>
          </div>
        </div>

        <button
          onClick={toggleStatus}
          disabled={loading}
          className={`relative w-14 h-8 rounded-full transition-colors duration-300 ${
            isAvailable ? 'bg-green-500' : 'bg-gray-600'
          } ${loading ? 'opacity-50 cursor-not-allowed' : ''}`}
        >
          <motion.div
            animate={{ x: isAvailable ? 24 : 4 }}
            transition={{ type: 'spring', stiffness: 400, damping: 30 }}
            className="absolute top-1 w-6 h-6 bg-white rounded-full shadow-lg"
          />
        </button>
      </div>

      {isAvailable && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-3 p-3 bg-green-500/10 border border-green-500/20 rounded-lg"
        >
          <p className="text-sm text-green-400 flex items-center space-x-2">
            <FiAlertCircle size={16} />
            <span>
              Seu perfil está visível na home com a bolinha verde
            </span>
          </p>
        </motion.div>
      )}

      <p className="text-[10px] text-gray-500 mt-3 text-right">
        Última atualização: {lastUpdated.toLocaleTimeString('pt-BR')}
      </p>
    </div>
  )
}
