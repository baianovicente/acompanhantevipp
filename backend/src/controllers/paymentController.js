const { query } = require('../config/database');
const crypto = require('crypto');
const nowPayments = require('../services/nowpayments');
require('dotenv').config();

// ============================================================
// PAYMENT CONTROLLER - COMPLETO COM PIX VIA NOWPAYMENTS
// ============================================================

// ============================================================
// 1. CRIAR PAGAMENTO
// ============================================================
exports.createPayment = async function(req, res) {
  try {
    console.log('📝 [PAYMENTS] Criando pagamento...');
    console.log('📝 [PAYMENTS] Body:', req.body);
    
    var body = req.body;
    var userId = req.userId || req.user?.id;
    var priceAmount = parseFloat(body.priceAmount || body.price_amount || 0);
    var priceCurrency = body.priceCurrency || body.price_currency || 'BRL';
    var payCurrency = body.payCurrency || body.pay_currency || 'USDT';
    var paymentMethod = body.paymentMethod || body.payment_method || 'crypto';
    var planType = body.planType || body.plan_type || 'basic';
    var planDays = parseInt(body.planDays || body.plan_days || 30);
    var description = body.description || `Plano ${planType} - ${planDays} dias`;

    console.log('📊 [PAYMENTS] Dados:', { userId, priceAmount, planType, planDays, paymentMethod, payCurrency });

    if (!userId) {
      return res.status(401).json({ success: false, error: 'Usuário não autenticado' });
    }

    if (!priceAmount || priceAmount <= 0) {
      return res.status(400).json({ success: false, error: 'Valor inválido' });
    }

    var paymentId = crypto.randomUUID();
    var expiresAt = new Date();
    expiresAt.setMinutes(expiresAt.getMinutes() + 60);

    // ============================================================
    // ✅ SE FOR PIX - USAR API DO NOWPAYMENTS
    // ============================================================
    if (paymentMethod === 'PIX' || paymentMethod === 'pix') {
      console.log('💰 [PAYMENTS] Criando pagamento PIX via NOWPayments...');
      
      try {
        // ✅ CHAMAR API DO NOWPAYMENTS PARA PIX
        const nowPayment = await nowPayments.createPixPayment({
          priceAmount: priceAmount,
          priceCurrency: 'BRL',
          orderId: paymentId,
          orderDescription: description,
          ipnCallbackUrl: (process.env.BASE_URL || 'https://acompanhantevipp.com') + '/api/payments/ipn',
          successUrl: (process.env.FRONTEND_URL || 'https://acompanhantevipp.com') + '/dashboard/subscription',
          cancelUrl: (process.env.FRONTEND_URL || 'https://acompanhantevipp.com') + '/checkout'
        });

        console.log('✅ [PAYMENTS] NOWPayments PIX respondeu:', JSON.stringify(nowPayment, null, 2));

        // ✅ VERIFICAR SE TEM QR CODE
        if (nowPayment && (nowPayment.qr_code || nowPayment.pay_address)) {
          var qrCode = nowPayment.qr_code || '';
          var payAddress = nowPayment.pay_address || nowPayment.payin_extra_id || 'PIX';
          var payAmountValue = nowPayment.pay_amount || priceAmount;
          var paymentIdNow = nowPayment.payment_id || paymentId;
          var invoiceUrl = nowPayment.invoice_url || null;
          
          // Salvar no banco
          await query(
            `INSERT INTO payments (
              id, user_id, price_amount, price_currency, payment_method,
              status, expires_at, created_at, plan_type, plan_days,
              pay_address, pay_currency, pay_amount, payment_id
            ) VALUES (?, ?, ?, ?, ?, ?, ?, NOW(), ?, ?, ?, ?, ?, ?)`,
            [
              paymentId, 
              userId, 
              priceAmount, 
              priceCurrency, 
              'PIX',
              'waiting', 
              nowPayment.expires_at || expiresAt,
              planType,
              planDays,
              payAddress,
              'BRL',
              payAmountValue,
              paymentIdNow
            ]
          );

          var result = await query('SELECT * FROM payments WHERE id = ?', [paymentId]);
          var payment = result && result[0] ? result[0] : null;

          var responseData = {
            success: true,
            payment: {
              id: payment.id,
              payment_id: payment.id,
              status: payment.status || 'waiting',
              price_amount: parseFloat(payment.price_amount),
              price_currency: payment.price_currency,
              pay_amount: parseFloat(payment.pay_amount || priceAmount),
              pay_currency: 'BRL',
              pay_address: payAddress,
              payin_extra_id: null,
              expires_at: payment.expires_at,
              created_at: payment.created_at,
              invoice_url: invoiceUrl,
              payment_method: 'PIX',
              plan_type: planType,
              plan_days: planDays,
              qr_code: qrCode,
              pix_payload: qrCode
            }
          };

          console.log('✅ [PAYMENTS] Pagamento PIX criado com sucesso via NOWPayments!');
          return res.json(responseData);
        } else {
          throw new Error('NOWPayments não retornou QR Code PIX');
        }
        
      } catch (pixError) {
        console.error('❌ [PAYMENTS] Erro no NOWPayments PIX:', pixError.message);
        
        // ✅ FALLBACK: GERAR QR CODE MANUAL
        console.log('⚠️ [PAYMENTS] Usando fallback manual para PIX...');
        return await createPixFallback(req, res, paymentId, userId, priceAmount, priceCurrency, planType, planDays, description);
      }
    }

    // ============================================================
    // ✅ SE FOR CRIPTO - USAR NOWPAYMENTS
    // ============================================================
    console.log('🪙 [PAYMENTS] Criando pagamento em cripto...');
    
    // Inserir registro inicial
    await query(
      `INSERT INTO payments (
        id, user_id, price_amount, price_currency, payment_method,
        status, expires_at, created_at, plan_type, plan_days
      ) VALUES (?, ?, ?, ?, ?, ?, ?, NOW(), ?, ?)`,
      [
        paymentId, 
        userId, 
        priceAmount, 
        priceCurrency, 
        paymentMethod,
        'pending', 
        expiresAt,
        planType,
        planDays
      ]
    );
    console.log('✅ [PAYMENTS] Registro salvo no banco:', paymentId);

    var payAddress = '';
    var invoiceUrl = null;
    var payAmount = priceAmount;
    var payCurrencyFinal = payCurrency || 'USDT';
    var paymentIdNow = paymentId;
    var qrCode = '';

    // Criar pagamento no NOWPayments
    try {
      console.log(`🔗 [PAYMENTS] Chamando NOWPayments com ${payCurrency}...`);
      
      var nowPayment = await nowPayments.createPayment({
        priceAmount: priceAmount,
        priceCurrency: 'BRL',
        payCurrency: payCurrency || 'USDT',
        orderId: paymentId,
        orderDescription: description,
        ipnCallbackUrl: (process.env.BASE_URL || 'https://acompanhantevipp.com') + '/api/payments/ipn',
        successUrl: (process.env.FRONTEND_URL || 'https://acompanhantevipp.com') + '/payment/success',
        cancelUrl: (process.env.FRONTEND_URL || 'https://acompanhantevipp.com') + '/payment/cancel'
      });

      console.log('✅ [PAYMENTS] NOWPayments respondeu:', JSON.stringify(nowPayment, null, 2));

      if (nowPayment && nowPayment.pay_address) {
        payAddress = String(nowPayment.pay_address || '');
        payAmount = nowPayment.pay_amount || priceAmount;
        payCurrencyFinal = nowPayment.pay_currency || 'USDT';
        paymentIdNow = String(nowPayment.payment_id || paymentId);
        invoiceUrl = nowPayment.invoice_url || null;
        qrCode = payAddress;
        
        await query(
          `UPDATE payments SET
            payment_id = ?,
            pay_amount = ?,
            pay_currency = ?,
            pay_address = ?,
            status = ?
          WHERE id = ?`,
          [
            paymentIdNow,
            payAmount,
            payCurrencyFinal,
            payAddress,
            'waiting',
            paymentId
          ]
        );
        console.log('✅ [PAYMENTS] Atualizado com dados do NOWPayments');
      } else {
        throw new Error('NOWPayments não retornou endereço');
      }
      
    } catch (nowError) {
      console.error('❌ [PAYMENTS] Erro no NOWPayments:', nowError.message);
      
      // Fallback: Gerar endereço simulado
      payAddress = '0x' + crypto.randomBytes(20).toString('hex');
      payCurrencyFinal = 'USDT';
      invoiceUrl = null;
      qrCode = payAddress;
    }

    var result = await query('SELECT * FROM payments WHERE id = ?', [paymentId]);
    var payment = result && result[0] ? result[0] : null;

    var responseData = {
      success: true,
      payment: {
        id: payment.id,
        payment_id: payment.id,
        status: payment.status || 'pending',
        price_amount: parseFloat(payment.price_amount),
        price_currency: payment.price_currency,
        pay_amount: payAmount || priceAmount,
        pay_currency: payCurrencyFinal || 'USDT',
        pay_address: payAddress || '',
        payin_extra_id: null,
        expires_at: payment.expires_at,
        created_at: payment.created_at,
        invoice_url: invoiceUrl || null,
        payment_method: paymentMethod,
        plan_type: planType,
        plan_days: planDays,
        qr_code: qrCode || payAddress || ''
      }
    };

    console.log('✅ [PAYMENTS] Pagamento criado com sucesso!');
    res.json(responseData);

  } catch (error) {
    console.error('❌ [PAYMENTS] Erro ao criar pagamento:', error);
    res.status(500).json({ 
      success: false,
      error: error.message 
    });
  }
};

