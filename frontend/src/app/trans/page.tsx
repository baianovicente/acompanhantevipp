'use client'

import { useState, useEffect, useCallback } from 'react'
import Header from '@/components/common/Header'
import { BannerCarousel } from '@/components/home/BannerCarousel'
import { StoryCarousel } from '@/components/home/StoryCarousel'
import { ProfileCard } from '@/components/home/ProfileCard'
import { Filters } from '@/components/home/Filters'
import Footer from '@/components/common/Footer'
import { BottomNav } from '@/components/common/BottomNav'
import { FiHeart } from 'react-icons/fi'
import { userAuth } from '@/lib/auth'
import api from '@/lib/api' // ✅ USANDO O api CONFIGURADO

interface Profile {
  id: string
  name: string
  display_name?: string
  age: number
  city: string
  state: string
  rate: number
  isVerified: boolean
  isAvailable: boolean
  isHighlight: boolean
  avatar: string
  whatsapp: string
  coverPhoto?: string
  photos?: string[]
  gender?: string
}

export default function TransPage() {
  const [allProfiles, setAllProfiles] = useState<Profile[]>([])
  const [profiles, setProfiles] = useState<Profile[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showFavorites, setShowFavorites] = useState(false)
  const [isVipActive, setIsVipActive] = useState(false)
  const [favorites, setFavorites] = useState<string[]>([])
  const [isLoggedIn, setIsLoggedIn] = useState(false)
  const [refreshKey, setRefreshKey] = useState(0)
  const [activeCategory] = useState('trans')

  const API_URL = (process.env.NEXT_PUBLIC_API_URL || 'https://acompanhantevipp.com/api').replace(/\/api$/, '')


  const fetchProfiles = useCallback(async () => {
    try {
      setLoading(true)
      setError('')
      
      // ✅ CORRIGIDO: Usando api (já tem /api)
      const response = await api.get('/profiles', {
        params: { 
          category: activeCategory,
          limit: 100
        }
      })
      
      
      if (response.data && response.data.profiles && Array.isArray(response.data.profiles)) {
        const visibleProfiles = response.data.profiles.filter((p: any) => p.is_visible !== false)
        
        const mappedProfiles = visibleProfiles.map((p: any) => {
          let photos = []
          if (Array.isArray(p.photos)) {
            photos = p.photos
          } else if (typeof p.photos === 'string') {
            try {
              photos = JSON.parse(p.photos)
            } catch (e) {
              photos = []
            }
          }
          
          const coverPhoto = p.cover_photo || p.avatar || (photos.length > 0 ? photos[0] : null)
          const baseUrl = API_URL
          const imageUrl = coverPhoto ? (coverPhoto.startsWith('http') ? coverPhoto : `${baseUrl}${coverPhoto}`) : null
          
          return {
            id: p.id,
            name: p.display_name || p.name || 'Acompanhante',
            display_name: p.display_name || p.name || 'Acompanhante',
            age: p.age || 25,
            city: p.city || 'São Paulo',
            state: p.state || 'SP',
            rate: Number(p.rate_min) || Number(p.rate) || 300,
            isVerified: p.is_verified || false,
            isAvailable: p.is_available || false,
            isHighlight: p.is_highlight || false,
            gender: p.gender || 'trans',
            avatar: p.avatar || imageUrl || '/images/avatars/default-avatar.svg',
            whatsapp: p.whatsapp || '',
            coverPhoto: imageUrl,
            photos: photos.map((url: string) => url.startsWith('http') ? url : `${baseUrl}${url}`).filter(Boolean)
          }
        })
        
        setAllProfiles(mappedProfiles)
        setProfiles(mappedProfiles)
      } else {
        console.warn(`⚠️ [Trans] Nenhum perfil encontrado`)
        setAllProfiles([])
        setProfiles([])
      }
    } catch (error) {
      console.error(`❌ [Trans] Erro ao buscar perfis:`, error)
      setError('Não foi possível carregar os perfis.')
    } finally {
      setLoading(false)
    }
  }, [activeCategory])

  // ✅ FUNÇÃO PARA RECARREGAR DADOS
  const refreshData = useCallback(() => {
    setRefreshKey(prev => prev + 1)
    fetchProfiles()
  }, [fetchProfiles])

  // ✅ REGISTRAR window.refreshHome
  useEffect(() => {
    // @ts-ignore
    window.refreshHome = refreshData
    return () => {
      // @ts-ignore
      delete window.refreshHome
    }
  }, [refreshData])

  // ✅ ESCUTAR EVENTO DE ATUALIZAÇÃO DE PERFIL
  useEffect(() => {
    const handleProfileUpdated = (event: CustomEvent) => {
      fetchProfiles()
    }

    window.addEventListener('profileUpdated', handleProfileUpdated as EventListener)
    return () => {
      window.removeEventListener('profileUpdated', handleProfileUpdated as EventListener)
    }
  }, [fetchProfiles])

  // ✅ ESCUTAR MUDANÇAS NO LOCALSTORAGE
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'profileUpdated' || e.key === 'token') {
        fetchProfiles()
      }
    }

    window.addEventListener('storage', handleStorageChange)
    return () => {
      window.removeEventListener('storage', handleStorageChange)
    }
  }, [fetchProfiles])

  // ✅ RECARREGAR DADOS QUANDO A PÁGINA GANHAR FOCO
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        fetchProfiles()
      }
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }, [fetchProfiles])

  // ✅ CARREGAR DADOS INICIAIS
  useEffect(() => {
    const token = userAuth.getToken()
    setIsLoggedIn(!!token)
    
    const loadData = async () => {
      await fetchProfiles()
      
      if (token) {
        setTimeout(() => fetchFavorites(), 2000)
      }
    }
    
    loadData()
  }, [refreshKey])

  const fetchFavorites = async () => {
    try {
      const token = userAuth.getToken()
      if (!token) return

      // ✅ CORRIGIDO: Usando api (já tem /api)
      const response = await api.get('/favorites/list')

      if (response.data) {
        const favoritesList = response.data.favorites || []
        const favoriteIds = favoritesList.map((f: any) => f.id)
        setFavorites(favoriteIds)
      }
    } catch (error) {
      console.error('❌ [Trans] Erro ao buscar favoritos:', error)
    }
  }

  const handleSearch = (filters: any) => {
    let filtered = [...allProfiles]
    
    if (filters.city) {
      filtered = filtered.filter(p => p.city?.toLowerCase().includes(filters.city.toLowerCase()))
    }
    
    if (filters.minRate) {
      filtered = filtered.filter(p => p.rate >= Number(filters.minRate))
    }
    
    if (filters.maxRate) {
      filtered = filtered.filter(p => p.rate <= Number(filters.maxRate))
    }
    
    if (filters.gender) {
      filtered = filtered.filter(p => p.gender === filters.gender)
    }
    
    if (filters.availability === 'online') {
      filtered = filtered.filter(p => p.isAvailable === true)
    } else if (filters.availability === 'offline') {
      filtered = filtered.filter(p => p.isAvailable === false)
    }
    
    setProfiles(filtered)
  }

  useEffect(() => {
    if (showFavorites) {
      const filtered = allProfiles.filter(profile => favorites.includes(profile.id))
      setProfiles(filtered)
      setIsVipActive(false)
    } else {
      setProfiles(allProfiles)
    }
  }, [showFavorites, allProfiles, favorites])

  const toggleFavorites = () => {
    if (!isLoggedIn) {
      alert('Faça login para ver seus favoritos')
      return
    }
    setShowFavorites(!showFavorites)
    if (!showFavorites) {
      setTimeout(() => fetchFavorites(), 500)
    }
  }

  const handleVipFilter = () => {
    if (isVipActive) {
      setProfiles(allProfiles)
      setIsVipActive(false)
      setShowFavorites(false)
    } else {
      const filtered = allProfiles.filter(p => p.isHighlight === true)
      setProfiles(filtered)
      setIsVipActive(true)
      setShowFavorites(false)
    }
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-dark">
        <Header />
        <div className="pt-20 flex items-center justify-center h-screen">
          <div className="text-center">
            <div className="w-12 h-12 border-4 border-gold border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <div className="text-gold text-xl">Carregando perfis trans...</div>
          </div>
        </div>
        <BottomNav />
        <Footer />
      </main>
    )
  }

  return (
    <main className="min-h-screen bg-dark">
      <Header />
      
      <div className="pt-20">
        <section className="container mx-auto px-4 py-4">
          <BannerCarousel category={activeCategory} />
        </section>

        <section className="container mx-auto px-4 py-2">
          <StoryCarousel category="trans" />
        </section>

        <section className="container mx-auto px-4 pb-2">
          <Filters 
            onSearch={handleSearch}
            onClear={() => {
              setProfiles(allProfiles)
              setIsVipActive(false)
              setShowFavorites(false)
            }}
            onVipFilter={handleVipFilter}
            isVipActive={isVipActive}
          />
        </section>

        <section className="container mx-auto px-4 py-6">
          <div className="flex justify-between items-center mb-6 flex-wrap gap-4">
            <div className="flex items-center space-x-4">
              <h2 className="text-2xl font-display gold-text">
                {showFavorites ? '❤️ Trans Favoritas' : isVipActive ? '⭐ VIP' : '⚧ Trans'}
              </h2>
            </div>
            <div className="flex items-center space-x-4">
              <span className="text-sm text-gold/60">
                {profiles.length} perfis {showFavorites ? 'favoritos' : isVipActive ? 'VIP' : 'disponíveis'}
              </span>
              <button
                onClick={toggleFavorites}
                className={`flex items-center space-x-2 px-4 py-2 rounded-full text-sm font-medium transition-all duration-300 ${
                  showFavorites
                    ? 'bg-gold text-dark'
                    : 'bg-dark-light text-gray-400 hover:text-gold hover:bg-gold/10'
                } ${!isLoggedIn ? 'opacity-50 cursor-not-allowed' : ''}`}
                title={!isLoggedIn ? 'Faça login para ver seus favoritos' : ''}
              >
                <FiHeart size={16} className={showFavorites ? 'fill-current' : ''} />
                <span>Favoritas ({isLoggedIn ? favorites.length : '?'})</span>
              </button>
            </div>
          </div>

          {error ? (
            <div className="text-center py-12">
              <div className="text-4xl mb-4">⚠️</div>
              <p className="text-red-400">{error}</p>
              <button 
                onClick={fetchProfiles}
                className="mt-4 btn-gold text-sm px-4 py-2"
              >
                Tentar novamente
              </button>
            </div>
          ) : profiles.length === 0 ? (
            <div className="text-center py-12">
              <div className="text-6xl mb-4">{showFavorites ? '💔' : '🔍'}</div>
              <h3 className="text-xl text-white font-semibold mb-2">
                {showFavorites ? 'Nenhuma trans favorita encontrada' : isVipActive ? 'Nenhum perfil trans VIP' : 'Nenhum perfil trans encontrado'}
              </h3>
              <p className="text-gray-400">
                {showFavorites 
                  ? 'Você ainda não tem perfis trans favoritos. Explore os perfis e clique no ❤️ para adicionar.'
                  : isVipActive
                  ? 'Nenhum perfil trans VIP disponível no momento.'
                  : 'Nenhum perfil trans encontrado.'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 xl:grid-cols-7 gap-4">
              {profiles.map((profile) => (
                <ProfileCard key={`${profile.id}-${refreshKey}`} profile={profile} />
              ))}
            </div>
          )}
        </section>
      </div>

      <BottomNav />
      <Footer />
    </main>
  )
}