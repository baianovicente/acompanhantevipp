'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { 
  FiHeart, FiUser, FiStar, FiClock, FiEye,
  FiMessageCircle, FiTrendingUp, FiMapPin,
  FiArrowRight, FiCalendar, FiDollarSign
} from 'react-icons/fi'
import Header from '@/components/common/Header'
import Footer from '@/components/common/Footer'
import Link from 'next/link'

interface FavoriteProfile {
  id: string
  display_name: string
  age: number
  city: string
  state: string
  photos: string[]
  cover_photo: string
  rate_min: number
  rate_max: number
  is_available: boolean
}

export function ClientDashboard() {
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [favorites, setFavorites] = useState<FavoriteProfile[]>([])
  const [user, setUser] = useState<any>(null)
  const [stats, setStats] = useState({
    totalFavorites: 0,
    totalViews: 0,
    totalContacts: 0,
    lastActivity: 'Hoje'
  })

  const API_URL = process.env.NEXT_PUBLIC_API_URL || '${process.env.NEXT_PUBLIC_API_URL}'

  useEffect(() => {
    const userData = localStorage.getItem('user')
    if (userData) {
      try {
        const parsed = JSON.parse(userData)
        setUser(parsed)
      } catch (error) {
        console.error('Erro ao parsear user:', error)
      }
    }
    fetchDashboardData()
  }, [])

  const fetchDashboardData = async () => {
    try {
      const token = localStorage.getItem('token')
      
      const favoritesResponse = await fetch(`${API_URL}/favorites/list`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      })

      if (favoritesResponse.ok) {
        const data = await favoritesResponse.json()
        const favoritesList = data.favorites || []
        setFavorites(favoritesList)
        setStats(prev => ({
          ...prev,
          totalFavorites: favoritesList.length
        }))
      }

    } catch (error) {
      console.error('❌ Erro ao carregar dashboard:', error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-dark">
        <Header />
        <div className="pt-20 flex items-center justify-center h-screen">
          <div className="text-gold text-xl">Carregando...</div>
        </div>
        <Footer />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-dark">
      <Header />
      
      <div className="pt-20 container mx-auto px-4 py-8 max-w-6xl">
        <div className="mb-8">
          <h1 className="text-3xl font-display gold-text font-bold flex items-center space-x-3">
            <FiHeart className="text-gold" />
            <span>Meu Dashboard</span>
          </h1>
          <p className="text-gray-400 text-sm mt-1">
            Bem-vindo, {user?.email?.split('@')[0] || 'Cliente'}!
          </p>
        </div>

        {/* Stats Cards - Cliente */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          <div className="glass-effect rounded-xl p-6 border border-gold/10">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-400 text-sm">Favoritos</p>
                <p className="text-2xl font-bold text-white">{stats.totalFavorites}</p>
              </div>
              <div className="p-3 rounded-full bg-red-500/20 text-red-400">
                <FiHeart size={20} />
              </div>
            </div>
          </div>

          <div className="glass-effect rounded-xl p-6 border border-gold/10">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-400 text-sm">Perfis Vistos</p>
                <p className="text-2xl font-bold text-white">{stats.totalViews}</p>
              </div>
              <div className="p-3 rounded-full bg-blue-500/20 text-blue-400">
                <FiEye size={20} />
              </div>
            </div>
          </div>

          <div className="glass-effect rounded-xl p-6 border border-gold/10">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-400 text-sm">Contatos</p>
                <p className="text-2xl font-bold text-white">{stats.totalContacts}</p>
              </div>
              <div className="p-3 rounded-full bg-green-500/20 text-green-400">
                <FiMessageCircle size={20} />
              </div>
            </div>
          </div>
        </div>

        {/* Ações Rápidas - Cliente */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Link
            href="/favorites"
            className="glass-effect rounded-xl p-6 border border-gold/10 hover:border-gold/30 transition-all duration-300 group"
          >
            <div className="flex items-center justify-between">
              <div>
                <FiHeart className="text-gold text-2xl mb-2" />
                <h3 className="text-white font-semibold">Minhas Favoritas</h3>
                <p className="text-gray-400 text-sm">Ver todas as favoritas</p>
              </div>
              <FiArrowRight className="text-gold/60 group-hover:text-gold transition-colors" />
            </div>
          </Link>

          <Link
            href="/"
            className="glass-effect rounded-xl p-6 border border-gold/10 hover:border-gold/30 transition-all duration-300 group"
          >
            <div className="flex items-center justify-between">
              <div>
                <FiTrendingUp className="text-gold text-2xl mb-2" />
                <h3 className="text-white font-semibold">Explorar Perfis</h3>
                <p className="text-gray-400 text-sm">Encontrar acompanhantes</p>
              </div>
              <FiArrowRight className="text-gold/60 group-hover:text-gold transition-colors" />
            </div>
          </Link>

          <Link
            href="/profile/edit"
            className="glass-effect rounded-xl p-6 border border-gold/10 hover:border-gold/30 transition-all duration-300 group"
          >
            <div className="flex items-center justify-between">
              <div>
                <FiUser className="text-gold text-2xl mb-2" />
                <h3 className="text-white font-semibold">Meu Perfil</h3>
                <p className="text-gray-400 text-sm">Atualizar informações</p>
              </div>
              <FiArrowRight className="text-gold/60 group-hover:text-gold transition-colors" />
            </div>
          </Link>
        </div>

        {/* Favoritos Recentes */}
        {favorites.length > 0 && (
          <div className="mt-8 glass-effect rounded-2xl p-6 border border-gold/10">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-semibold text-gold flex items-center space-x-2">
                <FiHeart className="text-gold" />
                <span>Favoritas Recentes</span>
              </h2>
              <Link href="/favorites" className="text-gold/60 hover:text-gold text-sm transition-colors">
                Ver todas →
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {favorites.slice(0, 4).map((profile) => (
                <motion.div
                  key={profile.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="glass-effect rounded-xl overflow-hidden border border-gold/10 hover:border-gold/30 transition-all duration-300 cursor-pointer"
                  onClick={() => router.push(`/profile/${profile.id}`)}
                >
                  <div className="relative h-32">
                    <img
                      src={profile.cover_photo || (profile.photos && profile.photos[0]) || '/images/avatars/default-avatar.svg'}
                      alt={profile.display_name}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        e.currentTarget.src = '/images/avatars/default-avatar.svg'
                      }}
                    />
                    {profile.is_available && (
                      <div className="absolute top-2 left-2 bg-green-500/90 text-white text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center space-x-1">
                        <FiClock size={10} />
                        <span>Online</span>
                      </div>
                    )}
                  </div>
                  <div className="p-3">
                    <h4 className="text-white font-semibold text-sm">{profile.display_name}</h4>
                    <div className="flex items-center space-x-2 text-xs text-gray-400 mt-1">
                      <span>{profile.age} anos</span>
                      <span>•</span>
                      <div className="flex items-center">
                        <FiMapPin size={10} className="mr-0.5" />
                        <span>{profile.city}</span>
                      </div>
                    </div>
                    <div className="flex items-center justify-between mt-2">
                      <span className="text-gold font-bold text-sm">
                        R$ {profile.rate_min} - R$ {profile.rate_max}
                      </span>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        )}
      </div>

      <Footer />
    </div>
  )
}
