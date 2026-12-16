'use client'

import { useState, useEffect, useRef } from 'react'
import { 
  FiUpload, FiImage, FiX, FiCheck, FiAlertCircle, 
  FiRefreshCw, FiTrash2, FiGlobe
} from 'react-icons/fi'

export default function AdminLogo() {
  const [logo, setLogo] = useState<string>('/images/logo-default.svg')
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [preview, setPreview] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // ✅ CORRIGIDO: URL sem /api no final
  const API_URL = process.env.NEXT_PUBLIC_API_URL || 'https://acompanhantevipp.com/api'

  useEffect(() => {
    loadLogo()
  }, [])

  // ✅ CORRIGIDO: Adicionar /api/ na URL
  const loadLogo = async () => {
    try {
      setLoading(true)
      const response = await fetch(`${API_URL}/api/logo`)
      const data = await response.json()
      if (data.success && data.url) {
        setLogo(data.url)
      }
    } catch (error) {
      console.error('❌ Erro ao carregar logo:', error)
    } finally {
      setLoading(false)
    }
  }

  // ✅ CORRIGIDO: Adicionar /api/ na URL
  const handleUpload = async (file: File) => {
    try {
      setUploading(true)
      setError('')
      setSuccess('')

      const formData = new FormData()
      formData.append('logo', file)

      const token = localStorage.getItem('token') || 
                    localStorage.getItem('userToken') || 
                    localStorage.getItem('adminToken')
      
      const response = await fetch(`${API_URL}/api/logo/upload`, {
        method: 'POST',
        body: formData,
        headers: {
          'Authorization': `Bearer ${token}`
        }
      })

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.error || 'Erro ao fazer upload')
      }

      const data = await response.json()
      setLogo(data.url)
      setSuccess('✅ Logo atualizada com sucesso!')
      setPreview(null)
      
      setTimeout(() => {
        window.location.reload()
      }, 1500)

    } catch (error: any) {
      console.error('❌ Erro:', error)
      setError(error.message || 'Erro ao fazer upload')
    } finally {
      setUploading(false)
    }
  }

  // ✅ CORRIGIDO: Adicionar /api/ na URL
  const handleReset = async () => {
    if (!confirm('Tem certeza que deseja restaurar a logo padrão?')) return

    try {
      const token = localStorage.getItem('token') || 
                    localStorage.getItem('userToken') || 
                    localStorage.getItem('adminToken')
      
      const response = await fetch(`${API_URL}/api/logo/reset`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      })

      if (!response.ok) {
        throw new Error('Erro ao restaurar logo')
      }

      const data = await response.json()
      setLogo('/images/logo-default.svg')
      setSuccess('✅ Logo restaurada para o padrão!')
      
      setTimeout(() => {
        window.location.reload()
      }, 1500)

    } catch (error: any) {
      console.error('❌ Erro:', error)
      setError(error.message || 'Erro ao restaurar logo')
    }
  }

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (!file.type.startsWith('image/')) {
      setError('Por favor, selecione uma imagem')
      return
    }

    if (file.size > 2 * 1024 * 1024) {
      setError('A imagem deve ter no máximo 2MB')
      return
    }

    const reader = new FileReader()
    reader.onload = (e) => {
      setPreview(e.target?.result as string)
    }
    reader.readAsDataURL(file)

    handleUpload(file)
  }

  const getLogoUrl = (url: string) => {
    if (url.startsWith('http')) return url
    if (url.startsWith('/uploads')) return `${API_URL}${url}`
    return url
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[70vh]">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-gold border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gold">Carregando logo...</p>
        </div>
      </div>
    )
  }

  return (
    <div>
      <div className="flex items-center space-x-3 mb-8">
        <FiGlobe className="text-gold text-3xl" />
        <div>
          <h1 className="text-3xl font-display gold-text font-bold">Logo do Site</h1>
          <p className="text-gray-400 text-sm">Gerencie a logo que aparece no cabeçalho do site</p>
        </div>
      </div>

      <div className="glass-effect rounded-2xl p-8 border border-gold/20">
        <h2 className="text-xl font-semibold text-white mb-6 flex items-center space-x-2">
          <FiImage className="text-gold" />
          <span>Logo do Site</span>
        </h2>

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

        <div className="flex flex-col items-center justify-center p-8 bg-dark-light rounded-xl border-2 border-dashed border-gold/20 mb-6">
          <div className="relative w-48 h-24 flex items-center justify-center">
            <img
              src={getLogoUrl(logo)}
              alt="Logo do site"
              className="max-w-full max-h-full object-contain"
              onError={(e) => {
                e.currentTarget.src = '/images/logo-default.svg'
              }}
            />
          </div>
          <p className="text-sm text-gray-500 mt-4">Logo atual do site</p>
        </div>

        <div className="mb-4">
          <label className="block text-sm text-gray-400 mb-2">Alterar Logo</label>
          <div 
            className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all duration-300 ${
              preview ? 'border-gold/30 bg-gold/5' : 'border-gold/20 hover:border-gold/40 hover:bg-gold/5'
            }`}
            onClick={() => fileInputRef.current?.click()}
          >
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileSelect}
              accept="image/png,image/jpeg,image/webp,image/svg+xml"
              className="hidden"
            />
            
            {preview ? (
              <div className="relative w-32 h-16 mx-auto">
                <img
                  src={preview}
                  alt="Preview"
                  className="w-full h-full object-contain"
                />
              </div>
            ) : (
              <>
                <FiUpload className={`mx-auto text-4xl ${uploading ? 'text-gold animate-bounce' : 'text-gray-500'}`} />
                <p className="text-sm text-gray-400 mt-2">
                  {uploading ? 'Enviando...' : 'Clique para selecionar uma imagem'}
                </p>
              </>
            )}
            <p className="text-xs text-gray-500 mt-1">PNG, JPG, WEBP ou SVG (max 2MB)</p>
          </div>
          {uploading && (
            <div className="mt-2">
              <div className="w-full h-1 bg-dark-light rounded-full overflow-hidden">
                <div className="h-full bg-gold animate-pulse rounded-full" style={{ width: '100%' }} />
              </div>
              <p className="text-xs text-gold mt-1">Enviando...</p>
            </div>
          )}
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="flex-1 btn-gold flex items-center justify-center space-x-2 py-2.5 disabled:opacity-50"
          >
            <FiImage size={18} />
            <span>Selecionar Imagem</span>
          </button>

          <button
            onClick={handleReset}
            disabled={uploading}
            className="flex-1 btn-outline-gold flex items-center justify-center space-x-2 py-2.5 border-red-500/50 text-red-400 hover:bg-red-500/10 disabled:opacity-50"
          >
            <FiTrash2 size={18} />
            <span>Restaurar Padrão</span>
          </button>

          <button
            onClick={loadLogo}
            disabled={loading}
            className="px-4 py-2.5 rounded-lg bg-dark-light text-gray-400 hover:text-white transition-colors flex items-center space-x-2 disabled:opacity-50"
            title="Recarregar"
          >
            <FiRefreshCw size={18} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>

        <div className="mt-6 p-4 bg-yellow-500/10 border border-yellow-500/20 rounded-xl">
          <div className="flex items-start space-x-3">
            <FiAlertCircle className="text-yellow-500 mt-0.5 flex-shrink-0" />
            <div>
              <p className="text-sm text-yellow-400 font-medium">Dica</p>
              <p className="text-sm text-gray-400">
                A logo deve ser uma imagem com fundo transparente para melhor visualização.
                O tamanho recomendado é 200x80 pixels.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}