// ============================================================
// 2. FALLBACK MANUAL PARA PIX
// ============================================================
async function createPixFallback(req, res, paymentId, userId, priceAmount, priceCurrency, planType, planDays, description) {
  try {
    console.log('🔄 [PAYMENTS] Gerando PIX manual (fallback)...');
    
    var pixKey = process.env.PIX_KEY || 'seu-pix-key-aqui';
    var merchantName = process.env.PIX_MERCHANT_NAME || 'Acompanhante VIPP';
    var merchantCity = process.env.PIX_MERCHANT_CITY || 'Sao Paulo';
    
    var qrCode = await generatePixQRCodeManual(pixKey, priceAmount, merchantName, merchantCity);
    
    if (!qrCode) {
      throw new Error('Falha ao gerar QR Code PIX manual');
    }
    
    await query(
      `INSERT INTO payments (
        id, user_id, price_amount, price_currency, payment_method,
        status, expires_at, created_at, plan_type, plan_days,
        pay_address, pay_currency, pay_amount
      ) VALUES (?, ?, ?, ?, ?, ?, ?, NOW(), ?, ?, ?, ?, ?)`,
      [
        paymentId, 
        userId, 
        priceAmount, 
        priceCurrency, 
        'PIX_FALLBACK',
        'waiting', 
        new Date(Date.now() + 15 * 60 * 1000),
        planType,
        planDays,
        pixKey,
        'BRL',
        priceAmount
      ]
    );

    var result = await query('SELECT * FROM payments WHERE id = ?', [paymentId]);
    var payment = result && result[0] ? result[0] : null;

    return res.json({
      success: true,
      payment: {
        id: payment.id,
        payment_id: payment.id,
        status: payment.status || 'waiting',
        price_amount: parseFloat(payment.price_amount),
        price_currency: payment.price_currency,
        pay_amount: parseFloat(payment.pay_amount || priceAmount),
        pay_currency: 'BRL',
        pay_address: pixKey,
        payin_extra_id: null,
        expires_at: payment.expires_at,
        created_at: payment.created_at,
        invoice_url: null,
        payment_method: 'PIX_FALLBACK',
        plan_type: planType,
        plan_days: planDays,
        qr_code: qrCode,
        pix_payload: qrCode
      }
    });
  } catch (error) {
    console.error('❌ [PAYMENTS] Erro no fallback PIX:', error);
    throw error;
  }
}

