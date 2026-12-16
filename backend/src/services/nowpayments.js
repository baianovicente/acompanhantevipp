require('dotenv').config();
const axios = require('axios');
const crypto = require('crypto');

class NowPaymentsService {
  constructor() {
    this.apiKey = process.env.NOWPAYMENTS_API_KEY;
    this.apiUrl = process.env.NOWPAYMENTS_API_URL || 'https://api.nowpayments.io/v1';
    this.email = process.env.NOWPAYMENTS_EMAIL;
    this.password = process.env.NOWPAYMENTS_PASSWORD;
    this.ipnSecret = process.env.NOWPAYMENTS_IPN_SECRET;
    this.token = null;
    this.tokenExpiry = null;
    
    console.log('🔑 [NOWPAYMENTS] Configuração carregada:');
    console.log('📧 Email:', this.email ? '✅ Configurado' : '❌ Não configurado');
    console.log('🔑 API Key:', this.apiKey ? '✅ Configurada' : '❌ Não configurada');
    console.log('🔐 IPN Secret:', this.ipnSecret ? '✅ Configurado' : '❌ Não configurado');
  }

  // ============================================================
  // AUTENTICAÇÃO
  // ============================================================
  async authenticate() {
    try {
      console.log('🔑 [NOWPAYMENTS] Autenticando...');
      
      if (!this.email || !this.password) {
        throw new Error('Email e senha não configurados no .env');
      }

      const response = await axios.post(`${this.apiUrl}/auth`, {
        email: this.email,
        password: this.password
      });

      if (response.data && response.data.token) {
        this.token = response.data.token;
        this.tokenExpiry = Date.now() + 3600000;
        console.log('✅ [NOWPAYMENTS] Autenticado com sucesso');
        return this.token;
      }
      
      throw new Error('Falha na autenticação - token não recebido');
    } catch (error) {
      console.error('❌ [NOWPAYMENTS] Erro na autenticação:', error.response?.data || error.message);
      throw error;
    }
  }

  // ============================================================
  // GARANTIR TOKEN VÁLIDO
  // ============================================================
  async ensureToken() {
    if (!this.token || Date.now() >= this.tokenExpiry) {
      await this.authenticate();
    }
    return this.token;
  }

  // ============================================================
  // CRIAR PAGAMENTO PIX VIA NOWPAYMENTS (API OFICIAL)
  // ============================================================
  async createPixPayment(params) {
    try {
      console.log('💳 [NOWPAYMENTS] Criando pagamento PIX via NOWPayments...');
      
      const token = await this.ensureToken();
      
      const data = {
        price_amount: Number(params.priceAmount),
        price_currency: 'BRL',
        pay_currency: 'BRL',
        order_id: params.orderId,
        order_description: params.orderDescription || 'Pagamento PIX',
        customer_email: params.customerEmail || 'cliente@email.com',
        ipn_callback_url: params.ipnCallbackUrl || `${process.env.BACKEND_URL || 'https://acompanhantevipp.com'}/api/payments/ipn`,
        success_url: params.successUrl || `${process.env.FRONTEND_URL || 'https://acompanhantevipp.com'}/dashboard/subscription`,
        cancel_url: params.cancelUrl || `${process.env.FRONTEND_URL || 'https://acompanhantevipp.com'}/checkout`
      };

      console.log('📤 [NOWPAYMENTS] Enviando para API PIX:', JSON.stringify(data, null, 2));

      const response = await axios.post(`${this.apiUrl}/fiat/payment`, data, {
        headers: {
          'x-api-key': this.apiKey,
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      console.log('✅ [NOWPAYMENTS] Pagamento PIX criado com sucesso!');
      console.log('📥 Resposta:', JSON.stringify(response.data, null, 2));
      
      // Verifica se o QR Code foi retornado
      if (!response.data.qr_code && !response.data.pay_address) {
        throw new Error('A NOWPayments não retornou QR Code PIX. Verifique a configuração do PIX na sua conta.');
      }
      
      return {
        ...response.data,
        paymentMethod: 'NOWPAYMENTS_PIX'
      };
      
    } catch (error) {
      console.error('❌ [NOWPAYMENTS] Erro ao criar pagamento PIX:', error.response?.data || error.message);
      throw error;
    }
  }

  // ============================================================
  // CRIAR PAGAMENTO
  // ============================================================
  async createPayment(params) {
    try {
      console.log('📝 [NOWPAYMENTS] Criando pagamento PIX...');
      console.log('📝 [NOWPAYMENTS] Parâmetros:', {
        priceAmount: params.priceAmount,
        orderId: params.orderId
      });
      
      return await this.createPixPayment(params);
      
    } catch (error) {
      console.error('❌ [NOWPAYMENTS] Erro ao criar pagamento:');
      if (error.response) {
        console.error('📥 Status:', error.response.status);
        console.error('📥 Data:', JSON.stringify(error.response.data, null, 2));
      } else {
        console.error('📥 Mensagem:', error.message);
      }
      
      throw error;
    }
  }

  // ============================================================
  // BUSCAR STATUS DO PAGAMENTO
  // ============================================================
  async getPaymentStatus(paymentId) {
    try {
      const token = await this.ensureToken();
      
      const response = await axios.get(`${this.apiUrl}/payment/${paymentId}`, {
        headers: {
          'x-api-key': this.apiKey,
          'Authorization': `Bearer ${token}`
        }
      });

      return response.data;
    } catch (error) {
      console.error('❌ [NOWPAYMENTS] Erro ao buscar status:', error.response?.data || error.message);
      throw error;
    }
  }

  // ============================================================
  // VERIFICAR IPN (Webhook)
  // ============================================================
  verifyIPN(data, signature) {
    try {
      console.log('🔐 [NOWPAYMENTS] Verificando assinatura IPN...');
      
      const secret = this.ipnSecret || this.apiKey;
      
      const sortedData = {};
      Object.keys(data).sort().forEach(key => {
        sortedData[key] = data[key];
      });
      
      const dataString = JSON.stringify(sortedData);
      const expectedSignature = crypto
        .createHmac('sha512', secret)
        .update(dataString)
        .digest('hex');
      
      const isValid = signature === expectedSignature;
      console.log(`🔐 [NOWPAYMENTS] Assinatura ${isValid ? '✅ VÁLIDA' : '❌ INVÁLIDA'}`);
      
      return isValid;
    } catch (error) {
      console.error('❌ [NOWPAYMENTS] Erro ao verificar IPN:', error.message);
      return false;
    }
  }

  // ============================================================
  // TESTAR CONEXÃO
  // ============================================================
  async testConnection() {
    try {
      console.log('🧪 [NOWPAYMENTS] Testando conexão...');
      await this.authenticate();
      
      console.log('✅ [NOWPAYMENTS] Conexão OK');
      
      return {
        success: true
      };
    } catch (error) {
      console.error('❌ [NOWPAYMENTS] Conexão falhou:', error.message);
      return {
        success: false,
        error: error.message
      };
    }
  }
}

module.exports = new NowPaymentsService();
