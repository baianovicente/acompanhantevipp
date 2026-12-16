'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { FiEye, FiEyeOff } from 'react-icons/fi'
import Header from '@/components/common/Header'
import Footer from '@/components/common/Footer'
import toast from 'react-hot-toast'

// 🔧 USANDO VARIÁVEL DE AMBIENTE COM FALLBACK
const API_URL = process.env.NEXT_PUBLIC_API_URL || 'https://acompanhantevipp.com/api'

export default function RegisterPage() {
  const router = useRouter()
  const [formData, setFormData] = useState({
    userType: '',
    email: '',
    password: '',
    confirmPassword: '',
    displayName: '',
    category: 'mulher',
    phone: '',
    city: '',
    state: '',
    age: '',
    rateMin: 300,
    rateMax: 600
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [photos, setPhotos] = useState<File[]>([])
  const [photoPreviews, setPhotoPreviews] = useState<string[]>([])

  const categories = [
    { id: 'mulher', label: 'Mulher', icon: '👩' },
    { id: 'homem', label: 'Homem', icon: '👨' },
    { id: 'casal', label: 'Casal', icon: '💑' },
    { id: 'trans', label: 'Trans', icon: '⚧' }
  ]

  const estadosBrasileiros = [
    { value: 'AC', label: 'Acre' },
    { value: 'AL', label: 'Alagoas' },
    { value: 'AP', label: 'Amapá' },
    { value: 'AM', label: 'Amazonas' },
    { value: 'BA', label: 'Bahia' },
    { value: 'CE', label: 'Ceará' },
    { value: 'DF', label: 'Distrito Federal' },
    { value: 'ES', label: 'Espírito Santo' },
    { value: 'GO', label: 'Goiás' },
    { value: 'MA', label: 'Maranhão' },
    { value: 'MT', label: 'Mato Grosso' },
    { value: 'MS', label: 'Mato Grosso do Sul' },
    { value: 'MG', label: 'Minas Gerais' },
    { value: 'PA', label: 'Pará' },
    { value: 'PB', label: 'Paraíba' },
    { value: 'PR', label: 'Paraná' },
    { value: 'PE', label: 'Pernambuco' },
    { value: 'PI', label: 'Piauí' },
    { value: 'RJ', label: 'Rio de Janeiro' },
    { value: 'RN', label: 'Rio Grande do Norte' },
    { value: 'RS', label: 'Rio Grande do Sul' },
    { value: 'RO', label: 'Rondônia' },
    { value: 'RR', label: 'Roraima' },
    { value: 'SC', label: 'Santa Catarina' },
    { value: 'SP', label: 'São Paulo' },
    { value: 'SE', label: 'Sergipe' },
    { value: 'TO', label: 'Tocantins' }
  ]


  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || [])
    if (files.length === 0) return
    const remaining = 6 - photos.length
    const selected = files.slice(0, remaining)
    setPhotos([...photos, ...selected])
    setPhotoPreviews(prev => [...prev, ...selected.map(f => URL.createObjectURL(f))])
  }

  const removePhoto = (index: number) => {
    setPhotos(photos.filter((_, i) => i !== index))
    setPhotoPreviews(photoPreviews.filter((_, i) => i !== index))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    // ✅ VALIDAÇÕES
    if (formData.password.length < 6) {
      setError('A senha deve ter pelo menos 6 caracteres')
      setLoading(false)
      return
    }

    if (formData.password !== formData.confirmPassword) {
      setError('As senhas não coincidem')
      setLoading(false)
      return
    }

    if (formData.age) {
      const ageNum = parseInt(formData.age)
      if (isNaN(ageNum) || ageNum < 18 || ageNum > 120) {
        setError('A idade deve estar entre 18 e 120 anos')
        setLoading(false)
        return
      }
    }

    // ✅ VALIDA USER_TYPE
    if (!formData.userType) {
      setError('Selecione se você é acompanhante ou cliente')
      setLoading(false)
      return
    }

    try {
      console.log('📤 Enviando registro para:', `${API_URL}/api/auth/register`)
      
      const form = new FormData()
      form.append('email', formData.email)
      form.append('password', formData.password)
      form.append('name', formData.displayName || formData.email.split('@')[0])
      form.append('user_type', formData.userType)
      form.append('display_name', formData.displayName)
      if (formData.userType === 'acompanhante') form.append('category', formData.category)
      if (formData.phone) form.append('phone', formData.phone)
      if (formData.city) form.append('city', formData.city)
      if (formData.state) form.append('state', formData.state)
      if (formData.age) form.append('age', formData.age)
      if (formData.userType === 'acompanhante') {
        form.append('rate_min', String(formData.rateMin))
        form.append('rate_max', String(formData.rateMax))
        photos.forEach(p => form.append('photos', p))
      }

      const response = await fetch(`${API_URL}/api/auth/register`, {
        method: 'POST',
        body: form
      })

      const data = await response.json()
      console.log('📥 Resposta:', data)

      if (data.success) {
        toast.success('Conta criada com sucesso!')
        
        // ✅ SALVA OS DADOS
        if (data.token) {
          localStorage.setItem('token', data.token)
          localStorage.setItem('user', JSON.stringify(data.user))
          localStorage.setItem('userType', formData.userType)
        }
        
        // ✅ REDIRECIONA CORRETAMENTE
        setTimeout(() => {
          if (formData.userType === 'acompanhante') {
            // Acompanhante vai para o dashboard de perfil
            router.push('/dashboard/profile')
          } else {
            // 🔥 CLIENTE vai para a HOME (NÃO tem perfil público)
            router.push('/')
          }
        }, 1000)
      } else {
        setError(data.message || data.error || 'Erro ao criar conta')
        toast.error(data.message || data.error || 'Erro ao criar conta')
      }
    } catch (error) {
      console.error('❌ Erro no registro:', error)
      setError('Erro ao conectar com o servidor')
      toast.error('Erro ao conectar com o servidor')
    } finally {
      setLoading(false)
    }
  }

  // ✅ TELA DE ESCOLHA DE TIPO DE USUÁRIO
  if (!formData.userType) {
    return (
      <div className="min-h-screen bg-dark">
        <Header />
        <div className="pt-20 container mx-auto px-4 py-8 max-w-md">
          <div className="glass-effect rounded-2xl p-8 border border-gold/10">
            <h1 className="text-3xl font-display font-bold text-white text-center mb-6">Criar Conta</h1>
            <p className="text-gray-400 text-center text-sm mb-8">Escolha como você quer usar a plataforma</p>

            <div className="grid grid-cols-1 gap-4">
              <button
                type="button"
                onClick={() => setFormData({ ...formData, userType: 'acompanhante' })}
                className="p-6 rounded-xl border-2 border-gold/20 bg-dark/30 hover:border-gold/50 hover:bg-gold/5 transition-all duration-300 text-center group"
              >
                <div className="text-4xl mb-2">💎</div>
                <h3 className="text-lg font-semibold text-white">Sou Acompanhante</h3>
                <p className="text-sm text-gray-400">Quero oferecer meus serviços</p>
              </button>

              <button
                type="button"
                onClick={() => setFormData({ ...formData, userType: 'cliente' })}
                className="p-6 rounded-xl border-2 border-gold/20 bg-dark/30 hover:border-gold/50 hover:bg-gold/5 transition-all duration-300 text-center group"
              >
                <div className="text-4xl mb-2">👤</div>
                <h3 className="text-lg font-semibold text-white">Sou Cliente</h3>
                <p className="text-sm text-gray-400">Quero contratar serviços</p>
              </button>
            </div>

            <p className="text-center text-gray-400 text-sm mt-6">
              Já tem uma conta?{' '}
              <Link href="/login" className="text-gold hover:underline">Faça login</Link>
            </p>
          </div>
        </div>
        <Footer />
      </div>
    )
  }

  // ✅ FORMULÁRIO DE CADASTRO
  return (
    <div className="min-h-screen bg-dark">
      <Header />
      <div className="pt-20 container mx-auto px-4 py-8 max-w-md">
        <div className="glass-effect rounded-2xl p-8 border border-gold/10">
          <div className="flex items-center justify-between mb-6">
            <h1 className="text-2xl font-display font-bold text-white">
              {formData.userType === 'acompanhante' ? '💎 Criar Conta' : '👤 Criar Conta'}
            </h1>
            <button
              type="button"
              onClick={() => setFormData({ ...formData, userType: '' })}
              className="text-sm text-gold/60 hover:text-gold transition-colors"
            >
              ← Voltar
            </button>
          </div>

          {error && (
            <div className="bg-red-500/10 border border-red-500/20 text-red-400 px-4 py-3 rounded-lg mb-4">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm text-gray-400 mb-1">Nome de exibição</label>
              <input
                type="text"
                required
                className="w-full px-4 py-2 bg-dark/50 border border-gold/20 rounded-lg text-white focus:border-gold focus:outline-none transition-colors"
                placeholder={formData.userType === 'acompanhante' ? 'Seu nome artístico' : 'Seu nome'}
                value={formData.displayName}
                onChange={(e) => setFormData({ ...formData, displayName: e.target.value })}
              />
            </div>

            {formData.userType === 'acompanhante' && (
              <div>
                <label className="block text-sm text-gray-400 mb-2">Sou:</label>
                <div className="grid grid-cols-2 gap-2">
                  {categories.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setFormData({ ...formData, category: cat.id })}
                      className={`p-3 rounded-lg border-2 transition-all duration-300 ${
                        formData.category === cat.id
                          ? 'border-gold bg-gold/20 text-gold'
                          : 'border-gold/20 bg-dark/30 text-gray-400 hover:border-gold/50 hover:text-white'
                      }`}
                    >
                      <div className="text-2xl">{cat.icon}</div>
                      <span className="text-sm">{cat.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div>
              <label className="block text-sm text-gray-400 mb-1">Email</label>
              <input
                type="email"
                required
                className="w-full px-4 py-2 bg-dark/50 border border-gold/20 rounded-lg text-white focus:border-gold focus:outline-none transition-colors"
                placeholder="seu@email.com"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              />
            </div>

            <div>
              <label className="block text-sm text-gray-400 mb-1">Senha</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  className="w-full px-4 py-2 bg-dark/50 border border-gold/20 rounded-lg text-white focus:border-gold focus:outline-none transition-colors pr-10"
                  placeholder="•••••••• (mínimo 6 caracteres)"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gold transition-colors"
                >
                  {showPassword ? <FiEyeOff size={18} /> : <FiEye size={18} />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-sm text-gray-400 mb-1">Confirmar Senha</label>
              <div className="relative">
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  required
                  className="w-full px-4 py-2 bg-dark/50 border border-gold/20 rounded-lg text-white focus:border-gold focus:outline-none transition-colors pr-10"
                  placeholder="••••••••"
                  value={formData.confirmPassword}
                  onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gold transition-colors"
                >
                  {showConfirmPassword ? <FiEyeOff size={18} /> : <FiEye size={18} />}
                </button>
              </div>
            </div>

            {formData.userType === 'acompanhante' && (
              <>
                <div>
                  <label className="block text-sm text-gray-400 mb-1">WhatsApp</label>
                  <input
                    type="tel"
                    className="w-full px-4 py-2 bg-dark/50 border border-gold/20 rounded-lg text-white focus:border-gold focus:outline-none transition-colors"
                    placeholder="(11) 99999-9999"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm text-gray-400 mb-1">Estado</label>
                    <select
                      className="w-full px-4 py-2 bg-dark/50 border border-gold/20 rounded-lg text-white focus:border-gold focus:outline-none transition-colors appearance-none"
                      value={formData.state || ''}
                      onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                    >
                      <option value="">Selecione</option>
                      {estadosBrasileiros.map((uf) => (
                        <option key={uf.value} value={uf.value}>
                          {uf.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm text-gray-400 mb-1">Cidade</label>
                    <input
                      type="text"
                      className="w-full px-4 py-2 bg-dark/50 border border-gold/20 rounded-lg text-white focus:border-gold focus:outline-none transition-colors"
                      placeholder="Sua cidade"
                      value={formData.city}
                      onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm text-gray-400 mb-1">Idade</label>
                  <input
                    type="number"
                    className="w-full px-4 py-2 bg-dark/50 border border-gold/20 rounded-lg text-white focus:border-gold focus:outline-none transition-colors"
                    placeholder="25"
                    value={formData.age || ''}
                    onChange={(e) => setFormData({ ...formData, age: e.target.value })}
                    min="18"
                    max="120"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm text-gray-400 mb-2">
                    Fotos do perfil (até 6)
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handlePhotoChange}
                    disabled={photos.length >= 6}
                    className="w-full px-4 py-2 bg-dark/50 border border-gold/20 rounded-lg text-white focus:border-gold focus:outline-none transition-colors file:mr-3 file:py-1 file:px-3 file:rounded file:border-0 file:bg-gold/20 file:text-gold text-sm"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    A primeira foto será a capa.
                  </p>
                  {photoPreviews.length > 0 && (
                    <div className="grid grid-cols-3 gap-2 mt-3">
                      {photoPreviews.map((src, idx) => (
                        <div key={idx} className="relative group">
                          <img src={src} alt={`Foto ${idx + 1}`} className="w-full h-24 object-cover rounded-lg border border-gold/20" />
                          <button
                            type="button"
                            onClick={() => removePhoto(idx)}
                            className="absolute top-1 right-1 bg-red-500/80 text-white rounded-full w-6 h-6 text-xs flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            ✕
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm text-gray-400 mb-1">Preço Mín. (R$)</label>
                    <input
                      type="number"
                      className="w-full px-4 py-2 bg-dark/50 border border-gold/20 rounded-lg text-white focus:border-gold focus:outline-none transition-colors"
                      placeholder="300"
                      value={formData.rateMin || ''}
                      onChange={(e) => setFormData({ ...formData, rateMin: parseFloat(e.target.value) || 0 })}
                      min="0"
                      step="50"
                    />
                  </div>
                  <div>
                    <label className="block text-sm text-gray-400 mb-1">Preço Máx. (R$)</label>
                    <input
                      type="number"
                      className="w-full px-4 py-2 bg-dark/50 border border-gold/20 rounded-lg text-white focus:border-gold focus:outline-none transition-colors"
                      placeholder="600"
                      value={formData.rateMax || ''}
                      onChange={(e) => setFormData({ ...formData, rateMax: parseFloat(e.target.value) || 0 })}
                      min="0"
                      step="50"
                    />
                  </div>
                </div>
              </>
            )}

            {formData.userType === 'cliente' && (
              <>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm text-gray-400 mb-1">Estado</label>
                    <select
                      className="w-full px-4 py-2 bg-dark/50 border border-gold/20 rounded-lg text-white focus:border-gold focus:outline-none transition-colors appearance-none"
                      value={formData.state || ''}
                      onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                    >
                      <option value="">Selecione</option>
                      {estadosBrasileiros.map((uf) => (
                        <option key={uf.value} value={uf.value}>
                          {uf.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm text-gray-400 mb-1">Cidade</label>
                    <input
                      type="text"
                      className="w-full px-4 py-2 bg-dark/50 border border-gold/20 rounded-lg text-white focus:border-gold focus:outline-none transition-colors"
                      placeholder="Sua cidade"
                      value={formData.city}
                      onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm text-gray-400 mb-1">Idade</label>
                  <input
                    type="number"
                    className="w-full px-4 py-2 bg-dark/50 border border-gold/20 rounded-lg text-white focus:border-gold focus:outline-none transition-colors"
                    placeholder="25"
                    value={formData.age || ''}
                    onChange={(e) => setFormData({ ...formData, age: e.target.value })}
                    min="18"
                    max="120"
                    required
                  />
                </div>
              </>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full btn-gold py-3 text-lg font-semibold disabled:opacity-50"
            >
              {loading ? 'Criando conta...' : 'Criar Conta'}
            </button>
          </form>

          <p className="text-center text-gray-400 text-sm mt-4">
            Já tem uma conta?{' '}
            <Link href="/login" className="text-gold hover:underline">Faça login</Link>
          </p>
        </div>
      </div>
      <Footer />
    </div>
  )
}