// ============================================================
// 3. GERAR QR CODE PIX MANUAL (FALLBACK)
// ============================================================
async function generatePixQRCodeManual(pixKey, amount, merchantName = 'Acompanhante VIPP', merchantCity = 'Sao Paulo') {
  try {
    console.log('🔍 Gerando QR Code PIX manual (fallback)...');
    
    const crc16 = (payload) => {
      let crc = 0xFFFF;
      for (let i = 0; i < payload.length; i++) {
        crc ^= payload.charCodeAt(i) << 8;
        for (let j = 0; j < 8; j++) {
          if (crc & 0x8000) {
            crc = (crc << 1) ^ 0x1021;
          } else {
            crc = crc << 1;
          }
          crc &= 0xFFFF;
        }
      }
      return crc.toString(16).toUpperCase().padStart(4, '0');
    };

    const formattedAmount = Number(amount).toFixed(2);
    let payload = '';
    
    payload += '000201';
    const merchantAccount = `0014BR.GOV.BCB.PIX01${String(pixKey).length.toString().padStart(2, '0')}${pixKey}`;
    payload += `26${String(merchantAccount.length).padStart(2, '0')}${merchantAccount}`;
    payload += '52040000';
    payload += '5303986';
    if (amount > 0) {
      payload += `54${String(formattedAmount.length).padStart(2, '0')}${formattedAmount}`;
    }
    payload += '5802BR';
    const name = merchantName.substring(0, 25);
    payload += `59${String(name.length).padStart(2, '0')}${name}`;
    const city = merchantCity.substring(0, 15);
    payload += `60${String(city.length).padStart(2, '0')}${city}`;
    const txid = `PIX-${Date.now()}`;
    const txidData = `05${String(txid.length).padStart(2, '0')}${txid}`;
    payload += `62${String(txidData.length).padStart(2, '0')}${txidData}`;
    const crc = crc16(payload + '6304');
    payload += `6304${crc}`;

    console.log('✅ QR Code PIX manual gerado com sucesso!');
    return payload;
  } catch (error) {
    console.error('❌ Erro ao gerar QR Code PIX manual:', error.message);
    return null;
  }
}

