'use client'

import { useState, useRef, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { 
  FiArrowLeft, FiCamera, FiShield, FiCheck, FiX, 
  FiUpload, FiInfo, FiAlertCircle, FiClock,
  FiRefreshCw, FiAward
} from 'react-icons/fi'
import Header from '@/components/common/Header'
import Footer from '@/components/common/Footer'
import Image from 'next/image'

interface VerificationStatus {
  is_verified: boolean
  status: 'pending' | 'approved' | 'rejected' | 'not_submitted'
  submitted_at?: string
  reviewed_at?: string
  rejection_reason?: string
}

export default function VerifyPage() {
  const router = useRouter()
  const [step, setStep] = useState<'instructions' | 'photo' | 'submitted'>('instructions')
  const [photo, setPhoto] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [verificationStatus, setVerificationStatus] = useState<VerificationStatus | null>(null)
  const [isLoadingStatus, setIsLoadingStatus] = useState(true)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const API_URL = process.env.NEXT_PUBLIC_API_URL || 'https://acompanhantevipp.com'

  useEffect(() => {
    // ✅ VERIFICAR TODOS OS TIPOS DE TOKEN
    const token = localStorage.getItem('userToken') || 
                  localStorage.getItem('token') || 
                  localStorage.getItem('adminToken')
    
    
    if (!token) {
      router.push('/login')
      return
    }
    
    loadVerificationStatus()
  }, [router])

  const loadVerificationStatus = async () => {
    try {
      setIsLoadingStatus(true)
      setError('')
      
      const token = localStorage.getItem('userToken') || 
                    localStorage.getItem('token') || 
                    localStorage.getItem('adminToken')
      
      if (!token) {
        throw new Error('Token não encontrado')
      }


      // ✅ CORRIGIDO: Adicionar /api/ na URL
      const response = await fetch(`${API_URL}/verify/status`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      })


      if (response.ok) {
        const data = await response.json()
        // Verificar se os dados estão em data.data ou diretamente em data
        const statusData = data.data || data
        setVerificationStatus(statusData)
        
        // Se já estiver verificado, redirecionar
        if (statusData.is_verified) {
          setStep('submitted')
        }
      } else if (response.status === 401) {
        throw new Error('Sessão expirada. Faça login novamente.')
      } else if (response.status === 404) {
        // Nenhuma verificação encontrada, manter no passo de instruções
        // Definir status padrão
        setVerificationStatus({
          is_verified: false,
          status: 'not_submitted'
        })
      } else {
        throw new Error('Erro ao carregar status de verificação')
      }

    } catch (error: any) {
      console.error('❌ [Verify] Erro:', error)
      setError(error.message || 'Erro ao carregar status')
      // Definir status padrão em caso de erro
      setVerificationStatus({
        is_verified: false,
        status: 'not_submitted'
      })
    } finally {
      setIsLoadingStatus(false)
    }
  }

  const handlePhotoCapture = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      // Validar tamanho (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        setError('A imagem deve ter no máximo 5MB')
        setTimeout(() => setError(''), 3000)
        return
      }
      
      // Validar tipo
      if (!file.type.startsWith('image/')) {
        setError('Selecione uma imagem válida')
        setTimeout(() => setError(''), 3000)
        return
      }
      
      const reader = new FileReader()
      reader.onloadend = () => {
        setPhoto(reader.result as string)
        setStep('photo')
      }
      reader.readAsDataURL(file)
    }
  }

  const handleSubmit = async () => {
    if (!photo) {
      setError('Selecione uma foto primeiro')
      return
    }

    try {
      setLoading(true)
      setError('')
      
      const token = localStorage.getItem('userToken') || 
                    localStorage.getItem('token') || 
                    localStorage.getItem('adminToken')
      
      if (!token) {
        throw new Error('Token não encontrado')
      }

      // Converter base64 para Blob
      const response = await fetch(photo)
      const blob = await response.blob()
      
      const formData = new FormData()
      formData.append('selfie', blob, 'selfie.jpg')


      // ✅ CORRIGIDO: Adicionar /api/ na URL
      const uploadResponse = await fetch(`${API_URL}/verify/submit`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      })


      if (!uploadResponse.ok) {
        const errorData = await uploadResponse.json()
        throw new Error(errorData.error || 'Erro ao enviar selfie')
      }

      const data = await uploadResponse.json()

      setSuccess('✅ Selfie enviada com sucesso! Aguarde a análise.')
      setStep('submitted')
      
      // Recarregar status após enviar
      setTimeout(() => loadVerificationStatus(), 2000)

    } catch (error: any) {
      console.error('❌ [Verify] Erro ao enviar:', error)
      setError(error.message || 'Erro ao enviar selfie')
      setTimeout(() => setError(''), 3000)
    } finally {
      setLoading(false)
    }
  }

  const getStatusDisplay = () => {
    if (!verificationStatus) return null
    
    switch (verificationStatus.status) {
      case 'approved':
        return {
          icon: <FiCheck className="text-green-400 text-4xl" />,
          title: '✅ Perfil Verificado!',
          description: 'Seu perfil foi verificado com sucesso. Você agora tem o selo "Perfil Real"!',
          color: 'text-green-400'
        }
      case 'pending':
        return {
          icon: <FiClock className="text-yellow-400 text-4xl" />,
          title: '⏳ Aguardando Análise',
          description: 'Sua selfie está sendo analisada. Você receberá uma notificação em breve.',
          color: 'text-yellow-400'
        }
      case 'rejected':
        return {
          icon: <FiX className="text-red-400 text-4xl" />,
          title: '❌ Verificação Rejeitada',
          description: verificationStatus.rejection_reason || 'Sua selfie não foi aprovada. Tente novamente.',
          color: 'text-red-400'
        }
      default:
        return null
    }
  }

  if (isLoadingStatus) {
    return (
      <div className="min-h-screen bg-dark">
        <Header />
        <div className="pt-20 flex items-center justify-center h-screen">
          <div className="text-center">
            <div className="w-12 h-12 border-4 border-gold border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <div className="text-gold text-xl">Carregando...</div>
          </div>
        </div>
        <Footer />
      </div>
    )
  }

  // Se já estiver verificado, mostrar status
  if (verificationStatus?.is_verified && step === 'submitted') {
    const status = getStatusDisplay()
    return (
      <div className="min-h-screen bg-dark">
        <Header />
        
        <div className="pt-20 container mx-auto px-4 py-8 max-w-2xl">
          <button
            onClick={() => router.back()}
            className="flex items-center space-x-2 text-gold/60 hover:text-gold transition-colors mb-6"
          >
            <FiArrowLeft size={20} />
            <span>Voltar</span>
          </button>

          <div className="glass-effect rounded-2xl p-6 border border-gold/10 text-center py-12">
            <div className="text-6xl mb-4">✅</div>
            <h2 className="text-2xl font-display text-gold font-bold mb-2">
              Perfil Verificado!
            </h2>
            <p className="text-gray-400">
              Seu perfil foi verificado com sucesso. Você agora tem o selo "Perfil Real" ✨
            </p>
            <div className="mt-4 p-4 bg-green-500/10 border border-green-500/20 rounded-lg">
              <p className="text-sm text-green-400 flex items-center justify-center space-x-2">
                <FiShield />
                <span>✅ Verificado em {verificationStatus.reviewed_at ? new Date(verificationStatus.reviewed_at).toLocaleDateString('pt-BR') : 'data recente'}</span>
              </p>
            </div>
            <button
              onClick={() => router.push('/dashboard')}
              className="mt-6 btn-gold px-6 py-2"
            >
              Voltar ao Dashboard
            </button>
          </div>
        </div>

        <Footer />
      </div>
    )
  }

  // Se foi rejeitado, mostrar motivo e opção de tentar novamente
  if (verificationStatus?.status === 'rejected') {
    return (
      <div className="min-h-screen bg-dark">
        <Header />
        
        <div className="pt-20 container mx-auto px-4 py-8 max-w-2xl">
          <button
            onClick={() => router.back()}
            className="flex items-center space-x-2 text-gold/60 hover:text-gold transition-colors mb-6"
          >
            <FiArrowLeft size={20} />
            <span>Voltar</span>
          </button>

          <div className="glass-effect rounded-2xl p-6 border border-gold/10 text-center py-12">
            <div className="text-6xl mb-4">❌</div>
            <h2 className="text-2xl font-display text-red-400 font-bold mb-2">
              Verificação Rejeitada
            </h2>
            <p className="text-gray-400">
              {verificationStatus.rejection_reason || 'Sua selfie não foi aprovada. Tente novamente.'}
            </p>
            <div className="mt-4 p-4 bg-red-500/10 border border-red-500/20 rounded-lg">
              <p className="text-sm text-red-400 flex items-center justify-center space-x-2">
                <FiInfo />
                <span>Certifique-se de que a data está visível e o rosto aparece na foto</span>
              </p>
            </div>
            <button
              onClick={() => {
                setVerificationStatus({
                  is_verified: false,
                  status: 'not_submitted'
                })
                setStep('instructions')
                setPhoto(null)
                setSuccess('')
              }}
              className="mt-6 btn-gold px-6 py-2"
            >
              Tentar Novamente
            </button>
          </div>
        </div>

        <Footer />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-dark">
      <Header />
      
      <div className="pt-20 container mx-auto px-4 py-8 max-w-2xl">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center space-x-4">
            <button
              onClick={() => router.back()}
              className="text-gold/60 hover:text-gold transition-colors"
            >
              <FiArrowLeft size={24} />
            </button>
            <div>
              <h1 className="text-3xl font-display gold-text font-bold flex items-center space-x-3">
                <FiShield className="text-gold" />
                <span>Verificação</span>
              </h1>
              <p className="text-gray-400 text-sm mt-1">
                Confirme sua identidade para receber o selo "Perfil Real" ✨
              </p>
            </div>
          </div>
          <button
            onClick={loadVerificationStatus}
            className="text-gold/60 hover:text-gold transition-colors p-2"
            title="Recarregar"
          >
            <FiRefreshCw size={20} />
          </button>
        </div>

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

        <div className="glass-effect rounded-2xl p-6 border border-gold/10">
          {step === 'instructions' && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-center"
            >
              <div className="text-6xl mb-6">📸</div>
              <h2 className="text-2xl font-display text-gold font-bold mb-4">
                Como funciona?
              </h2>
              <div className="space-y-4 text-left text-gray-300">
                <div className="flex items-start space-x-3">
                  <div className="w-8 h-8 rounded-full bg-gold/20 text-gold flex items-center justify-center flex-shrink-0">1</div>
                  <div>
                    <p className="font-semibold">Tire uma selfie</p>
                    <p className="text-sm text-gray-400">Segurando um papel com a data de hoje</p>
                  </div>
                </div>
                <div className="flex items-start space-x-3">
                  <div className="w-8 h-8 rounded-full bg-gold/20 text-gold flex items-center justify-center flex-shrink-0">2</div>
                  <div>
                    <p className="font-semibold">Envie para análise</p>
                    <p className="text-sm text-gray-400">Nossa equipe verificará sua identidade</p>
                  </div>
                </div>
                <div className="flex items-start space-x-3">
                  <div className="w-8 h-8 rounded-full bg-gold/20 text-gold flex items-center justify-center flex-shrink-0">3</div>
                  <div>
                    <p className="font-semibold">Receba o selo ✨</p>
                    <p className="text-sm text-gray-400">Seu perfil será marcado como "Perfil Real"</p>
                  </div>
                </div>
              </div>

              <div className="mt-6 p-4 bg-yellow-500/10 border border-yellow-500/20 rounded-lg">
                <p className="text-sm text-yellow-400 flex items-center space-x-2">
                  <FiInfo />
                  <span>Você precisa escrever a data de HOJE em um papel e aparecer na foto</span>
                </p>
              </div>

              <button
                onClick={() => fileInputRef.current?.click()}
                className="mt-6 btn-gold px-8 py-3"
              >
                <FiCamera className="inline mr-2" />
                Tirar Selfie
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handlePhotoCapture}
              />
            </motion.div>
          )}

          {step === 'photo' && photo && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-center"
            >
              <div className="relative aspect-square max-w-md mx-auto rounded-xl overflow-hidden border border-gold/20">
                <img 
                  src={photo} 
                  alt="Selfie" 
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    e.currentTarget.src = '/images/avatars/default-avatar.svg'
                  }}
                />
              </div>
              
              <div className="flex items-center justify-center space-x-4 mt-6">
                <button
                  onClick={() => {
                    setStep('instructions')
                    setPhoto(null)
                  }}
                  className="btn-outline-gold px-6 py-2"
                >
                  <FiX className="inline mr-2" />
                  Refazer
                </button>
                <button
                  onClick={handleSubmit}
                  disabled={loading}
                  className="btn-gold px-6 py-2 disabled:opacity-50"
                >
                  {loading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-dark border-t-transparent rounded-full animate-spin inline mr-2" />
                      Enviando...
                    </>
                  ) : (
                    'Enviar para Análise'
                  )}
                </button>
              </div>
            </motion.div>
          )}

          {step === 'submitted' && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-center py-8"
            >
              <div className="text-6xl mb-4">✅</div>
              <h2 className="text-2xl font-display text-gold font-bold mb-2">
                Selfie Enviada!
              </h2>
              <p className="text-gray-400">
                Nossa equipe vai analisar sua selfie em até 24h.
                Você receberá uma notificação quando for aprovada.
              </p>
              <div className="mt-4 p-4 bg-gold/5 border border-gold/10 rounded-lg">
                <p className="text-sm text-gold/70 flex items-center justify-center space-x-2">
                  <FiClock />
                  <span>⏳ Status: Aguardando análise</span>
                </p>
              </div>
              <button
                onClick={() => router.push('/dashboard')}
                className="mt-6 btn-gold px-6 py-2"
              >
                Voltar ao Dashboard
              </button>
            </motion.div>
          )}
        </div>
      </div>

      <Footer />
    </div>
  )
}