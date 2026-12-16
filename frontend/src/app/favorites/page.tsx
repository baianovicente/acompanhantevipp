'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Header from '@/components/common/Header'
import Footer from '@/components/common/Footer'
import { BottomNav } from '@/components/common/BottomNav'
import { ProfileCard } from '@/components/home/ProfileCard'
import { FiHeart, FiArrowLeft, FiRefreshCw, FiX } from 'react-icons/fi'
import { getImageUrl } from '@/lib/imageUtils'

interface FavoriteItem {
  id: string
  profile_id: string
  display_name: string
  name: string
  age: number
  city: string
  state: string
  rate: number
  isVerified: boolean
  isAvailable: boolean
  isHighlight: boolean
  avatar: string
  whatsapp: string
  coverPhoto: string
  photos: string[]
  gender: string
}

export default function FavoritesPage() {
  const router = useRouter()
  const [favorites, setFavorites] = useState<FavoriteItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [removingId, setRemovingId] = useState<string | null>(null)

  const API_URL = 'https://acompanhantevipp.com'

  const getToken = () => {
    if (typeof window === 'undefined') return null
    return localStorage.getItem('userToken') || 
           localStorage.getItem('token') || 
           localStorage.getItem('adminToken')
  }

  const loadFavorites = async () => {
    try {
      setLoading(true)
      setError('')
      
      const token = getToken()
      
      if (!token) {
        setError('Faça login para ver seus favoritos')
        setLoading(false)
        return
      }

      const response = await fetch(`${API_URL}/api/favorites/list`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      })
      
      const data = await response.json()
      
      if (data.success && data.favorites) {
        const mappedFavorites = data.favorites.map((item: any) => {
          const profile = item.profile || item
          
          let photos: string[] = []
          if (Array.isArray(profile.photos)) {
            photos = profile.photos
          } else if (typeof profile.photos === 'string') {
            try {
              photos = JSON.parse(profile.photos)
            } catch (e) {
              photos = []
            }
          }
          
          const coverPhoto = profile.cover_photo || profile.avatar || (photos.length > 0 ? photos[0] : null)
          const imageUrl = coverPhoto ? getImageUrl(coverPhoto) : '/images/avatars/default-avatar.svg'
          
          const isVerified = profile.is_verified === 1 || profile.is_verified === true
          const isAvailable = profile.is_available === 1 || profile.is_available === true
          const isHighlight = profile.is_highlight === 1 || profile.is_highlight === true
          const rate = Number(profile.rate_min) || Number(profile.rate) || 300
          
          return {
            id: profile.id,
            profile_id: profile.id,
            display_name: profile.display_name || profile.name || 'Acompanhante',
            name: profile.display_name || profile.name || 'Acompanhante',
            age: profile.age || 25,
            city: profile.city || 'São Paulo',
            state: profile.state || 'SP',
            rate: rate,
            isVerified: isVerified,
            isAvailable: isAvailable,
            isHighlight: isHighlight,
            avatar: imageUrl,
            whatsapp: profile.whatsapp || '',
            coverPhoto: imageUrl,
            photos: photos.map((url: string) => getImageUrl(url)).filter(Boolean),
            gender: profile.gender || 'female'
          }
        })
        
        setFavorites(mappedFavorites)
      } else {
        setFavorites([])
        setError(data.error || 'Nenhum favorito encontrado')
      }
    } catch (err) {
      console.error('❌ [Favorites] Erro:', err)
      setError('Erro ao carregar favoritos')
    } finally {
      setLoading(false)
    }
  }

  // 🔥 FUNÇÃO REMOVER CHAMADA PELO BOTÃO DO PROFILE CARD
  const handleRemoveFavorite = async (profileId: string) => {
    if (!profileId) {
      setError('ID inválido')
      return
    }

    setRemovingId(profileId)

    try {
      const token = getToken()
      if (!token) {
        setError('Faça login para remover favoritos')
        setRemovingId(null)
        return
      }

      console.log(`🗑️ [Favorites] Removendo profileId: ${profileId}`)
      
      const response = await fetch(`${API_URL}/api/favorites/remove`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ profileId })
      })
      
      const data = await response.json()
      
      if (data.success) {
        // 🔥 Remove da lista
        setFavorites(prev => prev.filter(p => p.profile_id !== profileId))
      } else {
        setError(data.error || 'Erro ao remover favorito')
        if (data.error === 'Favorito não encontrado') {
          await loadFavorites()
        }
      }
    } catch (err) {
      console.error('❌ [Favorites] Erro ao remover:', err)
      setError('Erro ao remover favorito')
    } finally {
      setRemovingId(null)
    }
  }

  useEffect(() => {
    const token = getToken()
    if (!token) {
      router.push('/login')
      return
    }
    loadFavorites()
  }, [])

  if (loading) {
    return (
      <div className="min-h-screen bg-dark">
        <Header />
        <div className="pt-20 flex items-center justify-center h-screen">
          <div className="text-center">
            <div className="w-12 h-12 border-4 border-gold border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <div className="text-gold text-xl">Carregando favoritos...</div>
          </div>
        </div>
        <BottomNav />
        <Footer />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-dark pb-20">
      <Header />
      <div className="pt-20 container mx-auto px-4 py-8 max-w-6xl">
        <div className="flex items-center space-x-4 mb-8">
          <button onClick={() => router.back()} className="text-gold/60 hover:text-gold">
            <FiArrowLeft size={24} />
          </button>
          <div className="flex-1">
            <h1 className="text-3xl font-display gold-text font-bold flex items-center space-x-3">
              <FiHeart className="text-red-500 fill-current" />
              <span>Meus Favoritos</span>
            </h1>
            <p className="text-gray-400 text-sm mt-1">
              {favorites.length} {favorites.length === 1 ? 'perfil' : 'perfis'} favoritados
            </p>
          </div>
          <button onClick={loadFavorites} className="text-gold/60 hover:text-gold p-2">
            <FiRefreshCw size={20} />
          </button>
        </div>

        {error && (
          <div className="bg-red-500/10 border border-red-500/20 text-red-400 px-4 py-3 rounded-lg mb-4 flex items-center justify-between">
            <span>{error}</span>
            <button onClick={() => setError('')} className="text-red-400/60 hover:text-red-400">
              <FiX size={18} />
            </button>
          </div>
        )}

        {favorites.length === 0 ? (
          <div className="text-center py-16 glass-effect rounded-2xl border border-gold/10">
            <div className="text-6xl mb-4">💔</div>
            <h3 className="text-xl text-white font-semibold mb-2">Nenhum favorito ainda</h3>
            <p className="text-gray-400">Comece a favoritar perfis que você gosta!</p>
            <button onClick={() => router.push('/')} className="mt-4 px-6 py-2 bg-gold text-dark rounded-full font-semibold hover:bg-gold/80 transition-colors">
              Ver perfis
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            {favorites.map((profile) => (
              <div key={profile.id} className="relative">
                {/* 🔥 ProfileCard já tem o botão de favorito - NÃO ADICIONAR OUTRO */}
                <ProfileCard 
                  profile={profile} 
                  onRemoveFavorite={handleRemoveFavorite}
                />
              </div>
            ))}
          </div>
        )}
      </div>
      <BottomNav />
      <Footer />
    </div>
  )
}