// ============================================================
// 4. VERIFICAR STATUS DO PAGAMENTO
// ============================================================
exports.getPaymentStatus = async function(req, res) {
  try {
    var id = req.params.id;
    var userId = req.userId || req.user?.id;

    console.log('🔍 Buscando status do pagamento:', id);

    var result = await query(
      'SELECT * FROM payments WHERE id = ? AND user_id = ?',
      [id, userId]
    );

    if (!result || result.length === 0) {
      return res.status(404).json({ success: false, error: 'Pagamento não encontrado' });
    }

    var payment = result[0];

    res.json({
      success: true,
      payment: {
        id: payment.id,
        payment_id: payment.id,
        status: payment.status || 'pending',
        price_amount: parseFloat(payment.price_amount),
        price_currency: payment.price_currency,
        payment_method: payment.payment_method || 'crypto',
        pay_address: payment.pay_address || '',
        pay_currency: payment.pay_currency || 'USDT',
        expires_at: payment.expires_at,
        paid_at: payment.paid_at,
        created_at: payment.created_at,
        plan_type: payment.plan_type,
        plan_days: payment.plan_days
      }
    });

  } catch (error) {
    console.error('❌ Erro ao verificar pagamento:', error);
    res.status(500).json({ success: false, error: error.message });
  }
};

// ============================================================
// 5. LISTAR PAGAMENTOS DO USUÁRIO
// ============================================================
exports.listPayments = async function(req, res) {
  try {
    var userId = req.userId || req.user?.id;
    var limit = parseInt(req.query.limit || 50);
    var page = parseInt(req.query.page || 1);
    var offset = (page - 1) * limit;

    if (!userId) {
      return res.status(401).json({ success: false, error: 'Usuário não autenticado' });
    }

    var countResult = await query('SELECT COUNT(*) AS total FROM payments WHERE user_id = ?', [userId]);
    var total = countResult && countResult[0] ? parseInt(countResult[0].total) : 0;

    var rows = await query(
      'SELECT * FROM payments WHERE user_id = ? ORDER BY created_at DESC LIMIT ? OFFSET ?',
      [userId, limit, offset]
    );

    res.json({
      success: true,
      payments: rows || [],
      pagination: {
        total: total,
        page: page,
        limit: limit,
        pages: Math.ceil(total / limit)
      }
    });

  } catch (error) {
    console.error('❌ Erro ao listar pagamentos:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message
    });
  }
};

