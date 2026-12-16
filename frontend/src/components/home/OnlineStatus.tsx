'use client'

import { useState, useEffect } from 'react'
import { FiCircle, FiClock } from 'react-icons/fi'

interface OnlineStatusProps {
  profileId: string
  isOwner?: boolean
  onStatusChange?: (status: boolean) => void
}

export function OnlineStatus({ profileId, isOwner = false, onStatusChange }: OnlineStatusProps) {
  const [isOnline, setIsOnline] = useState(false)
  const [isAvailable, setIsAvailable] = useState(false)
  const [loading, setLoading] = useState(true)
  const [updating, setUpdating] = useState(false)
  const [lastActive, setLastActive] = useState<string | null>(null)
  const [hasLoaded, setHasLoaded] = useState(false)

  const API_URL = process.env.NEXT_PUBLIC_API_URL || 'https://acompanhantevipp.com/api'

  // 🔧 CORRIGIDO: Carrega UMA ÚNICA VEZ - SEM POLLING
  useEffect(() => {
    if (!hasLoaded) {
      fetchStatus()
      setHasLoaded(true)
    }
  }, [profileId, hasLoaded])

  // useEffect(() => {
  //   fetchStatus()
  //   return () => clearInterval(interval)
  // }, [profileId])

  const fetchStatus = async () => {
    try {
      const response = await fetch(`${API_URL}/status/status/${profileId}`)
      if (response.ok) {
        const data = await response.json()
        setIsOnline(data.is_online)
        setIsAvailable(data.is_available)
        if (data.last_active) {
          setLastActive(new Date(data.last_active).toLocaleString('pt-BR'))
        }
      }
    } catch (error) {
      console.error('❌ Erro ao buscar status:', error)
    } finally {
      setLoading(false)
    }
  }

  const toggleStatus = async () => {
    if (!isOwner || updating) return
    
    setUpdating(true)
    try {
      const token = localStorage.getItem('token')
      const newStatus = !isAvailable
      
      const response = await fetch(`${API_URL}/status/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ is_available: newStatus })
      })
      
      if (response.ok) {
        const data = await response.json()
        setIsAvailable(data.is_available)
        setIsOnline(data.is_available)
        if (onStatusChange) {
          onStatusChange(data.is_available)
        }
      }
    } catch (error) {
      console.error('❌ Erro ao atualizar status:', error)
    } finally {
      setUpdating(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center space-x-2 px-3 py-1 rounded-full bg-dark-light/50 animate-pulse">
        <div className="w-2 h-2 rounded-full bg-gray-600" />
        <span className="text-xs text-gray-500">Carregando...</span>
      </div>
    )
  }

  return (
    <div className="flex items-center space-x-2">
      {/* Indicador de Status */}
      <div 
        className={`flex items-center space-x-2 px-3 py-1.5 rounded-full transition-all duration-300 ${
          isOnline 
            ? 'bg-green-500/20 border border-green-500/30' 
            : isAvailable 
              ? 'bg-yellow-500/20 border border-yellow-500/30'
              : 'bg-gray-500/20 border border-gray-500/30'
        }`}
      >
        <div className={`relative`}>
          <FiCircle 
            size={10} 
            className={`fill-current ${
              isOnline 
                ? 'text-green-400' 
                : isAvailable 
                  ? 'text-yellow-400 animate-pulse'
                  : 'text-gray-500'
            }`} 
          />
          {isOnline && (
            <div className="absolute inset-0 animate-ping">
              <FiCircle size={10} className="text-green-400 fill-current opacity-75" />
            </div>
          )}
        </div>
        <span className={`text-xs font-medium ${
          isOnline 
            ? 'text-green-400' 
            : isAvailable 
              ? 'text-yellow-400'
              : 'text-gray-400'
        }`}>
          {isOnline ? 'Online' : isAvailable ? 'Ausente' : 'Offline'}
        </span>
        {lastActive && !isOnline && (
          <span className="text-[10px] text-gray-500 hidden sm:inline">
            • {lastActive}
          </span>
        )}
      </div>

      {/* Botão para DONO do perfil */}
      {isOwner && (
        <button
          onClick={toggleStatus}
          disabled={updating}
          className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all duration-300 flex items-center space-x-1 ${
            isAvailable
              ? 'bg-red-500/20 text-red-400 hover:bg-red-500/30 border border-red-500/20'
              : 'bg-green-500/20 text-green-400 hover:bg-green-500/30 border border-green-500/20'
          } disabled:opacity-50 disabled:cursor-not-allowed`}
        >
          {updating ? (
            <div className="w-3 h-3 border-2 border-current border-t-transparent rounded-full animate-spin" />
          ) : (
            <>
              <FiClock size={12} />
              <span>{isAvailable ? 'Ficar Offline' : 'Ficar Online'}</span>
            </>
          )}
        </button>
      )}
    </div>
  )
}