'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { 
  FiSave, FiArrowLeft, FiUser, FiMapPin, FiCalendar,
  FiPhone, FiMessageCircle, FiDollarSign, FiInfo,
  FiCheck, FiX, FiAlertCircle, FiEdit2
} from 'react-icons/fi'
import api from '@/lib/api' // ✅ USANDO O api CONFIGURADO
import Header from '@/components/common/Header'
import Footer from '@/components/common/Footer'
import ProfilePhotosManager from '@/components/dashboard/ProfilePhotosManager'

export default function EditProfilePage() {
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  
  const [formData, setFormData] = useState({
    display_name: '',
    age: '',
    city: '',
    state: '',
    whatsapp: '',
    description: '',
    rate_min: '',
    rate_max: '',
    category: 'mulher',
    is_available: true,
    is_visible: true
  })

  useEffect(() => {
    const token = localStorage.getItem('userToken') || 
                  localStorage.getItem('token') || 
                  localStorage.getItem('adminToken')
    
    
    if (!token) {
      router.push('/login')
      return
    }
    fetchProfile()
  }, [router])

  const fetchProfile = async () => {
    try {
      setLoading(true)
      
      const token = localStorage.getItem('userToken') || 
                    localStorage.getItem('token') || 
                    localStorage.getItem('adminToken')
      
      if (!token) {
        throw new Error('Token não encontrado')
      }
      

      // ✅ CORRIGIDO: /profiles/me em vez de /profiles/my
      const response = await api.get('/profiles/me')


      if (response.data.success && response.data.profile) {
        const p = response.data.profile
        setFormData({
          display_name: p.display_name || '',
          age: p.age ? String(p.age) : '',
          city: p.city || '',
          state: p.state || '',
          whatsapp: p.whatsapp || '',
          description: p.description || '',
          rate_min: p.rate_min ? String(p.rate_min) : '',
          rate_max: p.rate_max ? String(p.rate_max) : '',
          category: p.category || 'mulher',
          is_available: p.is_available !== false,
          is_visible: p.is_visible !== false
        })
        
        if (p.id) {
          localStorage.setItem('profileId', p.id)
          const userData = JSON.parse(localStorage.getItem('user') || '{}')
          userData.profile = p
          localStorage.setItem('user', JSON.stringify(userData))
        }
      }

    } catch (error: any) {
      console.error('❌ [EditProfile] Erro:', error)
      setError(error.response?.data?.error || error.message || 'Erro ao carregar perfil')
    } finally {
      setLoading(false)
    }
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target
    setFormData(prev => ({ 
      ...prev, 
      [name]: type === 'checkbox' ? (e.target as HTMLInputElement).checked : value 
    }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setError('')
    setSuccess('')

    try {
      const token = localStorage.getItem('userToken') || 
                    localStorage.getItem('token') || 
                    localStorage.getItem('adminToken')
      
      if (!token) {
        throw new Error('Token não encontrado. Faça login novamente.')
      }
      
      let profileId = localStorage.getItem('profileId')
      
      if (!profileId) {
        const userData = localStorage.getItem('user')
        if (userData) {
          try {
            const user = JSON.parse(userData)
            if (user.profile?.id) {
              profileId = user.profile.id
            }
          } catch (e) {}
        }
      }

      if (!profileId) {
        throw new Error('Perfil não encontrado')
      }

      const dataToSend = {
        display_name: formData.display_name,
        age: parseInt(formData.age) || 0,
        city: formData.city,
        state: formData.state,
        whatsapp: formData.whatsapp,
        description: formData.description,
        rate_min: parseFloat(formData.rate_min) || 0,
        rate_max: parseFloat(formData.rate_max) || 0,
        category: formData.category,
        is_available: formData.is_available,
        is_visible: formData.is_visible
      }


      // ✅ CORRIGIDO: Usando api (já tem /api)
      const response = await api.put(`/profiles/${profileId}`, dataToSend)


      const userData = JSON.parse(localStorage.getItem('user') || '{}')
      if (userData.profile) {
        userData.profile.display_name = formData.display_name
        userData.profile.whatsapp = formData.whatsapp
        userData.profile.city = formData.city
        userData.profile.state = formData.state
        userData.profile.age = parseInt(formData.age) || 0
        userData.profile.rate_min = parseFloat(formData.rate_min) || 0
        userData.profile.rate_max = parseFloat(formData.rate_max) || 0
        userData.profile.category = formData.category
        userData.profile.is_available = formData.is_available
        userData.profile.is_visible = formData.is_visible
      }
      localStorage.setItem('user', JSON.stringify(userData))
      
      window.dispatchEvent(new CustomEvent('profileUpdated', { 
        detail: { 
          profileId: profileId,
          action: 'profile_updated'
        }
      }))
      
      localStorage.setItem('profileUpdated', Date.now().toString())

      setSuccess('✅ Perfil atualizado com sucesso!')
      
      setTimeout(() => {
        router.push(`/profile/${profileId}`)
      }, 1500)

    } catch (error: any) {
      console.error('❌ [EditProfile] Erro ao salvar:', error)
      setError(error.response?.data?.error || error.message || 'Erro ao salvar perfil')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-dark">
        <Header />
        <div className="pt-20 flex items-center justify-center h-screen">
          <div className="text-center">
            <div className="w-12 h-12 border-4 border-gold border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <div className="text-gold text-xl">Carregando perfil...</div>
          </div>
        </div>
        <Footer />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-dark">
      <Header />
      
      <div className="pt-20 container mx-auto px-4 py-8 max-w-3xl">
        <button
          onClick={() => router.back()}
          className="flex items-center space-x-2 text-gold/60 hover:text-gold transition-colors mb-6"
        >
          <FiArrowLeft size={20} />
          <span>Voltar</span>
        </button>

        <div className="glass-effect rounded-2xl p-8 border border-gold/10">
          <div className="flex items-center space-x-3 mb-2">
            <FiEdit2 className="text-gold text-2xl" />
            <h1 className="text-3xl font-display gold-text font-bold">Editar Perfil</h1>
          </div>
          <p className="text-gray-400 text-sm mb-6">
            Preencha suas informações para aparecer na plataforma
          </p>

          {error && (
            <div className="bg-red-500/10 border border-red-500/20 text-red-400 px-4 py-3 rounded-lg mb-4 flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <FiAlertCircle />
                <span>{error}</span>
              </div>
              <button onClick={() => setError('')} className="text-red-400/60 hover:text-red-400">
                <FiX size={18} />
              </button>
            </div>
          )}

          {success && (
            <div className="bg-green-500/10 border border-green-500/20 text-green-400 px-4 py-3 rounded-lg mb-4 flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <FiCheck />
                <span>{success}</span>
              </div>
              <button onClick={() => setSuccess('')} className="text-green-400/60 hover:text-green-400">
                <FiX size={18} />
              </button>
            </div>
          )}

          <ProfilePhotosManager />

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gold/70 mb-2">
                <FiUser className="inline mr-2" />
                Nome de Exibição *
              </label>
              <input
                type="text"
                name="display_name"
                value={formData.display_name}
                onChange={handleChange}
                className="w-full input-dark"
                placeholder="Seu nome profissional"
                required
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gold/70 mb-2">
                  <FiCalendar className="inline mr-2" />
                  Idade *
                </label>
                <input
                  type="number"
                  name="age"
                  value={formData.age}
                  onChange={handleChange}
                  className="w-full input-dark"
                  placeholder="Ex: 25"
                  min="18"
                  max="99"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gold/70 mb-2">Categoria</label>
                <select
                  name="category"
                  value={formData.category}
                  onChange={handleChange}
                  className="w-full input-dark"
                >
                  <option value="mulher">Mulher</option>
                  <option value="homem">Homem</option>
                  <option value="trans">Trans</option>
                  <option value="casal">Casal</option>
                  <option value="outro">Outro</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gold/70 mb-2">
                  <FiMapPin className="inline mr-2" />
                  Cidade *
                </label>
                <input
                  type="text"
                  name="city"
                  value={formData.city}
                  onChange={handleChange}
                  className="w-full input-dark"
                  placeholder="Ex: São Paulo"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gold/70 mb-2">Estado *</label>
                <input
                  type="text"
                  name="state"
                  value={formData.state}
                  onChange={handleChange}
                  className="w-full input-dark"
                  placeholder="Ex: SP"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gold/70 mb-2">
                <FiMessageCircle className="inline mr-2" />
                WhatsApp *
              </label>
              <input
                type="text"
                name="whatsapp"
                value={formData.whatsapp}
                onChange={handleChange}
                className="w-full input-dark"
                placeholder="(11) 99999-9999"
                required
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gold/70 mb-2">
                  <FiDollarSign className="inline mr-2" />
                  Valor Mínimo (R$)
                </label>
                <input
                  type="number"
                  name="rate_min"
                  value={formData.rate_min}
                  onChange={handleChange}
                  className="w-full input-dark"
                  placeholder="Ex: 300"
                  step="50"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gold/70 mb-2">
                  <FiDollarSign className="inline mr-2" />
                  Valor Máximo (R$)
                </label>
                <input
                  type="number"
                  name="rate_max"
                  value={formData.rate_max}
                  onChange={handleChange}
                  className="w-full input-dark"
                  placeholder="Ex: 600"
                  step="50"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gold/70 mb-2">
                <FiInfo className="inline mr-2" />
                Descrição
              </label>
              <textarea
                name="description"
                value={formData.description}
                onChange={handleChange}
                className="w-full input-dark min-h-[120px]"
                placeholder="Fale sobre você, seus serviços e o que oferece..."
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex items-center space-x-3">
                <input
                  type="checkbox"
                  name="is_available"
                  checked={formData.is_available}
                  onChange={handleChange}
                  className="w-5 h-5 accent-gold"
                />
                <label className="text-sm text-gold/70">Disponível</label>
              </div>
              <div className="flex items-center space-x-3">
                <input
                  type="checkbox"
                  name="is_visible"
                  checked={formData.is_visible}
                  onChange={handleChange}
                  className="w-5 h-5 accent-gold"
                />
                <label className="text-sm text-gold/70">Perfil visível</label>
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full btn-gold flex items-center justify-center space-x-2 py-3 disabled:opacity-50"
            >
              <FiSave size={20} />
              <span>{saving ? 'Salvando...' : 'Salvar Perfil'}</span>
            </button>
          </form>
        </div>
      </div>

      <Footer />
    </div>
  )
}