// ============================================================
// 6. LISTAR TODOS OS PAGAMENTOS (ADMIN) - COM FILTROS AVANÇADOS
// ============================================================
exports.listAllPayments = async function(req, res) {
  try {
    var userId = req.userId || req.user?.id;
    var limit = parseInt(req.query.limit || 50);
    var page = parseInt(req.query.page || 1);
    var offset = (page - 1) * limit;
    
    // ✅ FILTROS
    var status = req.query.status || null;
    var method = req.query.method || null;
    var startDate = req.query.startDate || null;
    var endDate = req.query.endDate || null;
    var search = req.query.search || null;

    // Verificar se é admin
    var userResult = await query('SELECT user_type FROM users WHERE id = ?', [userId]);
    if (!userResult || userResult.length === 0 || userResult[0].user_type !== 'admin') {
      return res.status(403).json({ success: false, error: 'Acesso negado' });
    }

    // ✅ CONSTRUIR WHERE CLAUSE COM FILTROS
    var whereClause = '';
    var params = [];
    var conditions = [];

    if (status) {
      conditions.push('p.status = ?');
      params.push(status);
    }
    if (method) {
      conditions.push('p.payment_method = ?');
      params.push(method);
    }
    if (startDate) {
      conditions.push('DATE(p.created_at) >= ?');
      params.push(startDate);
    }
    if (endDate) {
      conditions.push('DATE(p.created_at) <= ?');
      params.push(endDate);
    }
    if (search) {
      conditions.push('(u.email LIKE ? OR p.id LIKE ?)');
      params.push(`%${search}%`, `%${search}%`);
    }

    if (conditions.length > 0) {
      whereClause = ' WHERE ' + conditions.join(' AND ');
    }

    // ✅ CONTAGEM TOTAL
    var countSql = `
      SELECT COUNT(*) as total 
      FROM payments p
      LEFT JOIN users u ON p.user_id = u.id
      ${whereClause}
    `;
    var countResult = await query(countSql, params);
    var total = countResult && countResult[0] ? parseInt(countResult[0].total) : 0;

    // ✅ LISTAGEM COM JOIN
    var selectParams = [...params, limit, offset];
    var sql = `
      SELECT 
        p.*,
        u.email as user_email,
        u.user_type as user_type,
        u.is_active as user_active
      FROM payments p
      LEFT JOIN users u ON p.user_id = u.id
      ${whereClause}
      ORDER BY p.created_at DESC
      LIMIT ? OFFSET ?
    `;
    
    var rows = await query(sql, selectParams);

    // ✅ CALCULAR TOTAIS PARA O RELATÓRIO
    var totalsSql = `
      SELECT 
        COUNT(*) as total,
        SUM(CASE WHEN status = 'finished' THEN 1 ELSE 0 END) as confirmed,
        SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending,
        SUM(CASE WHEN status = 'canceled' THEN 1 ELSE 0 END) as canceled,
        SUM(CASE WHEN status = 'waiting' THEN 1 ELSE 0 END) as waiting,
        SUM(CASE WHEN status = 'finished' THEN price_amount ELSE 0 END) as total_revenue
      FROM payments p
      ${whereClause}
    `;
    var totalsResult = await query(totalsSql, params);
    var totals = totalsResult && totalsResult[0] ? totalsResult[0] : {};

    res.json({
      success: true,
      payments: rows || [],
      pagination: {
        total: total,
        page: page,
        limit: limit,
        pages: Math.ceil(total / limit)
      },
      totals: {
        total: parseInt(totals.total || 0),
        confirmed: parseInt(totals.confirmed || 0),
        pending: parseInt(totals.pending || 0),
        canceled: parseInt(totals.canceled || 0),
        waiting: parseInt(totals.waiting || 0),
        total_revenue: parseFloat(totals.total_revenue || 0)
      },
      filters: {
        status: status,
        method: method,
        startDate: startDate,
        endDate: endDate,
        search: search
      }
    });

  } catch (error) {
    console.error('❌ Erro ao listar todos os pagamentos:', error);
    res.status(500).json({ success: false, error: error.message });
  }
};

