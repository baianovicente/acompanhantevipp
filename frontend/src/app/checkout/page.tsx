'use client'

import { useState, useEffect, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { 
  FiClock, FiCheck, FiAlertCircle, FiArrowLeft,
  FiCopy, FiRefreshCw, FiCreditCard, FiDollarSign,
  FiSmartphone, FiExternalLink
} from 'react-icons/fi'
import { FaBitcoin } from 'react-icons/fa'
import Header from '@/components/common/Header'
import Footer from '@/components/common/Footer'
import { QRCodeSVG } from 'qrcode.react'
import { API_BASE_URL } from '@/lib/config'

interface Plan {
  id: string
  name: string
  price: number
  days: number
  features: string[]
  popular?: boolean
}

const plans: Plan[] = [
  {
    id: 'basic',
    name: 'Básico',
    price: 0,
    days: 0,
    features: ['Perfil visível', '5 fotos', 'Sem WhatsApp', 'Sem destaque']
  },
  {
    id: 'essential',
    name: 'Essencial',
    price: 19.90,
    days: 30,
    features: ['Perfil visível', '10 fotos', 'WhatsApp liberado', 'Verificado'],
    popular: true
  },
  {
    id: 'premium',
    name: 'Premium',
    price: 89.90,
    days: 30,
    features: ['Perfil visível', '20 fotos', 'WhatsApp liberado', 'Verificado', 'Destaque'],
    popular: true
  },
  {
    id: 'vip',
    name: 'VIP',
    price: 199.90,
    days: 30,
    features: ['Perfil visível', 'Fotos ilimitadas', 'WhatsApp liberado', 'Verificado', 'Destaque VIP']
  }
]

interface PaymentData {
  id: string
  payment_id: string
  status: string
  price_amount: number
  price_currency: string
  pay_amount: number
  pay_currency: string
  pay_address: string
  payin_extra_id: string | null
  expires_at: string
  created_at: string
  invoice_url?: string
  qr_code?: string
  pix_payload?: string
}

type PaymentMethod = 'pix' | 'card' | 'crypto'

function CheckoutContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [selectedPlan, setSelectedPlan] = useState<Plan | null>(null)
  const [paymentData, setPaymentData] = useState<PaymentData | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)
  const [timeLeft, setTimeLeft] = useState(0)
  const [checkingStatus, setCheckingStatus] = useState(false)
  const [paymentConfirmed, setPaymentConfirmed] = useState(false)
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('pix')
  const [showPaymentOptions, setShowPaymentOptions] = useState(true)
  const [redirecting, setRedirecting] = useState(false)
  const [isLoggedIn, setIsLoggedIn] = useState(false)
  const [authChecked, setAuthChecked] = useState(false)

  const API_URL = API_BASE_URL

  useEffect(() => {
    let token = null
    token = localStorage.getItem('userToken')
    if (!token) {
      token = localStorage.getItem('adminToken')
    }
    if (!token) {
      token = localStorage.getItem('token')
    }
    
    if (!token) {
      const planId = searchParams.get('plan')
      const redirectUrl = planId ? `/login?redirect=/checkout?plan=${planId}` : '/login?redirect=/checkout'
      router.push(redirectUrl)
      return
    }
    
    localStorage.setItem('token', token)
    setIsLoggedIn(true)
    setAuthChecked(true)
  }, [router, searchParams])

  useEffect(() => {
    if (!authChecked) return
    
    const planId = searchParams.get('plan')
    
    if (planId) {
      const plan = plans.find(p => p.id === planId)
      if (plan) {
        setSelectedPlan(plan)
        if (plan.price > 0) {
          setShowPaymentOptions(true)
        } else {
          alert('Plano gratuito! Seu plano foi ativado com sucesso.')
          router.push('/dashboard')
        }
      } else {
        setError('Plano não encontrado')
      }
    } else {
      router.push('/dashboard/subscription')
    }
  }, [searchParams, router, authChecked])

  useEffect(() => {
    if (paymentData?.expires_at) {
      const updateTimer = () => {
        const now = new Date()
        const expires = new Date(paymentData.expires_at)
        const diff = Math.floor((expires.getTime() - now.getTime()) / 1000)
        setTimeLeft(Math.max(0, diff))
      }

      updateTimer()
      const interval = setInterval(updateTimer, 1000)
      return () => clearInterval(interval)
    }
  }, [paymentData])

  useEffect(() => {
    if (paymentData && !paymentConfirmed && paymentMethod !== 'card') {
      const interval = setInterval(() => {
        checkPaymentStatus()
      }, 10000)

      return () => clearInterval(interval)
    }
  }, [paymentData, paymentConfirmed, paymentMethod])

  useEffect(() => {
    if (paymentData?.invoice_url && paymentMethod === 'card' && !redirecting) {
      setRedirecting(true)
      window.location.href = paymentData.invoice_url
    }
  }, [paymentData, paymentMethod, redirecting])

  const getPayCurrency = (method: PaymentMethod): string => {
    switch (method) {
      case 'pix':
        return 'BRL'
      case 'card':
        return 'BRL'
      case 'crypto':
      default:
        return 'BTC'
    }
  }

  const createPayment = async (plan: Plan, method: PaymentMethod) => {
    try {
      setLoading(true)
      setError('')
      setShowPaymentOptions(false)

      let token = localStorage.getItem('userToken') || 
                  localStorage.getItem('adminToken') || 
                  localStorage.getItem('token')
      
      if (!token) {
        alert('Faça login para continuar')
        router.push('/login?redirect=/checkout')
        return
      }

      const payCurrency = getPayCurrency(method)

      const requestBody = {
        priceAmount: plan.price,
        priceCurrency: 'BRL',
        payCurrency: payCurrency,
        planType: plan.id,
        planDays: plan.days,
        description: `Plano ${plan.name} - ${plan.days} dias`,
        successUrl: `${window.location.origin}/payment/success`,
        cancelUrl: `${window.location.origin}/payment/cancel`,
        paymentMethod: method
      }

      const response = await fetch(`${API_URL}/payments/create`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(requestBody)
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Erro ao criar pagamento')
      }

      const data = await response.json()
      
      if (data.payment) {
        setPaymentData(data.payment)
        setPaymentMethod(method)
      } else {
        setError('Dados de pagamento não encontrados')
      }
      
    } catch (error: any) {
      console.error('❌ [CHECKOUT] Erro ao criar pagamento:', error)
      setError(error.message || 'Erro ao criar pagamento')
      setShowPaymentOptions(true)
    } finally {
      setLoading(false)
    }
  }

  const checkPaymentStatus = async () => {
    if (!paymentData || paymentConfirmed) return

    try {
      setCheckingStatus(true)
      let token = localStorage.getItem('userToken') || 
                  localStorage.getItem('adminToken') || 
                  localStorage.getItem('token')
      
      const response = await fetch(`${API_URL}/payments/status/${paymentData.id}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      })

      if (response.ok) {
        const data = await response.json()
        
        if (data.payment?.status === 'finished') {
          setPaymentConfirmed(true)
          setTimeout(() => {
            router.push('/payment/success')
          }, 2000)
        }
      }
    } catch (error) {
      console.error('❌ [CHECKOUT] Erro ao verificar status:', error)
    } finally {
      setCheckingStatus(false)
    }
  }

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 3000)
  }

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value)
  }

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
  }

  const handleMethodSelect = (method: PaymentMethod) => {
    if (selectedPlan) {
      createPayment(selectedPlan, method)
    }
  }

  const paymentMethods = [
    {
      id: 'pix',
      name: 'PIX',
      icon: <FiSmartphone size={24} />,
      description: 'Pagamento instantâneo via PIX',
      color: 'bg-green-500/10 border-green-500/30 text-green-400'
    },
    {
      id: 'card',
      name: 'Cartão de Crédito',
      icon: <FiCreditCard size={24} />,
      description: 'Pague com cartão de crédito (NOWPayments)',
      color: 'bg-blue-500/10 border-blue-500/30 text-blue-400'
    },
    {
      id: 'crypto',
      name: 'Criptomoedas',
      icon: <FaBitcoin size={24} />,
      description: 'Bitcoin, Ethereum, USDT e mais',
      color: 'bg-gold/10 border-gold/30 text-gold'
    }
  ]

  if (!authChecked) {
    return (
      <div className="min-h-screen bg-dark">
        <Header />
        <div className="flex items-center justify-center h-[70vh]">
          <div className="text-center">
            <div className="w-12 h-12 border-4 border-gold border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <p className="text-gold text-xl">Verificando autenticação...</p>
          </div>
        </div>
        <Footer />
      </div>
    )
  }

  if (!isLoggedIn) {
    return null
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-dark">
        <Header />
        <div className="flex items-center justify-center h-[70vh]">
          <div className="text-center">
            <div className="w-12 h-12 border-4 border-gold border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <p className="text-gold text-xl">Criando pagamento...</p>
            <p className="text-gray-500 text-sm mt-2">Aguarde um momento</p>
          </div>
        </div>
        <Footer />
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen bg-dark">
        <Header />
        <div className="flex items-center justify-center h-[70vh] px-4">
          <div className="glass-effect rounded-2xl p-8 max-w-md w-full text-center border border-red-500/20">
            <FiAlertCircle className="text-red-500 text-5xl mx-auto mb-4" />
            <h2 className="text-xl text-white font-bold mb-2">Ops! Algo deu errado</h2>
            <p className="text-gray-400 mb-6">{error}</p>
            <button
              onClick={() => router.push('/dashboard/subscription')}
              className="w-full py-3 px-6 bg-gold text-dark font-bold rounded-lg hover:bg-gold-light transition-colors"
            >
              Voltar para Planos
            </button>
          </div>
        </div>
        <Footer />
      </div>
    )
  }

  if (redirecting) {
    return (
      <div className="min-h-screen bg-dark">
        <Header />
        <div className="flex items-center justify-center h-[70vh] px-4">
          <div className="glass-effect rounded-2xl p-8 max-w-md w-full text-center border border-gold/20">
            <div className="text-6xl mb-4">🔄</div>
            <h2 className="text-2xl font-display gold-text font-bold mb-2">
              Redirecionando para pagamento seguro...
            </h2>
            <p className="text-gray-400 mb-4">
              Você será redirecionado para a página segura da NOWPayments para inserir os dados do seu cartão.
            </p>
            <div className="flex items-center justify-center space-x-2 text-sm text-gray-500">
              <FiClock size={14} />
              <span>Aguarde um momento</span>
            </div>
            {paymentData?.invoice_url && (
              <a
                href={paymentData.invoice_url}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-6 inline-flex items-center space-x-2 text-gold hover:text-gold-light transition-colors"
              >
                <FiExternalLink size={16} />
                <span>Ir agora</span>
              </a>
            )}
          </div>
        </div>
        <Footer />
      </div>
    )
  }

  if (showPaymentOptions && selectedPlan) {
    return (
      <div className="min-h-screen bg-dark">
        <Header />
        <div className="py-12 px-4">
          <div className="max-w-4xl mx-auto">
            <button
              onClick={() => router.push('/dashboard/subscription')}
              className="flex items-center space-x-2 text-gray-400 hover:text-white mb-6 transition-colors"
            >
              <FiArrowLeft size={20} />
              <span>Voltar para Planos</span>
            </button>

            <div className="glass-effect rounded-2xl p-8 border border-gold/20">
              <div className="text-center mb-8">
                <h1 className="text-3xl font-display gold-text font-bold">
                  Escolha a Forma de Pagamento
                </h1>
                <p className="text-gray-400 mt-2">
                  Plano <span className="text-white font-bold">{selectedPlan.name}</span> - {formatCurrency(selectedPlan.price)}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {paymentMethods.map((method) => (
                  <button
                    key={method.id}
                    onClick={() => handleMethodSelect(method.id as PaymentMethod)}
                    className={`p-6 rounded-xl border-2 transition-all hover:scale-105 ${
                      paymentMethod === method.id
                        ? 'border-gold bg-gold/10'
                        : 'border-gray-700 hover:border-gold/50 bg-dark-light'
                    }`}
                  >
                    <div className="flex flex-col items-center text-center space-y-3">
                      <div className={`p-4 rounded-full ${method.color}`}>
                        {method.icon}
                      </div>
                      <h3 className="text-lg font-semibold text-white">{method.name}</h3>
                      <p className="text-sm text-gray-400">{method.description}</p>
                      {paymentMethod === method.id && (
                        <div className="w-full h-1 bg-gold rounded-full mt-2" />
                      )}
                    </div>
                  </button>
                ))}
              </div>

              <div className="mt-8 p-4 bg-yellow-500/10 border border-yellow-500/20 rounded-xl">
                <div className="flex items-start space-x-3">
                  <FiAlertCircle className="text-yellow-500 mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="text-sm text-yellow-400 font-medium">Pagamento Seguro</p>
                    <p className="text-sm text-gray-400">
                      Todos os pagamentos são processados pela NOWPayments, garantindo segurança e confiabilidade.
                      Para cartão de crédito, você será redirecionado para a página segura da NOWPayments onde poderá inserir os dados do seu cartão com total segurança.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
        <Footer />
      </div>
    )
  }

  if (paymentData) {
    const isPix = paymentMethod === 'pix'
    const isCrypto = paymentMethod === 'crypto'
    
    if (paymentMethod === 'card') {
      return (
        <div className="min-h-screen bg-dark">
          <Header />
          <div className="py-12 px-4">
            <div className="max-w-4xl mx-auto">
              <button
                onClick={() => {
                  setPaymentData(null)
                  setShowPaymentOptions(true)
                }}
                className="flex items-center space-x-2 text-gray-400 hover:text-white mb-6 transition-colors"
              >
                <FiArrowLeft size={20} />
                <span>Voltar para formas de pagamento</span>
              </button>

              <div className="glass-effect rounded-2xl p-8 border border-gold/20 text-center">
                <div className="text-6xl mb-4">💳</div>
                <h1 className="text-3xl font-display gold-text font-bold mb-4">
                  Pagamento com Cartão de Crédito
                </h1>
                <p className="text-gray-400 mb-6">
                  Você será redirecionado para a página segura da NOWPayments para inserir os dados do seu cartão.
                </p>
                
                <div className="bg-dark-light rounded-xl p-6 border border-gold/10 max-w-md mx-auto mb-6">
                  <div className="space-y-3 text-left">
                    <div className="flex justify-between">
                      <span className="text-gray-400">Plano</span>
                      <span className="text-white font-medium">{selectedPlan?.name}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-400">Valor</span>
                      <span className="text-gold font-bold">{formatCurrency(paymentData.price_amount)}</span>
                    </div>
                    <div className="flex justify-between border-t border-gold/10 pt-3">
                      <span className="text-gray-400">Método</span>
                      <span className="text-white">Cartão de Crédito</span>
                    </div>
                  </div>
                </div>

                {paymentData.invoice_url ? (
                  <a
                    href={paymentData.invoice_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center space-x-3 px-8 py-4 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl transition-colors text-lg"
                  >
                    <FiCreditCard size={24} />
                    <span>Inserir dados do cartão</span>
                    <FiExternalLink size={20} />
                  </a>
                ) : (
                  <p className="text-yellow-400">Aguardando URL de pagamento...</p>
                )}

                <div className="mt-6 p-4 bg-yellow-500/10 border border-yellow-500/20 rounded-xl">
                  <div className="flex items-start space-x-3">
                    <FiAlertCircle className="text-yellow-500 mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="text-sm text-yellow-400 font-medium">🔒 Ambiente Seguro</p>
                      <p className="text-sm text-gray-400">
                        Seus dados de cartão são processados diretamente pela NOWPayments, 
                        garantindo total segurança e proteção contra fraudes.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <Footer />
        </div>
      )
    }

    if (isPix) {
      // ✅ PEGAR O QR CODE CORRETO (qr_code ou pix_payload)
      const qrCodeValue = paymentData.qr_code || paymentData.pix_payload || paymentData.pay_address
      
      return (
        <div className="min-h-screen bg-dark">
          <Header />
          <div className="py-12 px-4">
            <div className="max-w-4xl mx-auto">
              <button
                onClick={() => {
                  setPaymentData(null)
                  setShowPaymentOptions(true)
                }}
                className="flex items-center space-x-2 text-gray-400 hover:text-white mb-6 transition-colors"
              >
                <FiArrowLeft size={20} />
                <span>Voltar para formas de pagamento</span>
              </button>

              <div className="glass-effect rounded-2xl p-8 border border-gold/20">
                <div className="text-center mb-8">
                  <h1 className="text-3xl font-display gold-text font-bold">
                    Pague com PIX
                  </h1>
                  <p className="text-gray-400 mt-2">
                    Escaneie o QR Code ou copie o código PIX
                  </p>
                  {paymentConfirmed && (
                    <div className="mt-4 p-3 bg-green-500/20 border border-green-500/30 rounded-lg">
                      <p className="text-green-400 font-medium">✅ Pagamento confirmado! Redirecionando...</p>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="flex flex-col items-center bg-dark-light rounded-xl p-6 border border-gold/10">
                    {qrCodeValue ? (
                      <>
                        <div className="bg-white p-4 rounded-xl mb-4">
                          <QRCodeSVG
                            value={qrCodeValue}
                            size={200}
                            level="H"
                            includeMargin
                          />
                        </div>
                        <div className="w-full">
                          <p className="text-sm text-gray-400 mb-1">Código PIX (copia e cola)</p>
                          <div className="flex items-center space-x-2 bg-dark rounded-lg p-3">
                            <code className="flex-1 text-xs text-gold break-all font-mono">
                              {qrCodeValue}
                            </code>
                            <button
                              onClick={() => copyToClipboard(qrCodeValue)}
                              className="p-2 hover:bg-gold/10 rounded-lg transition-colors"
                              title="Copiar"
                            >
                              {copied ? <FiCheck className="text-green-400" /> : <FiCopy className="text-gray-400 hover:text-gold" />}
                            </button>
                          </div>
                        </div>
                      </>
                    ) : (
                      <div className="w-[200px] h-[200px] flex items-center justify-center bg-gray-800 rounded">
                        <p className="text-gray-500 text-sm">Aguardando código PIX...</p>
                      </div>
                    )}
                  </div>

                  <div className="space-y-6">
                    <div className="bg-dark-light rounded-xl p-6 border border-gold/10">
                      <h3 className="text-lg font-semibold text-white mb-4">Detalhes do Plano</h3>
                      <div className="space-y-3">
                        <div className="flex justify-between">
                          <span className="text-gray-400">Plano</span>
                          <span className="text-white font-medium">{selectedPlan?.name}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-400">Valor</span>
                          <span className="text-gold font-bold">{formatCurrency(paymentData.price_amount)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-400">Método</span>
                          <span className="text-white">PIX</span>
                        </div>
                      </div>
                    </div>

                    <div className="bg-dark-light rounded-xl p-6 border border-gold/10">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm text-gray-400">Tempo restante</p>
                          <p className={`text-2xl font-bold font-mono ${
                            timeLeft < 60 ? 'text-red-400' : 'text-gold'
                          }`}>
                            {formatTime(timeLeft)}
                          </p>
                        </div>
                        <div className="p-3 rounded-full bg-gold/10 text-gold">
                          <FiClock size={24} />
                        </div>
                      </div>
                    </div>

                    <div className="bg-dark-light rounded-xl p-6 border border-gold/10">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <div className={`w-3 h-3 rounded-full ${
                            paymentConfirmed ? 'bg-green-500' :
                            paymentData.status === 'finished' ? 'bg-green-500' : 
                            paymentData.status === 'waiting' ? 'bg-yellow-500' : 
                            'bg-blue-500'
                          }`} />
                          <span className="text-white">
                            {paymentConfirmed ? '✅ Pagamento Confirmado' :
                             paymentData.status === 'waiting' ? '⏳ Aguardando pagamento' : 
                             paymentData.status === 'finished' ? '✅ Pago' : 
                             `Status: ${paymentData.status}`}
                          </span>
                        </div>
                        <button
                          onClick={checkPaymentStatus}
                          disabled={checkingStatus || paymentConfirmed}
                          className="text-sm text-gold hover:text-gold-light transition-colors flex items-center space-x-1 disabled:opacity-50"
                        >
                          <FiRefreshCw size={14} className={checkingStatus ? 'animate-spin' : ''} />
                          <span>{checkingStatus ? 'Verificando...' : 'Verificar'}</span>
                        </button>
                      </div>
                    </div>

                    <div className="p-4 bg-yellow-500/10 border border-yellow-500/20 rounded-xl">
                      <div className="flex items-start space-x-3">
                        <FiAlertCircle className="text-yellow-500 mt-0.5 flex-shrink-0" />
                        <div>
                          <p className="text-sm text-yellow-400 font-medium">Importante</p>
                          <p className="text-sm text-gray-400">
                            Escaneie o QR Code ou copie o código PIX para pagar. 
                            O sistema ativará seu plano automaticamente após a confirmação.
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <Footer />
        </div>
      )
    }

    if (isCrypto) {
      return (
        <div className="min-h-screen bg-dark">
          <Header />
          <div className="py-12 px-4">
            <div className="max-w-4xl mx-auto">
              <button
                onClick={() => {
                  setPaymentData(null)
                  setShowPaymentOptions(true)
                }}
                className="flex items-center space-x-2 text-gray-400 hover:text-white mb-6 transition-colors"
              >
                <FiArrowLeft size={20} />
                <span>Voltar para formas de pagamento</span>
              </button>

              <div className="glass-effect rounded-2xl p-8 border border-gold/20">
                <div className="text-center mb-8">
                  <h1 className="text-3xl font-display gold-text font-bold">
                    Pague com Criptomoedas
                  </h1>
                  <p className="text-gray-400 mt-2">
                    Escaneie o QR Code ou copie o endereço
                  </p>
                  {paymentConfirmed && (
                    <div className="mt-4 p-3 bg-green-500/20 border border-green-500/30 rounded-lg">
                      <p className="text-green-400 font-medium">✅ Pagamento confirmado! Redirecionando...</p>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="flex flex-col items-center bg-dark-light rounded-xl p-6 border border-gold/10">
                    {paymentData.pay_address ? (
                      <>
                        <div className="bg-white p-4 rounded-xl mb-4">
                          <QRCodeSVG
                            value={paymentData.pay_address}
                            size={200}
                            level="H"
                            includeMargin
                          />
                        </div>
                        <div className="w-full">
                          <p className="text-sm text-gray-400 mb-1">Endereço</p>
                          <div className="flex items-center space-x-2 bg-dark rounded-lg p-3">
                            <code className="flex-1 text-xs text-gold break-all font-mono">
                              {paymentData.pay_address}
                            </code>
                            <button
                              onClick={() => copyToClipboard(paymentData.pay_address)}
                              className="p-2 hover:bg-gold/10 rounded-lg transition-colors"
                              title="Copiar"
                            >
                              {copied ? <FiCheck className="text-green-400" /> : <FiCopy className="text-gray-400 hover:text-gold" />}
                            </button>
                          </div>
                        </div>
                        {paymentData.payin_extra_id && (
                          <div className="w-full mt-3">
                            <p className="text-sm text-gray-400 mb-1">Memo / Extra ID</p>
                            <div className="bg-dark rounded-lg p-3">
                              <code className="text-xs text-white font-mono">
                                {paymentData.payin_extra_id}
                              </code>
                            </div>
                          </div>
                        )}
                      </>
                    ) : (
                      <div className="w-[200px] h-[200px] flex items-center justify-center bg-gray-800 rounded">
                        <p className="text-gray-500 text-sm">Aguardando endereço...</p>
                      </div>
                    )}
                  </div>

                  <div className="space-y-6">
                    <div className="bg-dark-light rounded-xl p-6 border border-gold/10">
                      <h3 className="text-lg font-semibold text-white mb-4">Detalhes do Plano</h3>
                      <div className="space-y-3">
                        <div className="flex justify-between">
                          <span className="text-gray-400">Plano</span>
                          <span className="text-white font-medium">{selectedPlan?.name}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-400">Valor em BRL</span>
                          <span className="text-gold font-bold">{formatCurrency(paymentData.price_amount)}</span>
                        </div>
                        <div className="flex justify-between border-t border-gold/10 pt-3">
                          <span className="text-gray-400">Enviar</span>
                          <span className="text-white font-mono">
                            {paymentData.pay_amount} {paymentData.pay_currency}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="bg-dark-light rounded-xl p-6 border border-gold/10">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm text-gray-400">Tempo restante</p>
                          <p className={`text-2xl font-bold font-mono ${
                            timeLeft < 60 ? 'text-red-400' : 'text-gold'
                          }`}>
                            {formatTime(timeLeft)}
                          </p>
                        </div>
                        <div className="p-3 rounded-full bg-gold/10 text-gold">
                          <FiClock size={24} />
                        </div>
                      </div>
                    </div>

                    <div className="bg-dark-light rounded-xl p-6 border border-gold/10">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <div className={`w-3 h-3 rounded-full ${
                            paymentConfirmed ? 'bg-green-500' :
                            paymentData.status === 'finished' ? 'bg-green-500' : 
                            paymentData.status === 'waiting' ? 'bg-yellow-500' : 
                            'bg-blue-500'
                          }`} />
                          <span className="text-white">
                            {paymentConfirmed ? '✅ Pagamento Confirmado' :
                             paymentData.status === 'waiting' ? '⏳ Aguardando pagamento' : 
                             paymentData.status === 'finished' ? '✅ Pago' : 
                             `Status: ${paymentData.status}`}
                          </span>
                        </div>
                        <button
                          onClick={checkPaymentStatus}
                          disabled={checkingStatus || paymentConfirmed}
                          className="text-sm text-gold hover:text-gold-light transition-colors flex items-center space-x-1 disabled:opacity-50"
                        >
                          <FiRefreshCw size={14} className={checkingStatus ? 'animate-spin' : ''} />
                          <span>{checkingStatus ? 'Verificando...' : 'Verificar'}</span>
                        </button>
                      </div>
                    </div>

                    <div className="p-4 bg-yellow-500/10 border border-yellow-500/20 rounded-xl">
                      <div className="flex items-start space-x-3">
                        <FiAlertCircle className="text-yellow-500 mt-0.5 flex-shrink-0" />
                        <div>
                          <p className="text-sm text-yellow-400 font-medium">Importante</p>
                          <p className="text-sm text-gray-400">
                            Envie o valor exato para o endereço acima. 
                            O sistema ativará seu plano automaticamente após a confirmação.
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <Footer />
        </div>
      )
    }
  }

  return null
}

export default function CheckoutPage() {
  return (
    <div className="min-h-screen bg-dark">
      <Header />
      <div className="py-12 px-4">
        <div className="max-w-4xl mx-auto">
          <Suspense fallback={
            <div className="flex items-center justify-center h-[70vh]">
              <div className="text-center">
                <div className="w-12 h-12 border-4 border-gold border-t-transparent rounded-full animate-spin mx-auto mb-4" />
                <p className="text-gold text-xl">Carregando checkout...</p>
                <p className="text-gray-500 text-sm mt-2">Aguarde um momento</p>
              </div>
            </div>
          }>
            <CheckoutContent />
          </Suspense>
        </div>
      </div>
      <Footer />
    </div>
  )
}