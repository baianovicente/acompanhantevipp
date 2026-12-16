'use client'

import { useState, useEffect, useRef } from 'react'
import { motion } from 'framer-motion'
import { 
  FiPlus, FiEdit, FiTrash2, FiEye, FiEyeOff,
  FiImage, FiUser, FiClock, FiX, FiCheck,
  FiUpload, FiRefreshCw, FiUsers, FiAlertCircle,
  FiStar, FiHash, FiFileText, FiLink, FiPower
} from 'react-icons/fi'
import { adminAuth } from '@/lib/auth'

interface Banner {
  id: string
  title: string
  profileName: string
  category: string
  whatsapp: string
  active: boolean
  visible: boolean
  order: number
  startDate: string | null
  endDate: string | null
  image: string
  description: string
  price: number
  isVerified: boolean
  isHighlight: boolean
  isCustom: boolean
  link: string
  type?: 'promotional' | 'custom' | 'profile'
  userId?: string
  profileId?: string
  age?: number
  city?: string
  state?: string
  avatar?: string
}

interface User {
  id: string
  email: string
  display_name: string
  user_type: string
  whatsapp: string
  category: string
  avatar: string
  is_highlight: boolean
  is_verified: boolean
  phone: string
  description: string
  profile?: {
    id: string
    display_name: string
    whatsapp: string
    phone: string
    category: string
    avatar: string
    is_highlight: boolean
    is_verified: boolean
    description: string
    city: string
    state: string
    age: number
    rate_min: number
    rate_max: number
  }
}

const categories = [
  { id: 'all', label: 'Todos', icon: '📊' },
  { id: 'mulher', label: 'Mulheres', icon: '♀️' },
  { id: 'homem', label: 'Homens', icon: '♂️' },
  { id: 'casal', label: 'Casais', icon: '💑' },
  { id: 'trans', label: 'Trans', icon: '⚧' }
]

// ✅ CORRIGIDO: URL sem /api no final
const API_URL = process.env.NEXT_PUBLIC_API_URL || 'https://acompanhantevipp.com/api'

const getToken = () => {
  return localStorage.getItem('adminToken') || localStorage.getItem('token')
}

const apiFetch = async (endpoint: string, options: RequestInit = {}) => {
  const token = getToken()
  // ✅ CORRIGIDO: Adicionar /api/ na URL
  const url = `${API_URL}/api${endpoint}`
  
  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
      ...options.headers,
    },
  })
  
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}))
    throw new Error(errorData.error || `Erro ${response.status}: ${response.statusText}`)
  }
  
  return response.json()
}

const apiUpload = async (endpoint: string, formData: FormData) => {
  const token = getToken()
  // ✅ CORRIGIDO: Adicionar /api/ na URL
  const url = `${API_URL}/api${endpoint}`
  
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
    },
    body: formData,
  })
  
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}))
    throw new Error(errorData.error || `Erro ${response.status}: ${response.statusText}`)
  }
  
  return response.json()
}