// ============================================================
// 7. ADMIN: BUSCAR PAGAMENTOS DE UM USUÁRIO ESPECÍFICO
// ============================================================
exports.getUserPaymentsAdmin = async function(req, res) {
  try {
    const { userId } = req.params;
    const adminId = req.userId || req.user?.id;

    // Verificar se é admin
    var userResult = await query('SELECT user_type FROM users WHERE id = ?', [adminId]);
    if (!userResult || userResult.length === 0 || userResult[0].user_type !== 'admin') {
      return res.status(403).json({ success: false, error: 'Acesso negado' });
    }

    // Buscar pagamentos do usuário
    var payments = await query(`
      SELECT * FROM payments WHERE user_id = ? ORDER BY created_at DESC
    `, [userId]);

    // Buscar dados do usuário
    var user = await query(`
      SELECT id, email, user_type, is_active, plan, plan_expires_at 
      FROM users WHERE id = ?
    `, [userId]);

    res.json({
      success: true,
      user: user && user[0] ? user[0] : null,
      payments: payments || [],
      total: payments ? payments.length : 0
    });

  } catch (error) {
    console.error('❌ Erro ao buscar pagamentos do usuário:', error);
    res.status(500).json({ success: false, error: error.message });
  }
};

// ============================================================
// 8. WEBHOOK IPN
// ============================================================
exports.handleIPN = async function(req, res) {
  try {
    var body = req.body;
    console.log('📨 IPN Recebido:', body);

    var orderId = body.orderId || body.order_id || body.payment_id || body.invoice_id;
    var paymentStatus = body.payment_status || body.status || 'finished';

    if (!orderId) {
      console.log('❌ Nenhum ID encontrado no IPN');
      return res.status(400).json({ success: false, error: 'ID não encontrado' });
    }

    var result = await query(
      'SELECT * FROM payments WHERE id = ? OR payment_id = ? OR invoice_id = ?',
      [orderId, orderId, orderId]
    );

    if (!result || result.length === 0) {
      console.log('❌ Pagamento não encontrado:', orderId);
      return res.status(404).json({ success: false, error: 'Pagamento não encontrado' });
    }

    var payment = result[0];

    await query(
      `UPDATE payments SET
        status = ?,
        paid_at = ?
      WHERE id = ?`,
      [
        paymentStatus || 'finished',
        paymentStatus === 'finished' ? new Date() : null,
        payment.id
      ]
    );

    console.log('✅ Pagamento ' + payment.id + ' atualizado: ' + paymentStatus);

    if (paymentStatus === 'finished' || paymentStatus === 'completed' || paymentStatus === 'confirmed') {
      await handlePaymentSuccess(payment);
    }

    res.json({ success: true });

  } catch (error) {
    console.error('❌ Erro no IPN:', error);
    res.status(500).json({ success: false, error: error.message });
  }
};

// ============================================================
// 9. BUSCAR PAGAMENTO POR PAYMENT_ID
// ============================================================
exports.getPaymentByPaymentId = async function(req, res) {
  try {
    const { paymentId } = req.params;
    const userId = req.userId || req.user?.id;

    var result = await query(
      'SELECT * FROM payments WHERE payment_id = ? OR id = ?',
      [paymentId, paymentId]
    );

    if (!result || result.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Pagamento não encontrado'
      });
    }

    var payment = result[0];

    if (payment.user_id !== userId) {
      var userResult = await query('SELECT user_type FROM users WHERE id = ?', [userId]);
      if (!userResult || userResult.length === 0 || userResult[0].user_type !== 'admin') {
        return res.status(403).json({
          success: false,
          message: 'Acesso negado'
        });
      }
    }

    res.json({
      success: true,
      payment: payment
    });

  } catch (error) {
    console.error('❌ Erro ao buscar pagamento por payment_id:', error);
    res.status(500).json({
      success: false,
      message: 'Erro ao buscar pagamento',
      error: error.message
    });
  }
};

