'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import { FiLock, FiUnlock, FiDollarSign } from 'react-icons/fi'
import Image from 'next/image'

interface PrivateMediaProps {
  mediaUrl: string
  thumbnailUrl?: string
  type: 'photo' | 'video'
  price: number
  isUnlocked?: boolean
  onUnlock?: () => void
}

export function PrivateMedia({ 
  mediaUrl, 
  thumbnailUrl, 
  type, 
  price, 
  isUnlocked = false,
  onUnlock 
}: PrivateMediaProps) {
  const [unlocked, setUnlocked] = useState(isUnlocked)
  const [loading, setLoading] = useState(false)

  const handleUnlock = async () => {
    setLoading(true)
    // Simular pagamento
    await new Promise(resolve => setTimeout(resolve, 1500))
    setUnlocked(true)
    setLoading(false)
    if (onUnlock) onUnlock()
  }

  return (
    <div className="relative rounded-xl overflow-hidden border border-gold/10">
      {/* Media Container */}
      <div className="relative aspect-[4/3] bg-dark-light">
        {thumbnailUrl ? (
          <Image
            src={thumbnailUrl}
            alt="Conteúdo privado"
            fill
            className={`object-cover ${!unlocked ? 'blur-xl' : ''} transition-all duration-500`}
          />
        ) : (
          <div className="w-full h-full bg-dark-light flex items-center justify-center">
            <div className="text-4xl text-gold/20">{type === 'photo' ? '📸' : '🎬'}</div>
          </div>
        )}

        {/* Overlay de Bloqueio */}
        {!unlocked && (
          <div className="absolute inset-0 bg-dark/80 backdrop-blur-sm flex flex-col items-center justify-center p-6">
            <div className="text-6xl mb-4">🔒</div>
            <h3 className="text-gold font-semibold text-lg mb-2">Conteúdo Privado</h3>
            <p className="text-gray-400 text-sm text-center max-w-xs mb-4">
              Este conteúdo é exclusivo para assinantes. Desbloqueie por apenas
            </p>
            <div className="flex items-center space-x-2 text-gold font-bold text-xl mb-4">
              <FiDollarSign size={20} />
              <span>R$ {price.toFixed(2)}</span>
            </div>
            <button
              onClick={handleUnlock}
              disabled={loading}
              className="btn-gold text-sm px-6 py-2.5 disabled:opacity-50"
            >
              {loading ? 'Processando...' : 'Desbloquear Agora'}
            </button>
            <p className="text-xs text-gray-500 mt-3">
              Pagamento seguro via PIX
            </p>
          </div>
        )}

        {/* Indicador de Desbloqueado */}
        {unlocked && (
          <div className="absolute top-3 right-3">
            <div className="bg-green-500/20 text-green-400 px-3 py-1 rounded-full text-xs flex items-center space-x-1">
              <FiUnlock size={12} />
              <span>Desbloqueado</span>
            </div>
          </div>
        )}
      </div>

      {/* Info */}
      <div className="p-3 bg-dark-light/50 flex justify-between items-center">
        <span className="text-sm text-gray-400">
          {type === 'photo' ? '📸 Foto Premium' : '🎬 Vídeo Premium'}
        </span>
        <span className="text-gold text-sm font-semibold">
          R$ {price.toFixed(2)}
        </span>
      </div>
    </div>
  )
}