export default function AdminBanners() {
  const [allBanners, setAllBanners] = useState<Banner[]>([])
  const [banners, setBanners] = useState<Banner[]>([])
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [loadingUsers, setLoadingUsers] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('all')
  const [showAddModal, setShowAddModal] = useState(false)
  const [editingBanner, setEditingBanner] = useState<Banner | null>(null)
  const [selectedUserId, setSelectedUserId] = useState('')
  const [selectedUserData, setSelectedUserData] = useState<User | null>(null)
  const [bannerType, setBannerType] = useState<'clean' | 'user'>('clean')
  
  const [isToggling, setIsToggling] = useState<Record<string, boolean>>({})
  
  const initialFormData = {
    title: '',
    profileName: '',
    whatsapp: '',
    description: '',
    days: 30,
    price: 200,
    image: '',
    category: 'mulher',
    visible: true,
    isVerified: false,
    isHighlight: false,
    link: '',
    target: '_blank'
  }

  const [formData, setFormData] = useState(initialFormData)
  
  const [previewImage, setPreviewImage] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    loadAllData()
  }, [])

  useEffect(() => {
    if (allBanners.length > 0) {
      if (selectedCategory === 'all') {
        setBanners(allBanners)
      } else {
        setBanners(allBanners.filter(b => b.category === selectedCategory))
      }
    }
  }, [selectedCategory, allBanners])

  const loadAllData = async () => {
    setLoading(true)
    try {
      await loadUsers()
      await loadAllBanners()
    } catch (error) {
      setError('Erro ao carregar dados')
    } finally {
      setLoading(false)
    }
  }

  const loadUsers = async () => {
    try {
      setLoadingUsers(true)
      
      const token = getToken()
      if (!token) {
        setError('Token não encontrado. Faça login novamente.')
        return
      }
      
      const data = await apiFetch('/admin/users')
      
      const usersList = data.users || []
      
      const formattedUsers = usersList.map((user: any) => {
        const profile = user.profile || {}
        return {
          id: user.id,
          email: user.email,
          user_type: user.user_type,
          is_active: user.is_active,
          is_verified: user.is_verified,
          created_at: user.created_at,
          last_login: user.last_login,
          display_name: profile.display_name || user.display_name || user.email?.split('@')[0] || 'Sem nome',
          whatsapp: profile.whatsapp || user.whatsapp || profile.phone || user.phone || '',
          phone: profile.phone || user.phone || '',
          category: profile.category || user.category || 'mulher',
          avatar: profile.avatar || user.avatar || '/images/avatars/default-avatar.svg',
          is_highlight: profile.is_highlight || user.is_highlight || false,
          is_verified: profile.is_verified || user.is_verified || false,
          description: profile.description || user.description || '',
          city: profile.city || user.city || '',
          state: profile.state || user.state || '',
          age: profile.age || user.age || 0,
          rate_min: profile.rate_min || user.rate_min || 0,
          rate_max: profile.rate_max || user.rate_max || 0,
          profile: profile
        }
      })
      
      const uniqueUsers = formattedUsers.filter((user, index, self) => 
        index === self.findIndex((u) => u.id === user.id)
      )
      
      setUsers(uniqueUsers)
      
    } catch (error: any) {
      setError(error.message || 'Erro ao carregar usuários')
    } finally {
      setLoadingUsers(false)
    }
  }

  const loadAllBanners = async () => {
    try {
      const token = getToken()
      if (!token) {
        return
      }

      const allBannersData: Banner[] = []
      
      try {
        const data = await apiFetch('/admin/banners')
        
        const promoBanners = (data.banners || []).map((b: any) => ({
          id: b.id,
          profileId: b.profile_id || '',
          profileName: b.profileName || b.title || 'Banner Promocional',
          title: b.title || 'Banner Promocional',
          category: b.category || 'all',
          whatsapp: b.whatsapp || '',
          image: b.image || '',
          description: b.description || '',
          active: b.active !== false,
          visible: b.visible !== false,
          isCustom: b.is_custom || false,
          isVerified: b.is_verified || false,
          isHighlight: b.is_highlight || false,
          price: b.price || 0,
          link: b.link || '',
          order: b.position || 0,
          startDate: b.start_date || null,
          endDate: b.end_date || null,
          type: 'promotional'
        }))
        allBannersData.push(...promoBanners)
      } catch (e) {}

      const categoriesList = ['mulher', 'homem', 'casal', 'trans']
      for (const cat of categoriesList) {
        try {
          const data = await apiFetch(`/admin/banners/contracted?category=${cat}`)

          const formattedBanners = (data.banners || []).map((b: any) => ({
            id: b.id || `custom-${b.profileId || b.profile_id}`,
            profileId: b.profileId || b.profile_id || '',
            profileName: b.profileName || b.profile_name || b.title || 'Sem nome',
            title: b.title || b.profileName || 'Banner Personalizado',
            category: b.category || cat,
            whatsapp: b.whatsapp || b.phone || '',
            image: b.image || b.avatar || '',
            description: b.description || '',
            active: b.active !== false,
            visible: b.visible !== false,
            isCustom: true,
            isVerified: b.isVerified || b.is_verified || false,
            isHighlight: b.isHighlight || b.is_highlight || false,
            price: b.price || 200,
            link: b.link || `/profile/${b.profileId || b.profile_id}`,
            order: b.position || 0,
            startDate: b.startDate || b.start_date || null,
            endDate: b.endDate || b.end_date || null,
            type: 'custom',
            age: b.age || null,
            city: b.city || null,
            state: b.state || null,
            avatar: b.avatar || null,
            userId: b.profileId || b.profile_id || null
          }))
          
          allBannersData.push(...formattedBanners)
        } catch (e) {}
      }
      
      const uniqueBanners = allBannersData.reduce((acc, current) => {
        const duplicate = acc.find(item => item.id === current.id)
        if (!duplicate) {
          acc.push(current)
        }
        return acc
      }, [] as Banner[])

      setAllBanners(uniqueBanners)
      
      const filtered = selectedCategory === 'all' 
        ? uniqueBanners 
        : uniqueBanners.filter(b => b.category === selectedCategory)
      setBanners(filtered)
      
    } catch (error) {
      setError('Erro ao carregar banners')
    } finally {
      setLoading(false)
    }
  }

  const resetToCleanBanner = () => {
    setBannerType('clean')
    setSelectedUserId('')
    setSelectedUserData(null)
    setFormData(initialFormData)
    setPreviewImage(null)
    setEditingBanner(null)
  }

  const handleSelectUser = (userId: string) => {
    if (!userId) {
      resetToCleanBanner()
      return
    }

    const user = users.find(u => u.id === userId)
    if (user) {
      const whatsappValue = user.whatsapp || user.phone || ''
      
      setBannerType('user')
      setSelectedUserId(userId)
      setSelectedUserData(user)
      
      setFormData({
        title: user.display_name || user.email?.split('@')[0] || 'Cliente VIP',
        profileName: user.display_name || user.email?.split('@')[0] || 'Cliente',
        whatsapp: whatsappValue,
        description: user.description || `${user.display_name || 'Cliente'} - Cliente VIP`,
        days: 30,
        price: 200,
        image: user.avatar || '',
        category: user.category || 'mulher',
        visible: true,
        isVerified: user.is_verified || false,
        isHighlight: user.is_highlight || false,
        link: `/profile/${user.id}`,
        target: '_blank'
      })
      
      if (user.avatar) {
        setPreviewImage(user.avatar)
      } else {
        setPreviewImage(null)
      }
    } else {
      resetToCleanBanner()
    }
  }

  const handleEditBanner = (banner: Banner) => {
    setEditingBanner(banner)
    setShowAddModal(true)
    
    setFormData({
      title: banner.title || '',
      profileName: banner.profileName || '',
      whatsapp: banner.whatsapp || '',
      description: banner.description || '',
      days: 30,
      price: banner.price || 200,
      image: banner.image || '',
      category: banner.category || 'mulher',
      visible: banner.visible !== undefined ? banner.visible : true,
      isVerified: banner.isVerified || false,
      isHighlight: banner.isHighlight || false,
      link: banner.link || '',
      target: '_blank'
    })
    setPreviewImage(banner.image || null)
    
    if (banner.isCustom && banner.profileId) {
      setBannerType('user')
      setSelectedUserId(banner.profileId)
      
      const user = users.find(u => u.id === banner.profileId)
      if (user) {
        setSelectedUserData(user)
        const whatsappValue = user.whatsapp || user.phone || banner.whatsapp || ''
        
        setFormData(prev => ({
          ...prev,
          whatsapp: whatsappValue,
          profileName: user.display_name || prev.profileName,
          category: user.category || prev.category,
          isVerified: user.is_verified || prev.isVerified,
          isHighlight: user.is_highlight || prev.isHighlight,
          image: user.avatar || prev.image,
          description: user.description || prev.description
        }))
        
        if (user.avatar) {
          setPreviewImage(user.avatar)
        }
      } else {
        setSelectedUserData({
          id: banner.profileId || '',
          email: '',
          display_name: banner.profileName || banner.title || 'Cliente',
          user_type: 'client',
          whatsapp: banner.whatsapp || '',
          category: banner.category || 'mulher',
          avatar: banner.image || '',
          is_highlight: banner.isHighlight || false,
          is_verified: banner.isVerified || false,
          phone: banner.whatsapp || '',
          description: banner.description || ''
        })
      }
    } else {
      setBannerType('clean')
      setSelectedUserId('')
      setSelectedUserData(null)
    }
  }

  const handleImageUpload = async (file: File) => {
    try {
      setUploading(true)
      const formDataUpload = new FormData()
      formDataUpload.append('banner', file)
      
      const data = await apiUpload('/admin/banners/upload-banner', formDataUpload)

      const imageUrl = data.url.startsWith('http') ? data.url : `${API_URL}${data.url}`
      
      setFormData(prev => ({ ...prev, image: imageUrl }))
      setPreviewImage(imageUrl)
      setSuccess('✅ Imagem enviada!')
      setTimeout(() => setSuccess(''), 3000)
    } catch (error: any) {
      setError(error.message || 'Erro ao fazer upload')
      setTimeout(() => setError(''), 3000)
    } finally {
      setUploading(false)
    }
  }

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setError('Selecione uma imagem')
      setTimeout(() => setError(''), 3000)
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Máximo 5MB')
      setTimeout(() => setError(''), 3000)
      return
    }
    handleImageUpload(file)
  }

  const handleAddBanner = async () => {
    if (!formData.image) {
      setError('Selecione uma imagem para o banner')
      setTimeout(() => setError(''), 3000)
      return
    }

    if (bannerType === 'user' && !selectedUserId) {
      setError('Selecione um usuário para o banner personalizado')
      setTimeout(() => setError(''), 3000)
      return
    }

    try {
      const payload: any = {
        title: formData.title || formData.profileName || 'Banner',
        image_url: formData.image,
        category: formData.category || 'mulher',
        whatsapp: formData.whatsapp || '',
        description: formData.description || '',
        price: Number(formData.price) || 200,
        visible: formData.visible !== false,
        isVerified: formData.isVerified || false,
        isHighlight: formData.isHighlight || false,
        link: formData.link || '',
        target: formData.target || '_blank',
        position: 0,
        is_active: true,
        is_custom: bannerType === 'user'
      }

      if (bannerType === 'user' && selectedUserId) {
        payload.userId = selectedUserId
        payload.profileName = formData.profileName || formData.title || 'Cliente'
      } else {
        payload.profileName = formData.profileName || formData.title || 'Banner Promocional'
      }

      const data = await apiFetch('/admin/banners', {
        method: 'POST',
        body: JSON.stringify(payload),
      })

      if (data.success) {
        setSuccess(`✅ Banner ${bannerType === 'user' ? 'personalizado' : 'promocional'} criado com sucesso!`)
        setTimeout(() => setSuccess(''), 3000)
        loadAllBanners()
        setShowAddModal(false)
        resetToCleanBanner()
      } else {
        setError(data.error || 'Erro ao criar banner')
        setTimeout(() => setError(''), 3000)
      }
    } catch (error: any) {
      setError(error.message || 'Erro ao criar banner')
      setTimeout(() => setError(''), 3000)
    }
  }

  const handleUpdateBanner = async () => {
    if (!editingBanner) {
      setError('Nenhum banner selecionado para editar')
      setTimeout(() => setError(''), 3000)
      return
    }
    
    if (!formData.image) {
      setError('Selecione uma imagem para o banner')
      setTimeout(() => setError(''), 3000)
      return
    }

    try {
      const payload: any = {
        title: formData.title || formData.profileName || 'Banner',
        image_url: formData.image,
        category: formData.category || 'mulher',
        whatsapp: formData.whatsapp || '',
        description: formData.description || '',
        price: Number(formData.price) || 200,
        visible: formData.visible !== false,
        isVerified: formData.isVerified || false,
        isHighlight: formData.isHighlight || false,
        link: formData.link || '',
        target: formData.target || '_blank',
        position: 0,
        is_active: true,
        is_custom: bannerType === 'user'
      }

      if (bannerType === 'user' && selectedUserId) {
        payload.userId = selectedUserId
        payload.profileName = formData.profileName || formData.title || 'Cliente'
      } else {
        payload.profileName = formData.profileName || formData.title || 'Banner Promocional'
      }

      const data = await apiFetch(`/admin/banners/${editingBanner.id}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      })

      if (data.success) {
        setSuccess(`✅ Banner atualizado com sucesso!`)
        setTimeout(() => setSuccess(''), 3000)
        loadAllBanners()
        setShowAddModal(false)
        setEditingBanner(null)
        resetToCleanBanner()
      } else {
        setError(data.error || 'Erro ao atualizar banner')
        setTimeout(() => setError(''), 3000)
      }
    } catch (error: any) {
      setError(error.message || 'Erro ao atualizar banner')
      setTimeout(() => setError(''), 3000)
    }
  }

  const toggleVisibility = async (bannerId: string) => {
    try {
      const banner = banners.find(b => b.id === bannerId)
      if (!banner) return
      
      const newVisible = !banner.visible
      
      setBanners(prev => prev.map(b => 
        b.id === bannerId ? { ...b, visible: newVisible } : b
      ))
      setAllBanners(prev => prev.map(b => 
        b.id === bannerId ? { ...b, visible: newVisible } : b
      ))
      
      const data = await apiFetch(`/admin/banners/${bannerId}/toggle`, {
        method: 'PATCH',
        body: JSON.stringify({ field: 'visible', value: newVisible }),
      })

      if (data.success) {
        setSuccess(newVisible ? '✅ Banner visível!' : '✅ Banner oculto!')
        setTimeout(() => setSuccess(''), 3000)
      } else {
        setBanners(prev => prev.map(b => 
          b.id === bannerId ? { ...b, visible: banner.visible } : b
        ))
        setAllBanners(prev => prev.map(b => 
          b.id === bannerId ? { ...b, visible: banner.visible } : b
        ))
        setError('Erro ao alterar visibilidade')
        setTimeout(() => setError(''), 3000)
      }
    } catch (error) {
      const banner = banners.find(b => b.id === bannerId)
      if (banner) {
        setBanners(prev => prev.map(b => 
          b.id === bannerId ? { ...b, visible: banner.visible } : b
        ))
      }
      setError('Erro ao alterar visibilidade')
      setTimeout(() => setError(''), 3000)
    }
  }

  const toggleActive = async (bannerId: string, currentActive: boolean) => {
    if (isToggling[bannerId]) {
      return
    }
    
    setIsToggling(prev => ({ ...prev, [bannerId]: true }))
    
    try {
      const newActive = !currentActive
      
      setBanners(prev => {
        const updated = prev.map(b => 
          b.id === bannerId ? { ...b, active: newActive } : b
        )
        return updated
      })
      
      setAllBanners(prev => {
        const updated = prev.map(b => 
          b.id === bannerId ? { ...b, active: newActive } : b
        )
        return updated
      })
      
      const data = await apiFetch(`/admin/banners/${bannerId}/toggle`, {
        method: 'PATCH',
        body: JSON.stringify({ field: 'is_active', value: newActive }),
      })

      if (data && data.success) {
        const msg = newActive ? '✅ Banner ativado!' : '✅ Banner desativado!'
        setSuccess(msg)
        setTimeout(() => setSuccess(''), 3000)
      } else {
        setBanners(prev => prev.map(b => 
          b.id === bannerId ? { ...b, active: currentActive } : b
        ))
        setAllBanners(prev => prev.map(b => 
          b.id === bannerId ? { ...b, active: currentActive } : b
        ))
        setError(data?.error || 'Erro ao alternar banner')
        setTimeout(() => setError(''), 3000)
      }
    } catch (error: any) {
      setBanners(prev => prev.map(b => 
        b.id === bannerId ? { ...b, active: currentActive } : b
      ))
      setAllBanners(prev => prev.map(b => 
        b.id === bannerId ? { ...b, active: currentActive } : b
      ))
      setError(error.message || 'Erro ao alternar banner')
      setTimeout(() => setError(''), 3000)
    } finally {
      setTimeout(() => {
        setIsToggling(prev => ({ ...prev, [bannerId]: false }))
      }, 500)
    }
  }

  const deleteBanner = async (bannerId: string) => {
    if (!confirm('Tem certeza que deseja remover este banner?')) return
    
    try {
      const data = await apiFetch(`/admin/banners/${bannerId}`, {
        method: 'DELETE',
      })

      if (data.success) {
        setSuccess('✅ Banner removido!')
        setTimeout(() => setSuccess(''), 3000)
        loadAllBanners()
      }
    } catch (error) {
      setError('Erro ao remover banner')
      setTimeout(() => setError(''), 3000)
    }
  }

  const getDaysRemaining = (endDate: string | null) => {
    if (!endDate) return 0
    const end = new Date(endDate)
    const now = new Date()
    const diff = Math.ceil((end.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
    return Math.max(0, diff)
  }

  const getCategoryColor = (category: string) => {
    const colors: Record<string, string> = {
      'mulher': 'text-pink-400 bg-pink-500/20 border-pink-500/30',
      'homem': 'text-blue-400 bg-blue-500/20 border-blue-500/30',
      'casal': 'text-green-400 bg-green-500/20 border-green-500/30',
      'trans': 'text-purple-400 bg-purple-500/20 border-purple-500/30',
      'all': 'text-gold bg-gold/20 border-gold/30'
    }
    return colors[category] || 'text-gray-400 bg-gray-500/20 border-gray-500/30'
  }

  const getCategoryLabel = (category: string) => {
    const labels: Record<string, string> = {
      'mulher': 'Mulheres',
      'homem': 'Homens',
      'casal': 'Casais',
      'trans': 'Trans',
      'all': 'Todos'
    }
    return labels[category] || category
  }

  const getCategoryCount = (categoryId: string) => {
    if (categoryId === 'all') return allBanners.length
    return allBanners.filter(b => b.category === categoryId).length
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gold text-xl">Carregando banners...</div>
      </div>
    )
  }

  return (
    <div>
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6">
        <div>
          <h1 className="text-3xl font-display gold-text font-bold flex items-center space-x-2">
            <FiImage className="text-gold" />
            <span>Gerenciar Banners</span>
          </h1>
          <p className="text-gray-400 text-sm mt-1">
            Total: {allBanners.length} banners
          </p>
        </div>
        <button 
          onClick={() => {
            resetToCleanBanner()
            setShowAddModal(true)
          }}
          className="btn-gold flex items-center space-x-2 text-sm px-4 py-2.5 mt-4 md:mt-0"
        >
          <FiPlus size={18} />
          <span>Adicionar Banner</span>
        </button>
      </div>

      {error && (
        <div className="bg-red-500/10 border border-red-500/20 text-red-400 px-4 py-3 rounded-lg mb-4 flex items-center justify-between">
          <span>{error}</span>
          <button onClick={() => setError('')}><FiX size={18} /></button>
        </div>
      )}
      {success && (
        <div className="bg-green-500/10 border border-green-500/20 text-green-400 px-4 py-3 rounded-lg mb-4 flex items-center justify-between">
          <span>{success}</span>
          <button onClick={() => setSuccess('')}><FiX size={18} /></button>
        </div>
      )}

      <div className="flex flex-wrap gap-2 mb-6 bg-dark-light/30 p-2 rounded-xl border border-gold/10">
        {categories.map((cat) => {
          const isActive = selectedCategory === cat.id
          const categoryCount = getCategoryCount(cat.id)
          return (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-4 py-2 rounded-lg transition-all duration-300 flex items-center space-x-2 ${
                isActive
                  ? 'bg-gold text-dark font-semibold shadow-lg shadow-gold/20'
                  : 'text-gray-400 hover:text-gold hover:bg-gold/10'
              }`}
            >
              <span>{cat.icon}</span>
              <span>{cat.label}</span>
              <span className={`text-xs px-1.5 py-0.5 rounded-full ${
                isActive ? 'bg-dark/20 text-dark' : 'bg-gold/20 text-gold'
              }`}>
                {categoryCount}
              </span>
            </button>
          )
        })}
      </div>

      {banners.length === 0 ? (
        <div className="text-center py-16 glass-effect rounded-2xl border border-gold/10">
          <div className="text-6xl mb-4">📸</div>
          <h3 className="text-xl text-white font-semibold mb-2">
            Nenhum banner encontrado
          </h3>
          <p className="text-gray-400">Clique em "Adicionar Banner" para começar</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {banners.map((banner, index) => {
            const daysLeft = getDaysRemaining(banner.endDate)
            const isExpired = daysLeft === 0 && banner.endDate !== null
            const isVisible = banner.visible !== false
            const displayName = banner.profileName || banner.title || 'Sem nome'
            const isTogglingActive = isToggling[banner.id] || false

            return (
              <motion.div
                key={banner.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.05 }}
                className={`glass-effect rounded-xl p-4 border transition-all duration-300 ${
                  !isVisible ? 'border-gray-600/50' :
                  banner.active && !isExpired ? 'border-gold/20 bg-gold/5' : 'border-gray-700/50'
                }`}
              >
                <div className="flex flex-col md:flex-row items-start md:items-center gap-4">
                  <div className="relative w-full md:w-32 h-20 rounded-lg overflow-hidden bg-dark-light flex-shrink-0">
                    {banner.image ? (
                      <img
                        src={banner.image}
                        alt={displayName}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          e.currentTarget.src = '/images/avatars/default-avatar.svg'
                        }}
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-gray-500">
                        <FiImage size={24} />
                      </div>
                    )}
                    
                    <div className="absolute top-1 right-1 flex flex-col items-end gap-0.5">
                      {!isVisible && (
                        <span className="text-[10px] px-2 py-0.5 bg-gray-700/90 text-white rounded-full">
                          Oculto
                        </span>
                      )}
                      {isExpired && (
                        <span className="text-[10px] px-2 py-0.5 bg-red-500/90 text-white rounded-full">
                          Expirado
                        </span>
                      )}
                      {isVisible && !isExpired && banner.active && (
                        <span className="text-[10px] px-2 py-0.5 bg-green-500/90 text-white rounded-full">
                          ● Ativo
                        </span>
                      )}
                      {banner.isHighlight && (
                        <span className="text-[10px] px-2 py-0.5 bg-gold text-dark rounded-full">
                          ⭐ Destaque
                        </span>
                      )}
                      {banner.isCustom && (
                        <span className="text-[10px] px-2 py-0.5 bg-purple-500/90 text-white rounded-full">
                          👤 Personalizado
                        </span>
                      )}
                      {!banner.isCustom && (
                        <span className="text-[10px] px-2 py-0.5 bg-blue-500/90 text-white rounded-full">
                          📢 Promocional
                        </span>
                      )}
                    </div>
                    
                    {banner.category && (
                      <div className="absolute bottom-1 left-1">
                        <span className={`text-[10px] px-2 py-0.5 rounded-full ${getCategoryColor(banner.category)}`}>
                          {getCategoryLabel(banner.category)}
                        </span>
                      </div>
                    )}
                    
                    {banner.endDate && (
                      <div className="absolute bottom-1 right-1">
                        <span className={`text-[10px] px-2 py-0.5 rounded-full ${
                          isExpired ? 'bg-red-500/80 text-white' : 'bg-dark/80 text-white'
                        }`}>
                          {isExpired ? 'Expirado' : `${daysLeft}d`}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center flex-wrap gap-2">
                      <h3 className="text-lg font-bold text-white truncate max-w-[200px]">
                        {displayName}
                      </h3>
                      {banner.isVerified && <FiCheck className="text-blue-400 flex-shrink-0" size={16} />}
                      {banner.isCustom && <span className="text-xs text-purple-400 flex-shrink-0">👤 VIP</span>}
                      {!banner.isCustom && <span className="text-xs text-blue-400 flex-shrink-0">📢 Promo</span>}
                      <span className="text-xs text-gray-500 flex-shrink-0">#{index + 1}</span>
                    </div>
                    
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-gray-400 mt-1">
                      <span className="flex items-center space-x-1">
                        <FiUser size={14} className="flex-shrink-0" />
                        <span className="truncate max-w-[120px]">{banner.whatsapp || 'Sem WhatsApp'}</span>
                      </span>
                      {banner.description && (
                        <span className="text-xs text-gray-500 truncate max-w-[150px]">{banner.description}</span>
                      )}
                      {banner.price > 0 && (
                        <span className="text-xs text-gold font-medium">R$ {banner.price}</span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center space-x-2 flex-shrink-0">
                    <button
                      onClick={() => toggleVisibility(banner.id)}
                      className={`p-2 rounded-lg transition-colors ${
                        isVisible
                          ? 'bg-green-500/20 text-green-400 hover:bg-green-500/30'
                          : 'bg-gray-500/20 text-gray-400 hover:bg-gray-500/30'
                      }`}
                      title={isVisible ? 'Ocultar' : 'Mostrar'}
                    >
                      {isVisible ? <FiEye size={18} /> : <FiEyeOff size={18} />}
                    </button>

                    <button
                      onClick={() => toggleActive(banner.id, banner.active)}
                      disabled={isTogglingActive}
                      className={`p-2 rounded-lg transition-colors ${
                        isTogglingActive
                          ? 'bg-gray-500/20 text-gray-400 cursor-not-allowed'
                          : banner.active && !isExpired
                            ? 'bg-blue-500/20 text-blue-400 hover:bg-blue-500/30'
                            : 'bg-gray-500/20 text-gray-400 hover:bg-gray-500/30'
                      }`}
                      title={banner.active ? 'Desativar' : 'Ativar'}
                    >
                      {isTogglingActive ? (
                        <div className="w-4 h-4 border-2 border-gray-400 border-t-transparent rounded-full animate-spin" />
                      ) : (
                        banner.active && !isExpired ? <FiCheck size={18} /> : <FiPower size={18} />
                      )}
                    </button>

                    <button 
                      onClick={() => handleEditBanner(banner)}
                      className="p-2 rounded-lg bg-purple-500/20 text-purple-400 hover:bg-purple-500/30"
                      title="Editar"
                    >
                      <FiEdit size={18} />
                    </button>

                    <button 
                      onClick={() => deleteBanner(banner.id)}
                      className="p-2 rounded-lg bg-red-500/20 text-red-400 hover:bg-red-500/30"
                      title="Remover"
                    >
                      <FiTrash2 size={18} />
                    </button>
                  </div>
                </div>
              </motion.div>
            )
          })}
        </div>
      )}

      {showAddModal && (
        <div className="fixed inset-0 bg-dark/80 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={() => {
          setShowAddModal(false)
          resetToCleanBanner()
        }}>
          <div className="glass-effect rounded-2xl p-6 max-w-md w-full border border-gold/10 max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-center mb-6">
              <div>
                <h2 className="text-2xl font-display text-gold font-bold">
                  {editingBanner ? `Editando: ${editingBanner.profileName || 'Sem nome'}` : 'Adicionar Banner'}
                </h2>
                <p className="text-sm text-gray-400 mt-1">
                  {editingBanner ? `ID: ${String(editingBanner.id).substring(0, 8)}...` : `Categoria: ${getCategoryLabel(selectedCategory)}`}
                </p>
              </div>
              <button onClick={() => {
                setShowAddModal(false)
                resetToCleanBanner()
              }} className="text-gray-400 hover:text-white">
                <FiX size={24} />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2 flex items-center gap-2">
                  <FiFileText className="text-gold" />
                  Tipo de Banner
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      resetToCleanBanner()
                    }}
                    className={`p-3 rounded-lg border-2 transition-all duration-300 flex flex-col items-center gap-2 ${
                      bannerType === 'clean'
                        ? 'border-gold bg-gold/10 text-gold'
                        : 'border-gold/20 text-gray-400 hover:border-gold/40'
                    }`}
                  >
                    <FiHash size={24} />
                    <span className="text-sm font-medium">Banner Limpo</span>
                    <span className="text-xs opacity-60">Sem vínculo</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setBannerType('user')
                      if (!selectedUserId) {
                        setSelectedUserId('')
                        setSelectedUserData(null)
                        setFormData({
                          ...initialFormData,
                          category: formData.category
                        })
                        setPreviewImage(null)
                      }
                    }}
                    className={`p-3 rounded-lg border-2 transition-all duration-300 flex flex-col items-center gap-2 ${
                      bannerType === 'user'
                        ? 'border-gold bg-gold/10 text-gold'
                        : 'border-gold/20 text-gray-400 hover:border-gold/40'
                    }`}
                  >
                    <FiUser size={24} />
                    <span className="text-sm font-medium">Com Usuário</span>
                    <span className="text-xs opacity-60">Vincular ao perfil</span>
                  </button>
                </div>
                <p className="text-xs text-gray-500 mt-2">
                  {bannerType === 'clean' ? '📢 Banner promocional sem vínculo com usuário' : '👤 Banner vinculado a um perfil de usuário'}
                </p>
              </div>

              {bannerType === 'user' && (
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2 flex items-center gap-2">
                    <FiUsers className="text-gold" />
                    Selecionar Usuário *
                  </label>
                  <select
                    value={selectedUserId}
                    onChange={(e) => handleSelectUser(e.target.value)}
                    className="w-full px-4 py-2 bg-dark border border-gold/20 rounded-lg text-white focus:border-gold focus:outline-none"
                    required
                  >
                    <option value="">Selecione um usuário...</option>
                    {users
                      .filter((user, index, self) => 
                        index === self.findIndex((u) => u.id === user.id)
                      )
                      .map((user) => (
                        <option key={user.id} value={user.id}>
                          {user.display_name || user.email} - {user.user_type || 'cliente'}
                          {user.is_highlight && ' ⭐'}
                          {user.is_verified && ' ✅'}
                          {user.whatsapp && ` 📱 ${user.whatsapp}`}
                        </option>
                      ))}
                  </select>
                  {loadingUsers && (
                    <div className="text-xs text-gray-400 mt-1">Carregando usuários...</div>
                  )}
                  
                  {selectedUserData && (
                    <div className="mt-3 p-3 bg-gold/5 border border-gold/20 rounded-lg">
                      <div className="flex items-center gap-3">
                        {selectedUserData.avatar ? (
                          <img 
                            src={selectedUserData.avatar} 
                            alt={selectedUserData.display_name}
                            className="w-12 h-12 rounded-full object-cover"
                            onError={(e) => e.currentTarget.src = '/images/avatars/default-avatar.svg'}
                          />
                        ) : (
                          <div className="w-12 h-12 rounded-full bg-dark-light flex items-center justify-center">
                            <FiUser className="text-gray-500" size={20} />
                          </div>
                        )}
                        <div className="flex-1">
                          <p className="text-white font-semibold text-sm">
                            {selectedUserData.display_name || 'Sem nome'}
                            {selectedUserData.is_highlight && <span className="ml-1 text-gold">⭐</span>}
                            {selectedUserData.is_verified && <span className="ml-1 text-blue-400">✅</span>}
                          </p>
                          <p className="text-xs text-gray-400">{selectedUserData.email}</p>
                          <div className="flex gap-2 mt-0.5 text-xs text-gray-500">
                            <span className="text-green-400 font-medium">
                              📱 {selectedUserData.whatsapp || selectedUserData.phone || 'Sem WhatsApp'}
                            </span>
                            <span>•</span>
                            <span>{selectedUserData.category || 'Sem categoria'}</span>
                          </div>
                        </div>
                      </div>
                      <p className="text-xs text-green-400 mt-2">
                        ✅ Dados carregados automaticamente!
                      </p>
                    </div>
                  )}
                </div>
              )}

              <div>
                <label className="block text-sm text-gray-400 mb-1">Título *</label>
                <input 
                  type="text" 
                  className="w-full input-dark" 
                  placeholder="Título do banner"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                />
              </div>

              <div>
                <label className="block text-sm text-gray-400 mb-1">Nome</label>
                <input 
                  type="text" 
                  className="w-full input-dark" 
                  placeholder="Nome da acompanhante"
                  value={formData.profileName}
                  onChange={(e) => setFormData({ ...formData, profileName: e.target.value })}
                />
              </div>

              <div>
                <label className="block text-sm text-gray-400 mb-1">WhatsApp</label>
                <input 
                  type="text" 
                  className="w-full input-dark" 
                  placeholder="(11) 99999-9999"
                  value={formData.whatsapp}
                  onChange={(e) => setFormData({ ...formData, whatsapp: e.target.value })}
                />
                {bannerType === 'user' && selectedUserData && (
                  <p className="text-xs text-green-400 mt-1">
                    ✅ WhatsApp carregado do perfil: {selectedUserData.whatsapp || selectedUserData.phone || 'Nenhum'}
                  </p>
                )}
                <p className="text-xs text-yellow-400 mt-1">
                  ✏️ Você pode editar este campo manualmente se necessário
                </p>
              </div>

              <div>
                <label className="block text-sm text-gray-400 mb-1">Link (opcional)</label>
                <input 
                  type="text" 
                  className="w-full input-dark" 
                  placeholder="/profile/id ou URL externa"
                  value={formData.link}
                  onChange={(e) => setFormData({ ...formData, link: e.target.value })}
                />
              </div>

              <div>
                <label className="block text-sm text-gray-400 mb-1">Descrição</label>
                <input 
                  type="text" 
                  className="w-full input-dark" 
                  placeholder="Descrição do banner"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                />
              </div>

              <div>
                <label className="block text-sm text-gray-400 mb-1">Categoria</label>
                <select
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  className="w-full px-4 py-2 bg-dark border border-gold/20 rounded-lg text-white focus:border-gold focus:outline-none"
                >
                  <option value="all">Todos</option>
                  {categories.filter(c => c.id !== 'all').map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.icon} {cat.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm text-gray-400 mb-1">Imagem *</label>
                {previewImage && (
                  <div className="relative w-full h-32 rounded-lg overflow-hidden mb-2 bg-dark-light">
                    <img 
                      src={previewImage} 
                      alt="Preview" 
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        e.currentTarget.src = '/images/avatars/default-avatar.svg'
                      }}
                    />
                    <button
                      onClick={() => { 
                        setPreviewImage(null)
                        setFormData(prev => ({ ...prev, image: '' }))
                      }}
                      className="absolute top-2 right-2 bg-red-500/80 text-white p-1 rounded-full hover:bg-red-600"
                    >
                      <FiX size={16} />
                    </button>
                  </div>
                )}
                <div 
                  className={`border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-all duration-300
                    ${previewImage ? 'border-gold/30 bg-gold/5' : 'border-gold/20 hover:border-gold/40 hover:bg-gold/5'}`}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <input type="file" ref={fileInputRef} onChange={handleFileSelect} accept="image/*" className="hidden" />
                  <FiUpload className={`mx-auto text-3xl ${previewImage ? 'text-gold' : 'text-gray-500'}`} />
                  <p className="text-sm text-gray-400 mt-2">
                    {uploading ? 'Enviando...' : previewImage ? 'Trocar imagem' : 'Selecionar imagem'}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">PNG, JPG, WEBP (max 5MB)</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm text-gray-400 mb-1">Dias</label>
                  <input 
                    type="number" 
                    className="w-full input-dark" 
                    value={formData.days}
                    onChange={(e) => setFormData({ ...formData, days: parseInt(e.target.value) || 30 })}
                  />
                </div>
                <div>
                  <label className="block text-sm text-gray-400 mb-1">Preço (R$)</label>
                  <input 
                    type="number" 
                    className="w-full input-dark" 
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: parseInt(e.target.value) || 200 })}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="isVerified"
                    checked={formData.isVerified}
                    onChange={(e) => setFormData({ ...formData, isVerified: e.target.checked })}
                    className="w-4 h-4"
                  />
                  <label htmlFor="isVerified" className="text-sm text-gray-400">Verificado</label>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="isHighlight"
                    checked={formData.isHighlight}
                    onChange={(e) => setFormData({ ...formData, isHighlight: e.target.checked })}
                    className="w-4 h-4"
                  />
                  <label htmlFor="isHighlight" className="text-sm text-gray-400">Destaque</label>
                </div>
              </div>

              <div>
                <label className="block text-sm text-gray-400 mb-2">Visibilidade</label>
                <div className="flex items-center space-x-4">
                  <button
                    type="button"
                    onClick={() => setFormData(prev => ({ ...prev, visible: true }))}
                    className={`px-4 py-2 rounded-lg transition-all duration-300 flex items-center space-x-2 ${
                      formData.visible
                        ? 'bg-green-500/20 text-green-400 border border-green-500/30'
                        : 'bg-gray-500/20 text-gray-400 border border-gray-500/30'
                    }`}
                  >
                    <FiEye size={16} />
                    <span>Visível</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormData(prev => ({ ...prev, visible: false }))}
                    className={`px-4 py-2 rounded-lg transition-all duration-300 flex items-center space-x-2 ${
                      !formData.visible
                        ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                        : 'bg-gray-500/20 text-gray-400 border border-gray-500/30'
                    }`}
                  >
                    <FiEyeOff size={16} />
                    <span>Oculto</span>
                  </button>
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  {formData.visible ? '✅ Visível no carrossel' : '❌ Oculto no carrossel'}
                </p>
              </div>

              <div className="flex space-x-3 pt-4">
                <button 
                  onClick={() => {
                    setShowAddModal(false)
                    resetToCleanBanner()
                  }}
                  className="flex-1 btn-outline-gold text-sm py-2.5"
                >
                  Cancelar
                </button>
                <button 
                  onClick={editingBanner ? handleUpdateBanner : handleAddBanner}
                  disabled={uploading || (bannerType === 'user' && !selectedUserId) || !formData.image}
                  className="flex-1 btn-gold text-sm py-2.5 flex items-center justify-center space-x-2 disabled:opacity-50"
                >
                  <FiCheck size={18} />
                  <span>{editingBanner ? 'Atualizar' : 'Adicionar'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}