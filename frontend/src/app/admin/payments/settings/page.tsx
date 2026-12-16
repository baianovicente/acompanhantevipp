'use client'

import { useState, useEffect } from 'react'
import { 
  FiSettings, FiSave, FiCheck, FiX, FiAlertCircle,
  FiCreditCard, FiDollarSign, FiClock, FiShield,
  FiKey, FiMail, FiLock, FiGlobe, FiEye, FiEyeOff,
  FiRefreshCw, FiPlus, FiTrash2
} from 'react-icons/fi'

export default function PaymentSettingsPage() {
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  
  const [showApiKey, setShowApiKey] = useState(false)
  const [showIpnSecret, setShowIpnSecret] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  
  const [settings, setSettings] = useState({
    apiKey: '',
    ipnSecret: '',
    email: '',
    password: '',
    apiUrl: 'https://api.nowpayments.io/v1',
    testMode: true,
    gateway: 'nowpayments',
    currency: 'BRL',
    cryptoCurrencies: ['USDT', 'BTC', 'ETH', 'USDC'],
    minPayment: 10,
    maxPayment: 5000,
    autoActivate: true,
    paymentExpiry: 30,
    webhookUrl: ''
  })

  const [newCurrency, setNewCurrency] = useState('')
  
  // ✅ CORRIGIDO: URL sem /api no final
  const API_URL = process.env.NEXT_PUBLIC_API_URL || 'https://acompanhantevipp.com/api'

  useEffect(() => {
    loadSettings()
  }, [])

  // ✅ CORRIGIDO: Adicionar /api/ na URL
  const loadSettings = async () => {
    try {
      setLoading(true)
      setError('')
      
      const token = localStorage.getItem('adminToken')
      if (!token) {
        setError('Token não encontrado. Faça login novamente.')
        return
      }


      const response = await fetch(`${API_URL}/api/admin/payments/settings`, {
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      })


      if (response.ok) {
        const data = await response.json()
        if (data.settings) {
          setSettings({
            ...settings,
            ...data.settings,
            password: data.settings.password ? '••••••••' : ''
          })
        }
      } else if (response.status === 401) {
        setError('Sessão expirada. Faça login novamente.')
        localStorage.removeItem('adminToken')
        localStorage.removeItem('adminUser')
        window.location.href = '/admin/login'
      } else {
        const errorData = await response.json()
        setError(errorData.error || 'Erro ao carregar configurações')
      }
    } catch (error) {
      console.error('Erro ao carregar configurações:', error)
      setError('Erro ao carregar configurações')
    } finally {
      setLoading(false)
    }
  }

  // ✅ CORRIGIDO: Adicionar /api/ na URL
  const handleSave = async () => {
    try {
      setSaving(true)
      setError('')
      setSuccess('')

      const token = localStorage.getItem('adminToken')
      if (!token) {
        setError('Token não encontrado. Faça login novamente.')
        return
      }
      
      const dataToSend: any = { ...settings }
      delete dataToSend.password
      
      if (settings.password && settings.password !== '••••••••') {
        dataToSend.password = settings.password
      }

      const response = await fetch(`${API_URL}/api/admin/payments/settings`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(dataToSend)
      })

      if (response.ok) {
        setSuccess('✅ Configurações salvas com sucesso!')
        setTimeout(() => setSuccess(''), 3000)
        setTimeout(() => loadSettings(), 1000)
      } else if (response.status === 401) {
        setError('Sessão expirada. Faça login novamente.')
        localStorage.removeItem('adminToken')
        localStorage.removeItem('adminUser')
        window.location.href = '/admin/login'
      } else {
        const data = await response.json()
        setError(data.error || 'Erro ao salvar configurações')
      }
    } catch (error) {
      setError('Erro ao salvar configurações')
    } finally {
      setSaving(false)
    }
  }

  const updateSetting = (key: string, value: any) => {
    setSettings({ ...settings, [key]: value })
  }

  const addCurrency = () => {
    if (newCurrency && !settings.cryptoCurrencies.includes(newCurrency.toUpperCase())) {
      setSettings({
        ...settings,
        cryptoCurrencies: [...settings.cryptoCurrencies, newCurrency.toUpperCase()]
      })
      setNewCurrency('')
    }
  }

  const removeCurrency = (currency: string) => {
    setSettings({
      ...settings,
      cryptoCurrencies: settings.cryptoCurrencies.filter(c => c !== currency)
    })
  }

  // ✅ CORRIGIDO: Adicionar /api/ na URL
  const testConnection = async () => {
    try {
      setLoading(true)
      const token = localStorage.getItem('adminToken')
      if (!token) {
        alert('❌ Token não encontrado. Faça login novamente.')
        return
      }
      
      const response = await fetch(`${API_URL}/api/admin/payments/test`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      })
      
      const data = await response.json()
      if (data.success) {
        alert(`✅ Conexão OK!\nMoedas disponíveis: ${data.currencies?.join(', ')}`)
      } else {
        alert(`❌ ${data.error || 'Erro ao testar conexão'}`)
      }
    } catch (error) {
      alert('❌ Erro ao testar conexão')
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gold text-xl">Carregando configurações...</div>
      </div>
    )
  }

  return (
    <div className="max-w-4xl">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6">
        <div>
          <h1 className="text-3xl font-display gold-text font-bold flex items-center space-x-2">
            <FiSettings className="text-gold" />
            <span>Gateways de Pagamento</span>
          </h1>
          <p className="text-gray-400 text-sm mt-1">
            Configure as credenciais do gateway de pagamentos
          </p>
        </div>
        <button
          onClick={handleSave}
          disabled={saving}
          className="btn-gold flex items-center space-x-2 text-sm px-4 py-2.5 mt-4 md:mt-0 disabled:opacity-50"
        >
          <FiSave size={16} />
          <span>{saving ? 'Salvando...' : 'Salvar Configurações'}</span>
        </button>
      </div>

      {error && (
        <div className="bg-red-500/10 border border-red-500/20 text-red-400 px-4 py-3 rounded-lg mb-4 flex items-center space-x-2">
          <FiAlertCircle />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="bg-green-500/10 border border-green-500/20 text-green-400 px-4 py-3 rounded-lg mb-4 flex items-center space-x-2">
          <FiCheck />
          <span>{success}</span>
        </div>
      )}

      <div className="space-y-6">
        <div className="glass-effect rounded-xl p-6 border border-gold/10">
          <h2 className="text-lg font-semibold text-white mb-4 flex items-center space-x-2">
            <FiKey className="text-gold" />
            <span>Credenciais NOWPayments</span>
          </h2>
          <p className="text-sm text-gray-400 mb-4">
            Obtenha suas credenciais no painel da NOWPayments: 
            <a 
              href="https://app.nowpayments.io/" 
              target="_blank" 
              rel="noopener noreferrer"
              className="text-gold hover:underline ml-1"
            >
              app.nowpayments.io
            </a>
          </p>
          
          <div className="space-y-4">
            <div>
              <label className="block text-sm text-gray-400 mb-1">API Key *</label>
              <div className="relative">
                <input
                  type={showApiKey ? 'text' : 'password'}
                  value={settings.apiKey}
                  onChange={(e) => updateSetting('apiKey', e.target.value)}
                  className="w-full input-dark pl-10 pr-10"
                  placeholder="Insira sua API Key"
                />
                <FiKey className="absolute left-3 top-1/2 -translate-y-1/2 text-gold/40" />
                <button
                  type="button"
                  onClick={() => setShowApiKey(!showApiKey)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gold/40 hover:text-gold transition-colors"
                  title={showApiKey ? 'Ocultar' : 'Mostrar'}
                >
                  {showApiKey ? <FiEyeOff size={18} /> : <FiEye size={18} />}
                </button>
              </div>
              <p className="text-xs text-gray-500 mt-1">
                📋 Dashboard → Settings → API Keys
              </p>
            </div>

            <div>
              <label className="block text-sm text-gray-400 mb-1">IPN Secret *</label>
              <div className="relative">
                <input
                  type={showIpnSecret ? 'text' : 'password'}
                  value={settings.ipnSecret}
                  onChange={(e) => updateSetting('ipnSecret', e.target.value)}
                  className="w-full input-dark pl-10 pr-10"
                  placeholder="Insira seu IPN Secret"
                />
                <FiShield className="absolute left-3 top-1/2 -translate-y-1/2 text-gold/40" />
                <button
                  type="button"
                  onClick={() => setShowIpnSecret(!showIpnSecret)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gold/40 hover:text-gold transition-colors"
                  title={showIpnSecret ? 'Ocultar' : 'Mostrar'}
                >
                  {showIpnSecret ? <FiEyeOff size={18} /> : <FiEye size={18} />}
                </button>
              </div>
              <p className="text-xs text-gray-500 mt-1">
                🔒 Dashboard → Settings → Payment Settings → IPN Secret
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-gray-400 mb-1">Email *</label>
                <div className="relative">
                  <input
                    type="email"
                    value={settings.email}
                    onChange={(e) => updateSetting('email', e.target.value)}
                    className="w-full input-dark pl-10"
                    placeholder="seu-email@dominio.com"
                  />
                  <FiMail className="absolute left-3 top-1/2 -translate-y-1/2 text-gold/40" />
                </div>
              </div>
              <div>
                <label className="block text-sm text-gray-400 mb-1">Senha *</label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={settings.password}
                    onChange={(e) => updateSetting('password', e.target.value)}
                    className="w-full input-dark pl-10 pr-10"
                    placeholder={settings.password === '••••••••' ? '••••••••' : 'Insira sua senha'}
                  />
                  <FiLock className="absolute left-3 top-1/2 -translate-y-1/2 text-gold/40" />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gold/40 hover:text-gold transition-colors"
                    title={showPassword ? 'Ocultar' : 'Mostrar'}
                  >
                    {showPassword ? <FiEyeOff size={18} /> : <FiEye size={18} />}
                  </button>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-sm text-gray-400 mb-1">API URL</label>
              <div className="relative">
                <input
                  type="text"
                  value={settings.apiUrl}
                  onChange={(e) => updateSetting('apiUrl', e.target.value)}
                  className="w-full input-dark pl-10"
                  placeholder="https://api.nowpayments.io/v1"
                />
                <FiGlobe className="absolute left-3 top-1/2 -translate-y-1/2 text-gold/40" />
              </div>
              <div className="flex items-center space-x-2 mt-1">
                <button
                  type="button"
                  onClick={() => updateSetting('apiUrl', 'https://api.nowpayments.io/v1')}
                  className="text-xs text-gold/60 hover:text-gold transition-colors"
                >
                  Produção
                </button>
                <span className="text-gray-600">|</span>
                <button
                  type="button"
                  onClick={() => updateSetting('apiUrl', 'https://api-sandbox.nowpayments.io/v1')}
                  className="text-xs text-gold/60 hover:text-gold transition-colors"
                >
                  Sandbox (Teste)
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-gold/10">
              <div>
                <p className="text-white">Modo de Teste</p>
                <p className="text-sm text-gray-400">Usar ambiente sandbox para testes</p>
              </div>
              <button
                type="button"
                onClick={() => updateSetting('testMode', !settings.testMode)}
                className={`relative w-12 h-6 rounded-full transition-colors ${
                  settings.testMode ? 'bg-gold' : 'bg-gray-600'
                }`}
              >
                <div
                  className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-transform ${
                    settings.testMode ? 'translate-x-7' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          </div>
        </div>

        <div className="glass-effect rounded-xl p-6 border border-gold/10">
          <h2 className="text-lg font-semibold text-white mb-4 flex items-center space-x-2">
            <FiDollarSign className="text-gold" />
            <span>Criptomoedas Aceitas</span>
          </h2>
          <div className="flex flex-wrap gap-2 mb-3">
            {settings.cryptoCurrencies.map((currency) => (
              <span
                key={currency}
                className="flex items-center space-x-1 bg-gold/10 text-gold px-3 py-1 rounded-full text-sm"
              >
                <span>{currency}</span>
                <button
                  type="button"
                  onClick={() => removeCurrency(currency)}
                  className="hover:text-red-400 transition-colors"
                >
                  <FiX size={14} />
                </button>
              </span>
            ))}
          </div>
          <div className="flex space-x-2">
            <input
              type="text"
              value={newCurrency}
              onChange={(e) => setNewCurrency(e.target.value.toUpperCase())}
              placeholder="Ex: BTC"
              className="flex-1 input-dark"
            />
            <button
              type="button"
              onClick={addCurrency}
              className="btn-outline-gold px-4 py-2 flex items-center space-x-1"
            >
              <FiPlus size={16} />
              <span>Adicionar</span>
            </button>
          </div>
          <p className="text-xs text-gray-500 mt-2">
            💡 Criptomoedas disponíveis: USDT, BTC, ETH, USDC, BNB, SOL, XRP, DOGE, TRX, ADA
          </p>
        </div>

        <div className="glass-effect rounded-xl p-6 border border-gold/10">
          <h2 className="text-lg font-semibold text-white mb-4 flex items-center space-x-2">
            <FiClock className="text-gold" />
            <span>Configurações Gerais</span>
          </h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-gray-400 mb-1">Gateway</label>
              <select
                value={settings.gateway}
                onChange={(e) => updateSetting('gateway', e.target.value)}
                className="w-full input-dark"
              >
                <option value="nowpayments">NOWPayments</option>
                <option value="mercadopago">Mercado Pago (em breve)</option>
                <option value="stripe">Stripe (em breve)</option>
              </select>
            </div>
            <div>
              <label className="block text-sm text-gray-400 mb-1">Moeda Padrão</label>
              <select
                value={settings.currency}
                onChange={(e) => updateSetting('currency', e.target.value)}
                className="w-full input-dark"
              >
                <option value="BRL">BRL - Real Brasileiro</option>
                <option value="USD">USD - Dólar Americano</option>
                <option value="EUR">EUR - Euro</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
            <div>
              <label className="block text-sm text-gray-400 mb-1">Valor Mínimo (R$)</label>
              <input
                type="number"
                value={settings.minPayment}
                onChange={(e) => updateSetting('minPayment', parseFloat(e.target.value))}
                className="w-full input-dark"
                min={1}
              />
            </div>
            <div>
              <label className="block text-sm text-gray-400 mb-1">Valor Máximo (R$)</label>
              <input
                type="number"
                value={settings.maxPayment}
                onChange={(e) => updateSetting('maxPayment', parseFloat(e.target.value))}
                className="w-full input-dark"
                min={1}
              />
            </div>
            <div>
              <label className="block text-sm text-gray-400 mb-1">Expiração (minutos)</label>
              <input
                type="number"
                value={settings.paymentExpiry}
                onChange={(e) => updateSetting('paymentExpiry', parseInt(e.target.value))}
                className="w-full input-dark"
                min={5}
                max={120}
              />
            </div>
          </div>

          <div className="mt-4">
            <label className="block text-sm text-gray-400 mb-1">Webhook URL</label>
            <input
              type="text"
              value={settings.webhookUrl || `${API_URL}/payments/ipn`}
              onChange={(e) => updateSetting('webhookUrl', e.target.value)}
              className="w-full input-dark"
              placeholder="https://seu-dominio.com/api/payments/ipn"
            />
            <p className="text-xs text-gray-500 mt-1">
              🔗 URL que receberá as notificações de pagamento da NOWPayments
            </p>
          </div>

          <div className="flex items-center justify-between mt-4 pt-4 border-t border-gold/10">
            <div>
              <p className="text-white">Ativação Automática</p>
              <p className="text-sm text-gray-400">Ativar plano automaticamente após pagamento</p>
            </div>
            <button
              type="button"
              onClick={() => updateSetting('autoActivate', !settings.autoActivate)}
              className={`relative w-12 h-6 rounded-full transition-colors ${
                settings.autoActivate ? 'bg-gold' : 'bg-gray-600'
              }`}
            >
              <div
                className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-transform ${
                  settings.autoActivate ? 'translate-x-7' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
        </div>

        <div className="glass-effect rounded-xl p-6 border border-gold/10">
          <h2 className="text-lg font-semibold text-white mb-4 flex items-center space-x-2">
            <FiShield className="text-gold" />
            <span>Status da Conexão</span>
          </h2>
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <div className={`w-3 h-3 rounded-full ${
                settings.apiKey && settings.email && settings.password && settings.password !== '••••••••'
                  ? 'bg-green-500' 
                  : 'bg-red-500'
              }`} />
              <span className="text-sm text-gray-400">
                {settings.apiKey && settings.email && settings.password && settings.password !== '••••••••'
                  ? '✅ Credenciais configuradas' 
                  : '❌ Credenciais incompletas'}
              </span>
            </div>
            <button
              type="button"
              onClick={loadSettings}
              className="text-xs text-gold/60 hover:text-gold transition-colors flex items-center space-x-1"
            >
              <FiRefreshCw size={12} />
              <span>Atualizar</span>
            </button>
          </div>
          <button
            type="button"
            onClick={testConnection}
            disabled={loading}
            className="mt-4 btn-outline-gold flex items-center space-x-2 text-sm px-4 py-2.5 disabled:opacity-50"
          >
            <FiShield size={16} />
            <span>{loading ? 'Testando...' : 'Testar Conexão'}</span>
          </button>
          <p className="text-xs text-gray-500 mt-2">
            🔍 Verifica se as credenciais estão corretas e a API está respondendo
          </p>
        </div>
      </div>
    </div>
  )
}