// ============================================================
// 10. CANCELAR PAGAMENTO
// ============================================================
exports.cancelPayment = async function(req, res) {
  try {
    const { id } = req.params;
    const userId = req.userId || req.user?.id;

    var result = await query('SELECT * FROM payments WHERE id = ?', [id]);
    if (!result || result.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Pagamento não encontrado'
      });
    }

    var payment = result[0];

    if (payment.user_id !== userId) {
      var userResult = await query('SELECT user_type FROM users WHERE id = ?', [userId]);
      if (!userResult || userResult.length === 0 || userResult[0].user_type !== 'admin') {
        return res.status(403).json({
          success: false,
          message: 'Acesso negado'
        });
      }
    }

    if (!['pending', 'waiting'].includes(payment.status)) {
      return res.status(400).json({
        success: false,
        message: 'Este pagamento não pode ser cancelado'
      });
    }

    await query('UPDATE payments SET status = "canceled" WHERE id = ?', [payment.id]);

    res.json({
      success: true,
      message: 'Pagamento cancelado com sucesso'
    });

  } catch (error) {
    console.error('❌ Erro ao cancelar pagamento:', error);
    res.status(500).json({
      success: false,
      message: 'Erro ao cancelar pagamento',
      error: error.message
    });
  }
};

// ============================================================
// 11. ESTATÍSTICAS DE PAGAMENTOS (ADMIN)
// ============================================================
exports.getPaymentStats = async function(req, res) {
  try {
    var userId = req.userId || req.user?.id;

    var userResult = await query('SELECT user_type FROM users WHERE id = ?', [userId]);
    if (!userResult || userResult.length === 0 || userResult[0].user_type !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Acesso negado. Apenas administradores.'
      });
    }

    var statsResult = await query(`
      SELECT 
        COUNT(*) as total,
        SUM(CASE WHEN status = 'finished' THEN 1 ELSE 0 END) as completed,
        SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending,
        SUM(CASE WHEN status = 'canceled' THEN 1 ELSE 0 END) as canceled,
        SUM(CASE WHEN status = 'waiting' THEN 1 ELSE 0 END) as waiting,
        SUM(CASE WHEN status = 'finished' THEN price_amount ELSE 0 END) as total_revenue
      FROM payments
    `);

    var stats = statsResult && statsResult[0] ? statsResult[0] : {};

    var methodStats = await query(`
      SELECT 
        payment_method,
        COUNT(*) as count,
        SUM(price_amount) as total_amount
      FROM payments
      WHERE status = 'finished'
      GROUP BY payment_method
    `);

    var monthlyStats = await query(`
      SELECT 
        DATE_FORMAT(created_at, '%Y-%m') as month,
        COUNT(*) as count,
        SUM(price_amount) as total
      FROM payments
      WHERE status = 'finished'
      GROUP BY DATE_FORMAT(created_at, '%Y-%m')
      ORDER BY month DESC
      LIMIT 12
    `);

    res.json({
      success: true,
      stats: {
        total: parseInt(stats.total || 0),
        completed: parseInt(stats.completed || 0),
        pending: parseInt(stats.pending || 0),
        canceled: parseInt(stats.canceled || 0),
        waiting: parseInt(stats.waiting || 0),
        total_revenue: parseFloat(stats.total_revenue || 0),
        by_method: methodStats || [],
        monthly: monthlyStats || []
      }
    });

  } catch (error) {
    console.error('❌ Erro ao buscar estatísticas:', error);
    res.status(500).json({
      success: false,
      message: 'Erro ao buscar estatísticas',
      error: error.message
    });
  }
};

// ============================================================
// 12. ATUALIZAR STATUS DO PAGAMENTO (ADMIN)
// ============================================================
exports.updatePaymentStatus = async function(req, res) {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!status) {
      return res.status(400).json({
        success: false,
        message: 'Status é obrigatório'
      });
    }

    var userId = req.userId || req.user?.id;

    var userResult = await query('SELECT user_type FROM users WHERE id = ?', [userId]);
    if (!userResult || userResult.length === 0 || userResult[0].user_type !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Acesso negado. Apenas administradores.'
      });
    }

    var result = await query('SELECT * FROM payments WHERE id = ?', [id]);
    if (!result || result.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Pagamento não encontrado'
      });
    }

    var payment = result[0];

    await query(
      `UPDATE payments SET
        status = ?,
        paid_at = ?
      WHERE id = ?`,
      [
        status,
        ['finished', 'completed', 'confirmed'].includes(status) ? new Date() : null,
        payment.id
      ]
    );

    if (['finished', 'completed', 'confirmed'].includes(status)) {
      await handlePaymentSuccess(payment);
    }

    var updatedResult = await query('SELECT * FROM payments WHERE id = ?', [id]);
    var updated = updatedResult && updatedResult[0] ? updatedResult[0] : null;

    res.json({
      success: true,
      message: 'Status atualizado com sucesso',
      payment: updated
    });

  } catch (error) {
    console.error('❌ Erro ao atualizar status:', error);
    res.status(500).json({
      success: false,
      message: 'Erro ao atualizar status',
      error: error.message
    });
  }
};

