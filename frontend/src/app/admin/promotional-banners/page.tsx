'use client'

import { useState, useEffect } from 'react'
import { FiPlus, FiEdit2, FiTrash2, FiStar, FiImage, FiLink, FiCalendar, FiX } from 'react-icons/fi'

interface PromotionalBanner {
  id: string
  title: string
  image: string
  link: string
  target: string
  position: number
  active: boolean
  start_date: string | null
  end_date: string | null
  created_at: string
}

export default function PromotionalBannersPage() {
  const [banners, setBanners] = useState<PromotionalBanner[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [previewImage, setPreviewImage] = useState('')
  const [error, setError] = useState('')

  const [formData, setFormData] = useState({
    title: '',
    image: '',
    link: '',
    target: '_blank',
    position: 0,
    active: true,
    start_date: '',
    end_date: ''
  })

  useEffect(() => {
    fetchBanners()
  }, [])

  const fetchBanners = async () => {
    try {
      const token = localStorage.getItem('token')
      const response = await fetch('/api/admin/promotional-banners', {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      const data = await response.json()
      if (data.success) setBanners(data.banners)
    } catch (error) {
      console.error('Erro ao buscar banners:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    
    if (!formData.title.trim() || !formData.image.trim()) {
      setError('Título e imagem são obrigatórios')
      return
    }

    try {
      const token = localStorage.getItem('token')
      const url = editingId 
        ? `/api/admin/promotional-banners/${editingId}`
        : '/api/admin/promotional-banners'
      const method = editingId ? 'PUT' : 'POST'

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(formData)
      })

      const data = await response.json()
      if (data.success) {
        await fetchBanners()
        resetForm()
        setShowForm(false)
      } else {
        setError(data.error || 'Erro ao salvar banner')
      }
    } catch (error) {
      console.error('Erro ao salvar banner:', error)
      setError('Erro ao salvar banner')
    }
  }

  const resetForm = () => {
    setEditingId(null)
    setPreviewImage('')
    setError('')
    setFormData({
      title: '',
      image: '',
      link: '',
      target: '_blank',
      position: 0,
      active: true,
      start_date: '',
      end_date: ''
    })
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Tem certeza que deseja remover este banner?')) return
    try {
      const token = localStorage.getItem('token')
      const response = await fetch(`/api/admin/promotional-banners/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      })
      const data = await response.json()
      if (data.success) await fetchBanners()
    } catch (error) {
      console.error('Erro ao remover banner:', error)
      setError('Erro ao remover banner')
    }
  }

  const handleToggle = async (id: string, currentActive: boolean) => {
    try {
      const token = localStorage.getItem('token')
      const response = await fetch(`/api/admin/promotional-banners/${id}/toggle`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ active: !currentActive })
      })
      const data = await response.json()
      if (data.success) await fetchBanners()
    } catch (error) {
      console.error('Erro ao alternar banner:', error)
      setError('Erro ao alternar banner')
    }
  }

  const handleEdit = (banner: PromotionalBanner) => {
    setEditingId(banner.id)
    setFormData({
      title: banner.title,
      image: banner.image,
      link: banner.link || '',
      target: banner.target || '_blank',
      position: banner.position || 0,
      active: banner.active,
      start_date: banner.start_date ? banner.start_date.split('T')[0] : '',
      end_date: banner.end_date ? banner.end_date.split('T')[0] : ''
    })
    setPreviewImage(banner.image)
    setShowForm(true)
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-96">
        <div className="w-12 h-12 border-4 border-gold border-t-transparent rounded-full animate-spin"></div>
        <p className="mt-4 text-gray-400">Carregando banners...</p>
      </div>
    )
  }

  return (
    <div className="p-6 max-w-7xl mx-auto bg-dark min-h-screen">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-white flex items-center gap-3">
            <FiStar className="text-gold" />
            Banners Promocionais
          </h1>
          <p className="text-gray-400 mt-1">Gerencie os banners promocionais do site</p>
        </div>
        <button
          onClick={() => {
            if (showForm) {
              setShowForm(false)
              resetForm()
            } else {
              resetForm()
              setShowForm(true)
            }
          }}
          className="mt-4 md:mt-0 px-6 py-3 rounded-lg font-semibold bg-gold text-dark hover:bg-gold-light shadow-lg shadow-gold/20 flex items-center gap-2"
        >
          {showForm ? <><FiX size={20} /> Cancelar</> : <><FiPlus size={20} /> Novo Banner</>}
        </button>
      </div>

      {showForm && (
        <div className="bg-dark-light border border-gold/20 rounded-xl p-6 mb-8">
          <h2 className="text-xl font-semibold text-white mb-6">
            {editingId ? '✏️ Editar Banner' : '📝 Novo Banner Promocional'}
          </h2>
          {error && <div className="bg-red-500/10 border border-red-500/20 text-red-400 px-4 py-3 rounded-lg mb-4">{error}</div>}
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Título *</label>
                <input type="text" value={formData.title} onChange={(e) => setFormData({...formData, title: e.target.value})} className="w-full bg-dark border border-gray-700 rounded-lg px-4 py-2.5 text-white focus:border-gold focus:ring-1 focus:ring-gold transition outline-none" required />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">URL da Imagem *</label>
                <input type="text" value={formData.image} onChange={(e) => { setFormData({...formData, image: e.target.value}); setPreviewImage(e.target.value); }} className="w-full bg-dark border border-gray-700 rounded-lg px-4 py-2.5 text-white focus:border-gold focus:ring-1 focus:ring-gold transition outline-none" placeholder="/uploads/banners/banner.jpg" required />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Link (opcional)</label>
                <input type="text" value={formData.link} onChange={(e) => setFormData({...formData, link: e.target.value})} className="w-full bg-dark border border-gray-700 rounded-lg px-4 py-2.5 text-white focus:border-gold focus:ring-1 focus:ring-gold transition outline-none" placeholder="https://..." />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Posição</label>
                <input type="number" value={formData.position} onChange={(e) => setFormData({...formData, position: parseInt(e.target.value) || 0})} className="w-full bg-dark border border-gray-700 rounded-lg px-4 py-2.5 text-white focus:border-gold focus:ring-1 focus:ring-gold transition outline-none" min="0" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Data Início</label>
                <input type="date" value={formData.start_date} onChange={(e) => setFormData({...formData, start_date: e.target.value})} className="w-full bg-dark border border-gray-700 rounded-lg px-4 py-2.5 text-white focus:border-gold focus:ring-1 focus:ring-gold transition outline-none" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Data Fim</label>
                <input type="date" value={formData.end_date} onChange={(e) => setFormData({...formData, end_date: e.target.value})} className="w-full bg-dark border border-gray-700 rounded-lg px-4 py-2.5 text-white focus:border-gold focus:ring-1 focus:ring-gold transition outline-none" />
              </div>
            </div>
            {previewImage && (
              <div>
                <p className="text-sm text-gray-300 mb-2">Prévia:</p>
                <img src={previewImage} alt="Preview" className="h-48 w-auto object-contain rounded bg-gray-800" onError={() => setPreviewImage('')} />
              </div>
            )}
            <div className="flex items-center gap-6 flex-wrap">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={formData.active} onChange={(e) => setFormData({...formData, active: e.target.checked})} className="w-4 h-4 accent-gold" />
                <span className="text-gray-300">Ativo</span>
              </label>
              <label className="flex items-center gap-2">
                <span className="text-gray-400 text-sm">Target:</span>
                <input type="text" value={formData.target} onChange={(e) => setFormData({...formData, target: e.target.value})} className="bg-dark border border-gray-700 rounded px-3 py-1.5 text-white text-sm w-24 focus:border-gold focus:ring-1 focus:ring-gold transition outline-none" placeholder="_blank" />
              </label>
            </div>
            <div className="flex gap-3 pt-4 border-t border-gray-700">
              <button type="submit" className="bg-gold text-dark px-8 py-2.5 rounded-lg font-semibold hover:bg-gold-light transition shadow-lg shadow-gold/20">{editingId ? 'Atualizar' : 'Criar'}</button>
              <button type="button" onClick={() => { setShowForm(false); resetForm(); }} className="bg-gray-700 text-gray-300 px-6 py-2.5 rounded-lg hover:bg-gray-600 transition">Cancelar</button>
            </div>
          </form>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {banners.map((banner) => (
          <div key={banner.id} className="bg-dark-light border rounded-xl overflow-hidden transition-all duration-300 hover:border-gold/40">
            <div className="relative h-52 bg-gray-900">
              <img src={banner.image} alt={banner.title} className="w-full h-full object-cover" onError={(e) => { (e.target as HTMLImageElement).src = '/images/placeholder-banner.jpg'; }} />
              <div className="absolute top-3 right-3"><span className="px-3 py-1 text-xs rounded-full font-medium border border-green-500/30 bg-green-500/20 text-green-400">{banner.active ? 'Ativo' : 'Inativo'}</span></div>
              <div className="absolute top-3 left-3"><span className="px-3 py-1 text-xs bg-gold/20 text-gold border border-gold/30 rounded-full font-medium">#{banner.position}</span></div>
            </div>
            <div className="p-5">
              <h3 className="text-lg font-semibold text-white mb-1">{banner.title}</h3>
              {banner.link && <a href={banner.link} target={banner.target} className="text-sm text-gold/70 hover:text-gold transition truncate block">{banner.link}</a>}
              <div className="flex items-center justify-between mt-4 pt-4 border-t border-gray-700">
                <div className="flex gap-2 flex-wrap">
                  <button onClick={() => handleToggle(banner.id, banner.active)} className="px-3 py-1.5 text-xs rounded-lg font-medium bg-yellow-500/10 text-yellow-400 border border-yellow-500/20 hover:bg-yellow-500/20">{banner.active ? 'Desativar' : 'Ativar'}</button>
                  <button onClick={() => handleEdit(banner)} className="px-3 py-1.5 text-xs rounded-lg font-medium bg-gold/10 text-gold border border-gold/20 hover:bg-gold/20"><FiEdit2 className="inline mr-1" /> Editar</button>
                  <button onClick={() => handleDelete(banner.id)} className="px-3 py-1.5 text-xs rounded-lg font-medium bg-red-500/10 text-red-400 border border-red-500/20 hover:bg-red-500/20"><FiTrash2 className="inline mr-1" /> Remover</button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
      {banners.length === 0 && !showForm && (
        <div className="text-center py-16">
          <div className="text-6xl mb-4">🎯</div>
          <h3 className="text-xl font-medium text-gray-400">Nenhum banner promocional</h3>
          <p className="text-gray-500 mt-1">Clique em "Novo Banner" para adicionar</p>
        </div>
      )}
    </div>
  )
}