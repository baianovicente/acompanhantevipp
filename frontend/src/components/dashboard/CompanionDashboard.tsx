'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { 
  FiCamera, FiUser, FiStar, FiEye, FiTrendingUp,
  FiCalendar, FiHeart, FiArrowRight, FiDollarSign,
  FiMessageCircle, FiBarChart2, FiUsers
} from 'react-icons/fi'
import Header from '@/components/common/Header'
import Footer from '@/components/common/Footer'
import Link from 'next/link'

export function CompanionDashboard() {
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState({
    photos: 0,
    views: 0,
    favorites: 0,
    profileViews: 0,
    earnings: 0,
    rating: 0
  })
  const [user, setUser] = useState<any>(null)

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
    fetchStats()
  }, [])

  const fetchStats = async () => {
    try {
      const token = localStorage.getItem('token')
      const profileId = localStorage.getItem('profileId')
      
      if (!profileId) {
        setLoading(false)
        return
      }

      const response = await fetch(`${API_URL}/profiles/${profileId}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      })

      if (response.ok) {
        const data = await response.json()
        setStats({
          photos: data.photos?.length || 0,
          views: data.views_count || 0,
          favorites: data.favorites_count || 0,
          profileViews: data.profile_views || 0,
          earnings: data.earnings || 0,
          rating: data.rating || 0
        })
      }
    } catch (error) {
      console.error('❌ Erro ao buscar estatísticas:', error)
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
            <FiStar className="text-gold" />
            <span>Dashboard da Acompanhante</span>
          </h1>
          <p className="text-gray-400 text-sm mt-1">
            Bem-vinda, {user?.email?.split('@')[0] || 'Acompanhante'}!
          </p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <div className="glass-effect rounded-xl p-6 border border-gold/10">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-400 text-sm">Fotos</p>
                <p className="text-2xl font-bold text-white">{stats.photos}</p>
              </div>
              <div className="p-3 rounded-full bg-gold/20 text-gold">
                <FiCamera size={20} />
              </div>
            </div>
            <Link href="/dashboard/photos" className="text-gold text-sm hover:underline mt-2 block">
              Gerenciar →
            </Link>
          </div>

          <div className="glass-effect rounded-xl p-6 border border-gold/10">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-400 text-sm">Visualizações</p>
                <p className="text-2xl font-bold text-white">{stats.views}</p>
              </div>
              <div className="p-3 rounded-full bg-blue-500/20 text-blue-400">
                <FiEye size={20} />
              </div>
            </div>
          </div>

          <div className="glass-effect rounded-xl p-6 border border-gold/10">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-400 text-sm">Favoritos</p>
                <p className="text-2xl font-bold text-white">{stats.favorites}</p>
              </div>
              <div className="p-3 rounded-full bg-red-500/20 text-red-400">
                <FiHeart size={20} />
              </div>
            </div>
          </div>

          <div className="glass-effect rounded-xl p-6 border border-gold/10">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-400 text-sm">Avaliação</p>
                <p className="text-2xl font-bold text-white">{stats.rating} ★</p>
              </div>
              <div className="p-3 rounded-full bg-yellow-500/20 text-yellow-400">
                <FiStar size={20} />
              </div>
            </div>
          </div>
        </div>

        {/* Ações Rápidas - Acompanhante */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <Link
            href="/dashboard/profile"
            className="glass-effect rounded-xl p-6 border border-gold/10 hover:border-gold/30 transition-all duration-300 group"
          >
            <div className="flex items-center justify-between">
              <div>
                <FiUser className="text-gold text-2xl mb-2" />
                <h3 className="text-white font-semibold">Editar Perfil</h3>
                <p className="text-gray-400 text-sm">Atualizar suas informações</p>
              </div>
              <FiArrowRight className="text-gold/60 group-hover:text-gold transition-colors" />
            </div>
          </Link>

          <Link
            href="/dashboard/photos"
            className="glass-effect rounded-xl p-6 border border-gold/10 hover:border-gold/30 transition-all duration-300 group"
          >
            <div className="flex items-center justify-between">
              <div>
                <FiCamera className="text-gold text-2xl mb-2" />
                <h3 className="text-white font-semibold">Gerenciar Fotos</h3>
                <p className="text-gray-400 text-sm">Adicionar ou remover fotos</p>
              </div>
              <FiArrowRight className="text-gold/60 group-hover:text-gold transition-colors" />
            </div>
          </Link>

          <Link
            href="/dashboard/subscription"
            className="glass-effect rounded-xl p-6 border border-gold/10 hover:border-gold/30 transition-all duration-300 group"
          >
            <div className="flex items-center justify-between">
              <div>
                <FiStar className="text-gold text-2xl mb-2" />
                <h3 className="text-white font-semibold">Assinatura</h3>
                <p className="text-gray-400 text-sm">Planos e benefícios</p>
              </div>
              <FiArrowRight className="text-gold/60 group-hover:text-gold transition-colors" />
            </div>
          </Link>
        </div>
      </div>

      <Footer />
    </div>
  )
}