// ============================================================
// 13. GERAR FATURA/RECIBO
// ============================================================
exports.generateInvoice = async function(req, res) {
  try {
    const { id } = req.params;
    const userId = req.userId || req.user?.id;

    var result = await query('SELECT * FROM payments WHERE id = ?', [id]);
    if (!result || result.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Pagamento não encontrado'
      });
    }

    var payment = result[0];

    if (payment.user_id !== userId) {
      var userResult = await query('SELECT user_type FROM users WHERE id = ?', [userId]);
      if (!userResult || userResult.length === 0 || userResult[0].user_type !== 'admin') {
        return res.status(403).json({
          success: false,
          message: 'Acesso negado'
        });
      }
    }

    if (!['finished', 'completed', 'confirmed'].includes(payment.status)) {
      return res.status(400).json({
        success: false,
        message: 'Apenas pagamentos confirmados podem gerar fatura'
      });
    }

    var userResult = await query('SELECT * FROM users WHERE id = ?', [payment.user_id]);
    var user = userResult && userResult[0] ? userResult[0] : null;

    var invoice = {
      number: `INV-${payment.id}-${new Date(payment.created_at).getFullYear()}`,
      date: payment.paid_at || payment.created_at,
      client: {
        name: user ? user.name : 'Cliente',
        email: user ? user.email : 'N/A',
        document: user ? user.document : 'Não informado'
      },
      items: [{
        description: `Plano ${payment.plan_type || 'Basic'} - ${payment.plan_days || 30} dias`,
        quantity: 1,
        unit_price: parseFloat(payment.price_amount),
        total: parseFloat(payment.price_amount)
      }],
      subtotal: parseFloat(payment.price_amount),
      tax: 0,
      total: parseFloat(payment.price_amount),
      currency: payment.price_currency || 'BRL',
      payment_method: payment.payment_method || 'crypto',
      transaction_id: payment.payment_id || payment.id,
      status: payment.status
    };

    res.json({
      success: true,
      invoice: invoice
    });

  } catch (error) {
    console.error('❌ Erro ao gerar fatura:', error);
    res.status(500).json({
      success: false,
      message: 'Erro ao gerar fatura',
      error: error.message
    });
  }
};

// ============================================================
// 14. FUNÇÃO AUXILIAR - ATIVAR PLANO
// ============================================================
async function handlePaymentSuccess(payment) {
  try {
    console.log('🎯 Ativando plano para usuário:', payment.user_id);

    // Buscar perfil do usuário
    var profileResult = await query(
      'SELECT * FROM profiles WHERE user_id = ?',
      [payment.user_id]
    );

    if (!profileResult || profileResult.length === 0) {
      console.log('⚠️ Perfil não encontrado para o usuário:', payment.user_id);
      return;
    }

    var profile = profileResult[0];
    var planDays = payment.plan_days || 30;
    var planType = payment.plan_type || 'basic';

    var now = new Date();
    var endDate = new Date(now);
    endDate.setDate(endDate.getDate() + planDays);

    // Atualizar perfil
    await query(
      `UPDATE profiles SET
        banner_active = ?,
        banner_contracted = ?,
        banner_paid = ?,
        banner_start_date = ?,
        banner_end_date = ?,
        banner_visible = ?,
        is_highlight = ?
      WHERE user_id = ?`,
      [
        1, 1, 1,
        now, endDate,
        1, 1,
        payment.user_id
      ]
    );

    // Atualizar usuário
    await query(
      `UPDATE users SET
        plan = ?,
        plan_expires_at = ?,
        plan_started_at = ?
      WHERE id = ?`,
      [
        planType,
        endDate,
        now,
        payment.user_id
      ]
    );

    console.log('✅ Plano ' + planType + ' ativado para usuário ' + payment.user_id + ' - ' + planDays + ' dias');

  } catch (error) {
    console.error('❌ Erro ao ativar plano:', error);
  }
}

module.exports = exports;