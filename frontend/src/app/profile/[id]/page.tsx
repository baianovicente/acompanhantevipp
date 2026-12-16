'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  FiArrowLeft, FiX, FiChevronLeft, FiChevronRight, 
  FiMapPin, FiShield, FiStar, FiCircle, FiPower,
  FiCamera, FiHeart, FiShare2, FiClock, FiUser,
  FiAward, FiInfo, FiPlay, FiPlus, FiEye,
  FiMoreVertical, FiTrash2, FiMessageCircle
} from 'react-icons/fi'
import { FaWhatsapp, FaInstagram, FaTwitter, FaYoutube } from 'react-icons/fa'
import api from '@/lib/api'
import Header from '@/components/common/Header'
import Footer from '@/components/common/Footer'
import { toast } from 'react-hot-toast'

// 🔧 MAPEAMENTO COMPLETO DE PROFILE_ID PARA USER_ID
const PROFILE_TO_USER_MAP: Record<string, string> = {
  '26be724f-c32e-4ea6-a710-a180cab0e99c': '1dd66984-c4d8-46cf-951e-cc5b506500a1',
  '114aaedc-8956-11f1-a350-1ddaef20d1b7': '1dd66984-c4d8-46cf-951e-cc5b506500a1',
  'c933ef99-1ac5-4a29-baab-90aed7c56007': 'c3f5a5c0-d050-49f8-8706-67cfd27786dc',
  '045fd1d2-b892-4d9b-9e39-ec7c14c72263': '4e914235-452e-4c64-9638-c173176f5b3d',
  'c633c013-fa27-498f-945b-34a33367efd5': 'fbc7871d-6ca8-4607-ba2f-4f387d588b98',
  '01017dad-be22-472b-b576-b37190ca0a40': '9e272f10-40cd-4f5e-830a-54be0e44acf1',
  '068bd164-864b-11f1-a054-c78339943a64': 'f0890c7d-199f-4567-95ab-8bf590df2e97',
  '068b95a0-864b-11f1-a054-c78339943a64': 'aebf9ad0-9a9a-4851-b8ca-6453a1b2b15f',
  '068bcc46-864b-11f1-a054-c78339943a64': '4cdcf5eb-123a-4173-ba4d-5b7076ee2b66',
  'ad813f59-016a-4f1f-965d-256e021ea71d': '3164341c-dfd1-4919-82d2-15fe2b8f6367',
  '068bce62-864b-11f1-a054-c78339943a64': 'd5060073-7ce4-4aee-a874-acbd5ccc3b69',
}

const getUserIdFromProfileId = (profileId: string): string => {
  console.log('🔄 getUserIdFromProfileId recebeu:', profileId)
  
  const knownUserIds = [
    '1dd66984-c4d8-46cf-951e-cc5b506500a1',
    'c3f5a5c0-d050-49f8-8706-67cfd27786dc',
    '4e914235-452e-4c64-9638-c173176f5b3d',
    'fbc7871d-6ca8-4607-ba2f-4f387d588b98',
    '9e272f10-40cd-4f5e-830a-54be0e44acf1',
    'f0890c7d-199f-4567-95ab-8bf590df2e97',
    'aebf9ad0-9a9a-4851-b8ca-6453a1b2b15f',
    '4cdcf5eb-123a-4173-ba4d-5b7076ee2b66',
    '3164341c-dfd1-4919-82d2-15fe2b8f6367',
    'd5060073-7ce4-4aee-a874-acbd5ccc3b69',
  ]
  
  if (knownUserIds.includes(profileId)) {
    console.log('✅ É um user_id conhecido:', profileId)
    return profileId
  }
  
  if (PROFILE_TO_USER_MAP[profileId]) {
    const converted = PROFILE_TO_USER_MAP[profileId]
    console.log('✅ Convertido profile_id para user_id:', profileId, '->', converted)
    return converted
  }
  
  console.log('⚠️ ID não encontrado no mapa, retornando original:', profileId)
  return profileId
}

