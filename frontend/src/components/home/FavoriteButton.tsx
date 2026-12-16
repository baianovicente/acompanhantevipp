'use client'

import { useState, useEffect } from 'react'
import { FiHeart } from 'react-icons/fi'
import { useRouter } from 'next/navigation'
import api from '@/lib/api' // ✅ USANDO O api CONFIGURADO

interface FavoriteButtonProps {
  profileId: string
  size?: 'sm' | 'md' | 'lg'
  showCount?: boolean
  onToggle?: (isFavorite: boolean) => void
}

export function FavoriteButton({ 
  profileId, 
  size = 'md',
  showCount = false,
  onToggle 
}: FavoriteButtonProps) {
  const router = useRouter()
  const [isFavorite, setIsFavorite] = useState(false)
  const [count, setCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [toggling, setToggling] = useState(false)
  const [isLoggedIn, setIsLoggedIn] = useState(false)

  const sizeClasses = {
    sm: 'p-1.5 text-sm',
    md: 'p-2 text-base',
    lg: 'p-3 text-lg'
  }

  const iconSizes = {
    sm: 14,
    md: 18,
    lg: 24
  }

  useEffect(() => {
    const token = localStorage.getItem('token') || localStorage.getItem('userToken')
    setIsLoggedIn(!!token)
    
    if (token) {
      checkFavorite()
      fetchCount()
    } else {
      setLoading(false)
    }
  }, [profileId])

  const checkFavorite = async () => {
    try {
      const token = localStorage.getItem('token') || localStorage.getItem('userToken')
      if (!token) {
        setLoading(false)
        return
      }

      // ✅ CORRIGIDO: Usando api (já tem /api)
      const response = await api.get(`/favorites/check/${profileId}`)
      setIsFavorite(response.data.isFavorite || false)
    } catch (error) {
      console.warn('⚠️ Erro ao verificar favorito:', error)
    } finally {
      setLoading(false)
    }
  }

  const fetchCount = async () => {
    try {
      // ✅ CORRIGIDO: Usando api (já tem /api)
      const response = await api.get(`/favorites/count/${profileId}`)
      setCount(response.data.count || 0)
    } catch (error) {
      console.warn('⚠️ Erro ao buscar contagem:', error)
    }
  }

  const toggleFavorite = async (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    
    if (!isLoggedIn) {
      alert('Faça login para adicionar aos favoritos')
      router.push('/login')
      return
    }

    if (toggling) return

    setToggling(true)
    try {
      const token = localStorage.getItem('token') || localStorage.getItem('userToken')
      if (!token) {
        alert('Faça login para adicionar aos favoritos')
        router.push('/login')
        return
      }

      // ✅ CORRIGIDO: Usando api (já tem /api)
      const response = await api.post(`/favorites/toggle`, { profileId })

      const data = response.data
      
      setIsFavorite(data.isFavorite || false)
      setCount(data.count || 0)

      if (onToggle) {
        onToggle(data.isFavorite || false)
      }

    } catch (error: any) {
      console.error('❌ Erro ao favoritar:', error)
      
      if (error.response?.status === 401) {
        alert('Sua sessão expirou. Faça login novamente.')
        localStorage.removeItem('token')
        localStorage.removeItem('userToken')
        router.push('/login')
        return
      }
      
      alert(error.response?.data?.error || 'Erro ao atualizar favorito')
    } finally {
      setToggling(false)
    }
  }

  if (loading) {
    return (
      <button className={`${sizeClasses[size]} rounded-full bg-dark-light/50 animate-pulse`} disabled>
        <FiHeart size={iconSizes[size]} className="text-gray-500" />
      </button>
    )
  }

  return (
    <button
      onClick={toggleFavorite}
      disabled={toggling}
      className={`${sizeClasses[size]} rounded-full transition-all duration-300 flex items-center space-x-1 ${
        isFavorite
          ? 'bg-red-500/20 text-red-500 hover:bg-red-500/30'
          : 'bg-dark/60 backdrop-blur-sm text-gray-400 hover:text-red-500 hover:bg-red-500/10'
      } ${toggling ? 'opacity-50 cursor-not-allowed' : ''}`}
      title={isFavorite ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}
    >
      {toggling ? (
        <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
      ) : (
        <FiHeart 
          size={iconSizes[size]} 
          className={isFavorite ? 'fill-current' : ''}
        />
      )}
      {showCount && count > 0 && (
        <span className="text-xs font-medium">{count}</span>
      )}
    </button>
  )
}