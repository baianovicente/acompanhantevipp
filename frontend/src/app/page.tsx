'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import Header from '@/components/common/Header'
import { BannerCarousel } from '@/components/home/BannerCarousel'
import { StoryCarousel } from '@/components/home/StoryCarousel'
import { ProfileCard } from '@/components/home/ProfileCard'
import { Filters } from '@/components/home/Filters'
import Footer from '@/components/common/Footer'
import { BottomNav } from '@/components/common/BottomNav'
import { FiHeart } from 'react-icons/fi'
import { toast } from 'react-hot-toast'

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
  plan?: string
  hasBanner?: boolean
}

const getToken = () => {
  if (typeof window === 'undefined') return null
  return localStorage.getItem('userToken') || 
         localStorage.getItem('token') || 
         localStorage.getItem('adminToken') ||
         null
}

export default function Home() {
  const router = useRouter()
  const [allProfiles, setAllProfiles] = useState<Profile[]>([])
  const [profiles, setProfiles] = useState<Profile[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showFavorites, setShowFavorites] = useState(false)
  const [isVipActive, setIsVipActive] = useState(false)
  const [favorites, setFavorites] = useState<string[]>([])
  const [isLoggedIn, setIsLoggedIn] = useState(false)
  
  const [bannerRefreshKey, setBannerRefreshKey] = useState(0)
  const [activeCategory, setActiveCategory] = useState('mulher')
  const [refreshKey, setRefreshKey] = useState(0)
  const [hasLoaded, setHasLoaded] = useState(false)
  const [isFetching, setIsFetching] = useState(false)

  const API_URL = process.env.NEXT_PUBLIC_API_URL || 'https://acompanhantevipp.com'
  const BASE_URL = API_URL

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [])

  const refreshBanners = useCallback(() => {
    setBannerRefreshKey(prev => prev + 1)
  }, [])

  useEffect(() => {
    // @ts-ignore
    window.refreshBanners = refreshBanners
    return () => {
      // @ts-ignore
      delete window.refreshBanners
    }
  }, [refreshBanners])

  const fetchProfiles = useCallback(async () => {
    if (isFetching) return
    
    try {
      setIsFetching(true)
      setLoading(true)
      setError('')
      
      const url = `${BASE_URL}/api/profiles?category=${activeCategory}`
      console.log('📡 [HOME] Buscando perfis:', url)
      
      const response = await fetch(url)
      
      if (!response.ok) {
        throw new Error(`Erro ${response.status}: ${response.statusText}`)
      }
      
      const data = await response.json()
      console.log('📡 [HOME] Dados recebidos:', data)
      
      if (data && data.profiles && Array.isArray(data.profiles)) {
        const visibleProfiles = data.profiles.filter((p: any) => p.is_visible !== false)
        const companionProfiles = visibleProfiles.filter((p: any) => p.id && p.display_name)
        
        const mappedProfiles = companionProfiles.map((p: any) => {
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
          
          const normalizeUrl = (url: string | null | undefined): string | null => {
            if (!url) return null
            if (url.startsWith('http://') || url.startsWith('https://')) {
              return url
            }
            if (url.startsWith('/')) {
              return url
            }
            return `/${url}`
          }

          const imageUrl = normalizeUrl(coverPhoto)
          const avatarUrl = normalizeUrl(p.avatar) || imageUrl || '/images/avatars/default-avatar.svg'
          
          let plan = 'basico'
          let hasBanner = false
          let isHighlight = false
          
          const userPlan = p.plan || p.subscription_plan || p.subscriptionPlan || ''
          const planLower = userPlan.toLowerCase()
          
          if (planLower === 'premium') {
            plan = 'premium'
            hasBanner = true
            isHighlight = true
          } else if (planLower === 'vip') {
            plan = 'vip'
            hasBanner = false
            isHighlight = true
          } else if (planLower === 'essencial') {
            plan = 'essencial'
            hasBanner = false
            isHighlight = false
          } else {
            plan = 'basico'
            hasBanner = false
            isHighlight = false
          }
          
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
            isHighlight: isHighlight,
            gender: p.gender || 'female',
            avatar: avatarUrl,
            whatsapp: p.whatsapp || '+5511999999999',
            coverPhoto: imageUrl,
            photos: photos.map((url: string) => normalizeUrl(url) || url).filter(Boolean),
            plan: plan,
            hasBanner: hasBanner
          }
        })
        
        console.log('📡 [HOME] Perfis carregados:', mappedProfiles.length)
        setAllProfiles(mappedProfiles)
        
        // 🔥 CORREÇÃO: Aplicar o filtro de favoritos
        if (showFavorites && favorites.length > 0) {
          const filtered = mappedProfiles.filter(profile => favorites.includes(profile.id))
          console.log('📡 [HOME] Filtrando favoritos:', filtered.length, 'perfis')
          setProfiles(filtered)
        } else {
          setProfiles(mappedProfiles)
        }
      } else {
        console.warn('⚠️ [HOME] Nenhum perfil encontrado')
        setAllProfiles([])
        setProfiles([])
      }
    } catch (error) {
      console.error('❌ [HOME] Erro ao buscar perfis:', error)
      setError('Não foi possível carregar os perfis.')
    } finally {
      setLoading(false)
      setIsFetching(false)
    }
  }, [activeCategory, BASE_URL, isFetching, showFavorites, favorites])

  const refreshData = useCallback(() => {
    setRefreshKey(prev => prev + 1)
    fetchProfiles()
    refreshBanners()
  }, [fetchProfiles, refreshBanners])

  useEffect(() => {
    // @ts-ignore
    window.refreshHome = refreshData
    return () => {
      // @ts-ignore
      delete window.refreshHome
    }
  }, [refreshData])

  useEffect(() => {
    const handleProfileUpdated = () => {
      fetchProfiles()
      refreshBanners()
    }

    window.addEventListener('profileUpdated', handleProfileUpdated)
    return () => {
      window.removeEventListener('profileUpdated', handleProfileUpdated)
    }
  }, [fetchProfiles, refreshBanners])

  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'profileUpdated' || e.key === 'token' || e.key === 'bannerUpdated') {
        fetchProfiles()
        refreshBanners()
      }
    }

    window.addEventListener('storage', handleStorageChange)
    return () => {
      window.removeEventListener('storage', handleStorageChange)
    }
  }, [fetchProfiles, refreshBanners])

  useEffect(() => {
    const token = getToken()
    setIsLoggedIn(!!token)
    
    if (!hasLoaded) {
      const loadData = async () => {
        await fetchProfiles()
        setHasLoaded(true)
        if (token) {
          await fetchFavorites()
        }
      }
      loadData()
    }
  }, [])

  const fetchFavorites = async () => {
    try {
      const token = getToken()
      if (!token) return

      const response = await fetch(`${BASE_URL}/api/favorites/list`, {
        headers: { 'Authorization': `Bearer ${token}` }
      })

      if (response.ok) {
        const data = await response.json()
        const favoritesList = data.favorites || []
        const favoriteIds = favoritesList.map((f: any) => f.profile_id || f.id)
        console.log('📡 [HOME] Favoritos carregados:', favoriteIds.length)
        setFavorites(favoriteIds)
      }
    } catch (error) {
      console.error('❌ [HOME] Erro ao buscar favoritos:', error)
    }
  }

  const handleCategoryChange = (category: string) => {
    setActiveCategory(category)
    setBannerRefreshKey(prev => prev + 1)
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

  // 🔥 CORREÇÃO: Aplicar filtro de favoritos quando showFavorites mudar
  useEffect(() => {
    if (showFavorites) {
      const filtered = allProfiles.filter(profile => favorites.includes(profile.id))
      console.log('📡 [HOME] Aplicando filtro de favoritos:', filtered.length, 'perfis')
      setProfiles(filtered)
      setIsVipActive(false)
    } else if (!isVipActive) {
      setProfiles(allProfiles)
    }
  }, [showFavorites, allProfiles, favorites, isVipActive])

  const toggleFavorites = () => {
    if (!isLoggedIn) {
      toast.error('Faça login para ver seus favoritos')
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
      const filtered = allProfiles.filter(p => 
        p.plan === 'vip' || p.plan === 'premium'
      )
      setProfiles(filtered)
      setIsVipActive(true)
      setShowFavorites(false)
    }
  }

  const displayProfiles = profiles

  if (loading && !hasLoaded) {
    return (
      <main className="min-h-screen bg-dark">
        <Header />
        <div className="pt-20 flex items-center justify-center h-screen">
          <div className="text-center">
            <div className="w-12 h-12 border-4 border-gold border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <div className="text-gold text-xl">Carregando perfis...</div>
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
      
      <div className="pt-[72px] md:pt-20">
        <section className="container mx-auto px-3 md:px-4 mt-2 md:mt-4">
          <BannerCarousel 
            key={`banner-${activeCategory}-${bannerRefreshKey}`}
            category={activeCategory}
          />
        </section>

        <section className="container mx-auto px-3 md:px-4 mt-1 md:mt-2">
          <StoryCarousel category={activeCategory} />
        </section>

        <section className="container mx-auto px-3 md:px-4 mt-1 md:mt-2">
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

        <section className="container mx-auto px-3 md:px-4 py-3 md:py-6">
          <div className="flex justify-between items-center mb-3 md:mb-5 flex-wrap gap-2">
            <h2 className="text-base md:text-2xl font-display gold-text">
              {showFavorites ? '❤️ Minhas Favoritas' : isVipActive ? '⭐ VIP' : '✨ Acompanhantes'}
            </h2>
            <div className="flex items-center space-x-2 md:space-x-3">
              <span className="text-xs md:text-sm text-gold/60">
                {displayProfiles.length}
              </span>
              <button
                onClick={toggleFavorites}
                className={`flex items-center space-x-1 md:space-x-2 px-2.5 md:px-4 py-1 md:py-2 rounded-full text-xs md:text-sm font-medium transition-all duration-300 ${
                  showFavorites
                    ? 'bg-gold text-dark'
                    : 'bg-dark-light text-gray-400 hover:text-gold hover:bg-gold/10'
                } ${!isLoggedIn ? 'opacity-50 cursor-not-allowed' : ''}`}
                title={!isLoggedIn ? 'Faça login para ver seus favoritos' : ''}
              >
                <FiHeart size={12} className={showFavorites ? 'fill-current' : ''} />
                <span>{isLoggedIn ? favorites.length : '?'}</span>
              </button>
            </div>
          </div>

          {error ? (
            <div className="text-center py-8 md:py-12">
              <div className="text-4xl mb-4">⚠️</div>
              <p className="text-red-400">{error}</p>
              <button 
                onClick={fetchProfiles}
                className="mt-4 btn-gold text-sm px-4 py-2"
              >
                Tentar novamente
              </button>
            </div>
          ) : displayProfiles.length === 0 ? (
            <div className="text-center py-8 md:py-12 glass-effect rounded-2xl border border-gold/10">
              <div className="text-6xl mb-4">{showFavorites ? '💔' : '🔍'}</div>
              <h3 className="text-lg md:text-xl text-white font-semibold mb-2">
                {showFavorites ? 'Nenhuma favorita' : isVipActive ? 'Nenhum VIP' : 'Nenhum perfil'}
              </h3>
              <p className="text-gray-400 text-sm md:text-base">
                {showFavorites 
                  ? 'Explore os perfis e clique no ❤️ para adicionar.'
                  : isVipActive
                  ? 'Nenhum perfil VIP disponível no momento.'
                  : 'Seja o primeiro a criar um perfil!'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 xl:grid-cols-7 gap-2 md:gap-4">
              {displayProfiles.map((profile) => (
                <ProfileCard key={profile.id} profile={profile} />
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