// 🔧 FUNÇÃO PARA PEGAR O USUÁRIO LOGADO
const getCurrentUserId = (): string | null => {
  if (typeof window === 'undefined') return null
  const token = localStorage.getItem('userToken') || localStorage.getItem('token')
  if (!token) return null
  try {
    const payload = JSON.parse(atob(token.split('.')[1]))
    return payload.id || payload.userId || null
  } catch {
    return null
  }
}

export default function ProfilePage() {
  const params = useParams()
  const router = useRouter()
  const profileId = params?.id as string

  const [loading, setLoading] = useState(true)
  const [profile, setProfile] = useState<any>(null)
  const [photos, setPhotos] = useState<string[]>([])
  const [coverPhoto, setCoverPhoto] = useState<string | null>(null)
  const [isOnline, setIsOnline] = useState(false)
  const [updatingStatus, setUpdatingStatus] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [isOwner, setIsOwner] = useState(false)
  const [userPlan, setUserPlan] = useState<string>('free')
  const [stories, setStories] = useState<any[]>([])
  const [currentStoryIndex, setCurrentStoryIndex] = useState(0)
  const [isStoryViewerOpen, setIsStoryViewerOpen] = useState(false)
  const [progress, setProgress] = useState(0)
  const [showDeleteMenu, setShowDeleteMenu] = useState(false)
  const [previousPath, setPreviousPath] = useState<string | null>(null)
  const [isLoggedIn, setIsLoggedIn] = useState(false)
  const [sendingMessage, setSendingMessage] = useState(false)
  
  const [isPhotoViewerOpen, setIsPhotoViewerOpen] = useState(false)
  const [currentPhotoIndex, setCurrentPhotoIndex] = useState(0)

  useEffect(() => {
    if (profileId) {
      loadProfile()
      
      if (typeof window !== 'undefined') {
        const token = localStorage.getItem('userToken') || localStorage.getItem('token')
        setIsLoggedIn(!!token)
        
        const fromStories = localStorage.getItem('fromStories')
        const storedPath = localStorage.getItem('returnUrl')
        const referrer = document.referrer
        
        if (fromStories === 'true') {
          setPreviousPath('/dashboard/stories')
          localStorage.removeItem('fromStories')
        } else if (storedPath) {
          setPreviousPath(storedPath)
        } else if (referrer && referrer.includes(window.location.host)) {
          const path = new URL(referrer).pathname
          setPreviousPath(path)
        } else {
          setPreviousPath('/dashboard')
        }
        
        localStorage.setItem('profileId', profileId)
        localStorage.setItem('returnFrom', 'profile')
      }
    }
  }, [profileId])

  const loadProfile = async () => {
    try {
      setLoading(true)
      
      const profileRes = await api.get(`/profiles/${profileId}`)
      if (profileRes.data) {
        const data = profileRes.data
        setProfile(data)
        setIsOnline(data.is_available === 1)
        if (data.plan) setUserPlan(data.plan.toLowerCase())
      }

      const photosRes = await api.get(`/media/profile/${profileId}`)
      if (photosRes.data) {
        const data = photosRes.data
        if (data.photos) {
          setPhotos(data.photos)
          setCoverPhoto(data.cover_photo)
        }
      }

      const token = localStorage.getItem('userToken') || localStorage.getItem('token')
      if (token) {
        try {
          const meRes = await api.get('/profiles/me')
          if (meRes.data) {
            const meData = meRes.data
            if (meData.profile && meData.profile.id === profileId) {
              setIsOwner(true)
              if (meData.profile.plan) setUserPlan(meData.profile.plan.toLowerCase())
            }
          }
        } catch (err) {}

        try {
          const subRes = await api.get('/subscriptions/current')
          if (subRes.data && subRes.data.success) {
            const subData = subRes.data
            const planName = subData.data?.plan_name || subData.data?.plan || 'free'
            setUserPlan(planName.toLowerCase())
          }
        } catch (err) {}
      }

      try {
        const storiesRes = await api.get(`/stories/user/${profileId}`)
        if (storiesRes.data && storiesRes.data.success) {
          setStories(storiesRes.data.data || [])
        }
      } catch (err) {}

    } catch (err) {
      console.error('Erro:', err)
      setError('Erro ao carregar perfil')
    } finally {
      setLoading(false)
    }
  }

  const toggleStatus = async () => {
    const token = localStorage.getItem('userToken') || localStorage.getItem('token')
    if (!token) {
      setError('Faça login para alterar o status')
      setTimeout(() => setError(''), 3000)
      return
    }

    setUpdatingStatus(true)
    try {
      const newStatus = !isOnline
      const res = await api.patch(`/profiles/${profile.id}/status`, { is_available: newStatus })
      
      if (res.data) {
        setIsOnline(newStatus)
        setSuccess('Status atualizado!')
        setTimeout(() => setSuccess(''), 3000)
      }
    } catch (err) {
      console.error('Erro:', err)
      setError('Erro ao atualizar status')
      setTimeout(() => setError(''), 3000)
    } finally {
      setUpdatingStatus(false)
    }
  }

  const deleteStory = async (storyId: string) => {
    const token = localStorage.getItem('userToken') || localStorage.getItem('token')
    if (!token) {
      setError('Faça login para deletar stories')
      return
    }

    if (!confirm('Tem certeza que deseja deletar este story?')) return

    try {
      await api.delete(`/stories/${storyId}`)
      
      setStories(stories.filter(s => s.id !== storyId))
      setShowDeleteMenu(false)
      setSuccess('Story deletado com sucesso!')
      setTimeout(() => setSuccess(''), 3000)
    } catch (err) {
      console.error('Erro:', err)
      setError('Erro ao deletar story')
      setTimeout(() => setError(''), 3000)
    }
  }

  const openStoryViewer = (index: number) => {
    setCurrentStoryIndex(index)
    setIsStoryViewerOpen(true)
    setProgress(0)
    document.body.style.overflow = 'hidden'
    
    const interval = setInterval(() => {
      setProgress(prev => {
        if (prev >= 100) {
          clearInterval(interval)
          if (currentStoryIndex < stories.length - 1) {
            setCurrentStoryIndex(prev => prev + 1)
            return 0
          } else {
            closeStoryViewer()
            return 0
          }
        }
        return prev + 2
      })
    }, 100)
  }

  const closeStoryViewer = () => {
    setIsStoryViewerOpen(false)
    document.body.style.overflow = 'auto'
    setShowDeleteMenu(false)
  }

  const openPhotoViewer = (index: number) => {
    setCurrentPhotoIndex(index)
    setIsPhotoViewerOpen(true)
    document.body.style.overflow = 'hidden'
  }

  const closePhotoViewer = () => {
    setIsPhotoViewerOpen(false)
    document.body.style.overflow = 'auto'
  }

  const goToPreviousPhoto = () => {
    if (currentPhotoIndex > 0) {
      setCurrentPhotoIndex(currentPhotoIndex - 1)
    }
  }

  const goToNextPhoto = () => {
    if (currentPhotoIndex < photos.length - 1) {
      setCurrentPhotoIndex(currentPhotoIndex + 1)
    }
  }

  const goToStories = () => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('fromStories', 'true')
      localStorage.setItem('returnUrl', `/profile/${profileId}`)
      localStorage.setItem('returnFrom', 'profile')
      localStorage.setItem('profileId', profileId)
    }
    router.push('/dashboard/stories')
  }

  const handleGoBack = () => {
    const fromStories = localStorage.getItem('fromStories')
    
    if (fromStories === 'true') {
      localStorage.removeItem('fromStories')
      router.push('/dashboard/stories')
      return
    }

    const hasHistory = window.history.length > 2
    
    if (hasHistory) {
      router.back()
    } else if (previousPath) {
      localStorage.removeItem('returnUrl')
      router.push(previousPath)
    } else {
      router.push('/dashboard')
    }
  }

  // 🔥 FUNÇÃO CORRIGIDA - CHAT
  const handleChat = async () => {
    if (!isLoggedIn) {
      toast.error('Faça login para enviar mensagens')
      router.push('/login')
      return
    }

    if (!profile) {
      toast.error('Perfil não encontrado')
      return
    }

    setSendingMessage(true)

    try {
      // 🔧 CONVERTE PROFILE_ID PARA USER_ID
      const userId = getUserIdFromProfileId(profileId)
      
      // 🔧 VERIFICA SE É O PRÓPRIO USUÁRIO
      const currentUserId = getCurrentUserId()
      
      console.log('📨 Verificando:', {
        currentUserId,
        targetUserId: userId,
        isSame: currentUserId === userId
      })

      // ⛔ NÃO PERMITE CHAT CONSIGO MESMO
      if (currentUserId === userId) {
        toast.error('Você não pode enviar mensagem para si mesmo')
        setSendingMessage(false)
        return
      }

      // ⛔ VALIDA USER_ID
      if (!userId || userId === 'undefined' || userId === 'null' || userId === '') {
        toast.error('Não foi possível identificar o usuário')
        setSendingMessage(false)
        return
      }

      // 🔧 BUSCA DADOS DO USUÁRIO PELO USER_ID
      const userRes = await api.get(`/users/${userId}`)
      const userData = userRes.data

      // 🔧 CRIA OBJETO OTHER_USER
      const otherUserData = {
        id: userId,
        name: userData.name || userData.display_name || profile.display_name || 'Usuário',
        avatar: userData.avatar || profile.avatar || null,
        online: userData.is_available === 1 || profile.is_available === 1,
        city: userData.city || profile.city,
        state: userData.state || profile.state,
        user_type: userData.user_type || 'acompanhante'
      }

      if (typeof window !== 'undefined') {
        sessionStorage.setItem('chat_other_user', JSON.stringify(otherUserData))
      }

      // 🔧 REDIRECIONA PARA O CHAT
      const params = new URLSearchParams()
      params.set('user', userId)
      params.set('name', otherUserData.name)
      
      if (otherUserData.avatar) {
        params.set('avatar', otherUserData.avatar)
      }
      if (otherUserData.online) {
        params.set('online', 'true')
      }

      const url = `/dashboard/chat?${params.toString()}`
      console.log('🚀 REDIRECIONANDO PARA:', url)
      
      router.push(url)
      toast.success('Abrindo chat...', { duration: 1500 })
      
    } catch (error: any) {
      console.error('❌ Erro ao abrir chat:', error)
      
      // 🔧 FALLBACK: TENTA USAR O USER_ID DIRETO
      const userId = getUserIdFromProfileId(profileId)
      const currentUserId = getCurrentUserId()
      
      if (currentUserId === userId) {
        toast.error('Você não pode enviar mensagem para si mesmo')
      } else if (userId && userId !== 'undefined' && userId !== 'null') {
        // Tenta abrir mesmo sem os dados completos
        const params = new URLSearchParams()
        params.set('user', userId)
        params.set('name', profile?.display_name || 'Usuário')
        
        if (profile?.avatar) {
          params.set('avatar', profile.avatar)
        }
        
        router.push(`/dashboard/chat?${params.toString()}`)
        toast.info('Abrindo chat...', { duration: 1500 })
      } else {
        toast.error('Não foi possível abrir o chat. Tente novamente.')
      }
    } finally {
      setSendingMessage(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-dark">
        <Header />
        <div className="pt-20 flex items-center justify-center h-screen">
          <div className="text-center">
            <div className="w-12 h-12 border-4 border-gold border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <div className="text-gold text-lg">Carregando...</div>
          </div>
        </div>
        <Footer />
      </div>
    )
  }

  if (error || !profile) {
    return (
      <div className="min-h-screen bg-dark">
        <Header />
        <div className="pt-20 flex items-center justify-center h-screen">
          <div className="text-center">
            <div className="text-6xl mb-4">💫</div>
            <h2 className="text-2xl font-bold text-white mb-2">Perfil não encontrado</h2>
            <p className="text-gray-400">{error || 'Este perfil pode ter sido removido'}</p>
            <button 
              onClick={() => router.push('/')} 
              className="mt-4 px-6 py-2 bg-gold text-dark rounded-xl font-medium hover:scale-105 transition-all"
            >
              Voltar
            </button>
          </div>
        </div>
        <Footer />
      </div>
    )
  }

  const canPostStories = isOwner && (userPlan === 'premium' || userPlan === 'vip' || userPlan === 'plano premium' || userPlan === 'plano vip')
  const hasStories = stories.length > 0
  const profileImage = coverPhoto || photos[0] || '/images/avatars/default-avatar.svg'

  return (
    <div className="min-h-screen bg-dark">
      <Header />
      
      <div className="pt-16 pb-20 container mx-auto px-4 max-w-4xl">
        <div className="flex items-center justify-between py-3">
          <button 
            onClick={handleGoBack} 
            className="text-white p-2 hover:text-gold transition-colors"
          >
            <FiArrowLeft size={22} />
          </button>
          <h1 className="text-lg font-bold text-white">{profile.display_name}</h1>
          <div className="flex items-center gap-1">
            <button className="text-white p-2 hover:text-pink-500 transition-colors">
              <FiHeart size={22} />
            </button>
            <button className="text-white p-2 hover:text-gold transition-colors">
              <FiShare2 size={22} />
            </button>
          </div>
        </div>

        <div className="flex flex-col items-center py-6">
          <div className="relative">
            <div className={`p-1 rounded-full ${hasStories || canPostStories ? 'bg-gradient-to-r from-pink-500 via-purple-500 to-blue-500' : ''}`}>
              <div className="w-24 h-24 rounded-full overflow-hidden border-2 border-dark">
                <img
                  src={profileImage}
                  alt={profile.display_name}
                  className="w-full h-full object-cover"
                  onError={(e) => e.currentTarget.src = '/images/avatars/default-avatar.svg'}
                />
              </div>
            </div>

            {canPostStories && (
              <button
                onClick={goToStories}
                className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-gradient-to-r from-pink-500 to-purple-600 border-2 border-dark flex items-center justify-center hover:scale-110 transition-transform shadow-lg"
                title="Publicar Story"
              >
                <FiPlus size={14} className="text-white" />
              </button>
            )}

            {isOnline && (
              <div className="absolute -bottom-1 -left-1 w-4 h-4 bg-green-500 rounded-full border-2 border-dark" />
            )}
          </div>

          <div className="flex items-center gap-2 mt-3 flex-wrap justify-center">
            <h2 className="text-xl font-bold text-white">{profile.display_name}</h2>
            {profile.is_verified && <FiShield size={16} className="text-gold" />}
            {profile.is_highlight && <FiStar size={14} className="text-yellow-400 fill-current" />}
          </div>

          {userPlan !== 'free' && (
            <span className={`text-[10px] px-3 py-0.5 rounded-full mt-1 ${
              userPlan === 'premium' || userPlan === 'plano premium'
                ? 'bg-purple-500/20 text-purple-400 border border-purple-500/30'
                : userPlan === 'vip' || userPlan === 'plano vip'
                ? 'bg-gold/20 text-gold border border-gold/30'
                : 'bg-blue-500/20 text-blue-400 border border-blue-500/30'
            }`}>
              {userPlan === 'premium' || userPlan === 'plano premium' ? '⭐ PREMIUM' 
                : userPlan === 'vip' || userPlan === 'plano vip' ? '💎 VIP' 
                : '✨ ESSENCIAL'}
            </span>
          )}

          {profile.description && (
            <p className="text-sm text-gray-300 text-center mt-2 max-w-md">{profile.description}</p>
          )}

          <div className="flex items-center gap-3 text-sm text-gray-400 mt-2">
            <span className="flex items-center gap-1">
              <FiMapPin size={14} className="text-gold" />
              {profile.city || 'São Paulo'}, {profile.state || 'SP'}
            </span>
            <span className="w-1 h-1 rounded-full bg-gray-600" />
            <span className="flex items-center gap-1">
              <FiClock size={14} className="text-gold" />
              {profile.age || 25} anos
            </span>
            <span className="w-1 h-1 rounded-full bg-gray-600" />
            <span className="text-gold/80">{profile.category || 'Acompanhante'}</span>
          </div>

          <div className="flex items-center gap-1 mt-2 text-sm">
            <FiStar size={14} className="text-yellow-400 fill-current" />
            <span className="text-white font-medium">4.8</span>
            <span className="text-gray-500">(127 avaliações)</span>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 mt-2">
          {/* 🔥 BOTÃO ENVIAR MENSAGEM */}
          <button
            onClick={handleChat}
            disabled={sendingMessage}
            className={`
              flex-1 min-w-[120px] flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all
              ${sendingMessage 
                ? 'bg-gold/50 cursor-not-allowed' 
                : 'bg-gold hover:bg-yellow-400 active:scale-95'
              }
              text-dark
            `}
          >
            {sendingMessage ? (
              <>
                <div className="w-4 h-4 border-2 border-dark border-t-transparent rounded-full animate-spin" />
                <span>Abrindo...</span>
              </>
            ) : (
              <>
                <FiMessageCircle size={18} />
                <span>Enviar Mensagem</span>
              </>
            )}
          </button>

          {profile.whatsapp && (
            <a
              href={`https://wa.me/55${profile.whatsapp.replace(/\D/g, '')}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 min-w-[120px] flex items-center justify-center gap-2 bg-green-500 hover:bg-green-600 text-white px-4 py-2.5 rounded-xl text-sm font-medium transition-all"
            >
              <FaWhatsapp size={18} />
              WhatsApp
            </a>
          )}

          {isOwner && (
            <button
              onClick={toggleStatus}
              disabled={updatingStatus}
              className={`flex-1 min-w-[120px] flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all ${
                isOnline 
                  ? 'bg-red-500 hover:bg-red-600 text-white' 
                  : 'bg-green-500 hover:bg-green-600 text-white'
              }`}
            >
              {updatingStatus ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <FiPower size={14} />
                  {isOnline ? 'Offline' : 'Online'}
                </>
              )}
            </button>
          )}
        </div>

        <div className="grid grid-cols-3 gap-4 text-center py-4 border-t border-white/5 mt-4">
          <div>
            <p className="text-lg font-bold text-white">{photos.length || 0}</p>
            <p className="text-xs text-gray-400">Fotos</p>
          </div>
          <div>
            <p className="text-lg font-bold text-white">127</p>
            <p className="text-xs text-gray-400">Seguidores</p>
          </div>
          <div>
            <p className="text-lg font-bold text-white">89</p>
            <p className="text-xs text-gray-400">Seguindo</p>
          </div>
        </div>

        {photos.length > 0 && (
          <div className="grid grid-cols-3 gap-1 mt-4">
            {photos.map((url, index) => (
              <div
                key={index}
                className="aspect-square overflow-hidden bg-dark-light cursor-pointer hover:opacity-80 transition-opacity"
                onClick={() => openPhotoViewer(index)}
              >
                <img
                  src={url}
                  alt={`Foto ${index + 1}`}
                  className="w-full h-full object-cover"
                  onError={(e) => e.currentTarget.src = '/images/avatars/default-avatar.svg'}
                />
              </div>
            ))}
          </div>
        )}
      </div>

      <AnimatePresence>
        {isPhotoViewerOpen && photos.length > 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] bg-black/95 flex items-center justify-center"
            onClick={closePhotoViewer}
          >
            <div className="relative w-full h-full max-w-4xl mx-auto flex items-center justify-center">
              <button
                onClick={closePhotoViewer}
                className="absolute top-4 right-4 z-10 text-white/70 hover:text-white p-2 bg-black/50 rounded-full transition-colors"
              >
                <FiX size={28} />
              </button>

              <div className="absolute top-4 left-1/2 -translate-x-1/2 z-10 text-white/60 text-sm bg-black/50 px-4 py-1.5 rounded-full">
                {currentPhotoIndex + 1} / {photos.length}
              </div>

              <div className="w-full h-full flex items-center justify-center p-4" onClick={(e) => e.stopPropagation()}>
                <img
                  src={photos[currentPhotoIndex]}
                  alt={`Foto ${currentPhotoIndex + 1}`}
                  className="max-w-full max-h-full object-contain"
                  onError={(e) => e.currentTarget.src = '/images/avatars/default-avatar.svg'}
                />
              </div>

              {photos.length > 1 && currentPhotoIndex > 0 && (
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    goToPreviousPhoto()
                  }}
                  className="absolute left-2 md:left-4 top-1/2 -translate-y-1/2 text-white/60 hover:text-white p-2 md:p-3 bg-black/50 hover:bg-black/70 rounded-full transition-all"
                >
                  <FiChevronLeft size={28} />
                </button>
              )}

              {photos.length > 1 && currentPhotoIndex < photos.length - 1 && (
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    goToNextPhoto()
                  }}
                  className="absolute right-2 md:right-4 top-1/2 -translate-y-1/2 text-white/60 hover:text-white p-2 md:p-3 bg-black/50 hover:bg-black/70 rounded-full transition-all"
                >
                  <FiChevronRight size={28} />
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isStoryViewerOpen && stories[currentStoryIndex] && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black flex items-center justify-center"
            onClick={closeStoryViewer}
          >
            <div className="relative w-full max-w-md h-screen max-h-[800px] mx-auto" onClick={(e) => e.stopPropagation()}>
              <div className="absolute top-4 left-4 right-4 z-10 flex gap-1">
                {stories.map((_, idx) => (
                  <div key={idx} className="flex-1 h-1 bg-white/20 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-white transition-all duration-100"
                      style={{ 
                        width: idx === currentStoryIndex ? `${progress}%` : 
                               idx < currentStoryIndex ? '100%' : '0%'
                      }}
                    />
                  </div>
                ))}
              </div>

              {isOwner && (
                <div className="absolute top-4 right-4 z-20">
                  <button
                    onClick={() => setShowDeleteMenu(!showDeleteMenu)}
                    className="text-white/70 hover:text-white p-2 bg-black/50 rounded-full"
                  >
                    <FiMoreVertical size={24} />
                  </button>

                  {showDeleteMenu && (
                    <div className="absolute right-0 mt-2 w-48 bg-dark-light rounded-xl border border-white/10 shadow-xl z-30 py-1">
                      <button
                        onClick={() => deleteStory(stories[currentStoryIndex].id)}
                        className="w-full flex items-center gap-2 px-4 py-2 text-sm text-red-400 hover:bg-red-500/10 transition-colors"
                      >
                        <FiTrash2 size={14} />
                        Deletar story
                      </button>
                    </div>
                  )}
                </div>
              )}

              <div className="w-full h-full rounded-xl overflow-hidden bg-black">
                <img
                  src={stories[currentStoryIndex].media_url || stories[currentStoryIndex].url}
                  alt="Story"
                  className="w-full h-full object-contain"
                  onError={(e) => e.currentTarget.src = '/images/avatars/default-avatar.svg'}
                />
              </div>

              <button
                className="absolute left-2 top-1/2 -translate-y-1/2 text-white/60 hover:text-white p-2"
                onClick={() => {
                  if (currentStoryIndex > 0) {
                    setCurrentStoryIndex(prev => prev - 1)
                    setProgress(0)
                  }
                }}
              >
                <FiChevronLeft size={32} />
              </button>

              <button
                className="absolute right-2 top-1/2 -translate-y-1/2 text-white/60 hover:text-white p-2"
                onClick={() => {
                  if (currentStoryIndex < stories.length - 1) {
                    setCurrentStoryIndex(prev => prev + 1)
                    setProgress(0)
                  }
                }}
              >
                <FiChevronRight size={32} />
              </button>

              <button
                onClick={() => {
                  setShowDeleteMenu(false)
                  closeStoryViewer()
                }}
                className="absolute top-4 left-4 text-white/70 hover:text-white z-10 bg-black/50 p-2 rounded-full"
              >
                <FiX size={24} />
              </button>

              <div className="absolute bottom-8 left-4 right-4 text-center">
                <p className="text-white/60 text-xs">
                  {currentStoryIndex + 1} de {stories.length}
                </p>
                <p className="text-white/80 text-sm mt-1">
                  {profile.display_name}
                </p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <Footer />
    </div>
  )
}