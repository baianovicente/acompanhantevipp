const { query } = require('../config/database');
const { v4: uuidv4 } = require('uuid');

class Payment {
  // ============================================================
  // CRIAR PAGAMENTO
  // ============================================================
  static async create(data) {
    const id = data.id || uuidv4();
    const now = new Date();
    const expiresAt = data.expiresAt || new Date(Date.now() + 15 * 60 * 1000);

    const sql = `
      INSERT INTO payments (
        id, user_id, profile_id, payment_id, invoice_id, order_id,
        status, price_amount, price_currency, pay_amount, pay_currency,
        actually_paid, pay_address, payin_extra_id, outcome_amount,
        outcome_currency, plan_type, plan_days, description,
        ipn_callback_url, success_url, cancel_url,
        expires_at, paid_at, metadata,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const params = [
      id,
      data.userId || data.user_id,
      data.profileId || data.profile_id || null,
      data.paymentId || data.payment_id || null,
      data.invoiceId || data.invoice_id || null,
      data.orderId || data.order_id || null,
      data.status || 'pending',
      data.priceAmount || data.price_amount || 0,
      data.priceCurrency || data.price_currency || 'BRL',
      data.payAmount || data.pay_amount || null,
      data.payCurrency || data.pay_currency || null,
      data.actuallyPaid || data.actually_paid || null,
      data.payAddress || data.pay_address || null,
      data.payinExtraId || data.payin_extra_id || null,
      data.outcomeAmount || data.outcome_amount || null,
      data.outcomeCurrency || data.outcome_currency || null,
      data.planType || data.plan_type || null,
      data.planDays || data.plan_days || null,
      data.description || null,
      data.ipnCallbackUrl || data.ipn_callback_url || null,
      data.successUrl || data.success_url || null,
      data.cancelUrl || data.cancel_url || null,
      expiresAt,
      data.paidAt || data.paid_at || null,
      data.metadata ? JSON.stringify(data.metadata) : null,
      now,
      now
    ];

    await query(sql, params);
    return this.findById(id);
  }

  // ============================================================
  // BUSCAR POR ID
  // ============================================================
  static async findById(id) {
    const sql = 'SELECT * FROM payments WHERE id = ?';
    const rows = await query(sql, [id]);
    return rows[0] || null;
  }

  // ============================================================
  // BUSCAR POR PAYMENT_ID
  // ============================================================
  static async findByPaymentId(paymentId) {
    const sql = 'SELECT * FROM payments WHERE payment_id = ?';
    const rows = await query(sql, [paymentId]);
    return rows[0] || null;
  }

  // ============================================================
  // BUSCAR POR ORDER_ID
  // ============================================================
  static async findByOrderId(orderId) {
    const sql = 'SELECT * FROM payments WHERE order_id = ?';
    const rows = await query(sql, [orderId]);
    return rows[0] || null;
  }

  // ============================================================
  // BUSCAR POR INVOICE_ID
  // ============================================================
  static async findByInvoiceId(invoiceId) {
    const sql = 'SELECT * FROM payments WHERE invoice_id = ?';
    const rows = await query(sql, [invoiceId]);
    return rows[0] || null;
  }

  // ============================================================
  // BUSCAR POR USUÁRIO
  // ============================================================
  static async findByUserId(userId) {
    const sql = 'SELECT * FROM payments WHERE user_id = ? ORDER BY created_at DESC';
    return await query(sql, [userId]);
  }

  // ============================================================
  // BUSCAR POR PERFIL
  // ============================================================
  static async findByProfileId(profileId) {
    const sql = 'SELECT * FROM payments WHERE profile_id = ? ORDER BY created_at DESC';
    return await query(sql, [profileId]);
  }

  // ============================================================
  // BUSCAR PAGAMENTOS PENDENTES
  // ============================================================
  static async findPending() {
    const sql = `
      SELECT * FROM payments 
      WHERE status IN ('pending', 'waiting', 'confirming', 'partially_paid') 
      AND (expires_at IS NULL OR expires_at > NOW())
      ORDER BY created_at ASC
    `;
    return await query(sql);
  }

  // ============================================================
  // BUSCAR PAGAMENTOS EXPIRADOS
  // ============================================================
  static async findExpired() {
    const sql = `
      SELECT * FROM payments 
      WHERE status IN ('pending', 'waiting', 'confirming', 'partially_paid') 
      AND expires_at IS NOT NULL 
      AND expires_at < NOW()
    `;
    return await query(sql);
  }

  // ============================================================
  // ATUALIZAR STATUS
  // ============================================================
  static async updateStatus(id, status, metadata = null) {
    const sql = `
      UPDATE payments 
      SET status = ?, 
          updated_at = NOW(),
          metadata = ?,
          paid_at = ${status === 'finished' || status === 'completed' || status === 'confirmed' ? 'NOW()' : 'paid_at'}
      WHERE id = ?
    `;
    await query(sql, [status, metadata ? JSON.stringify(metadata) : null, id]);
    return this.findById(id);
  }

  // ============================================================
  // ATUALIZAR COM DADOS DO IPN
  // ============================================================
  static async updateFromIPN(paymentId, status, data) {
    const fields = [];
    const values = [];

    // Mapear campos do IPN
    const fieldMapping = {
      transaction_id: data.transaction_id || data.tx_id || null,
      pay_amount: data.pay_amount || data.amount || null,
      pay_currency: data.pay_currency || data.currency || null,
      actually_paid: data.actually_paid || data.paid_amount || null,
      pay_address: data.pay_address || data.address || null,
      outcome_amount: data.outcome_amount || data.outcome || null,
      outcome_currency: data.outcome_currency || null,
      status: status,
      paid_at: (status === 'finished' || status === 'completed' || status === 'confirmed') ? 'NOW()' : null
    };

    // Construir SQL dinamicamente
    if (data.transaction_id || data.tx_id) {
      fields.push('transaction_id = ?');
      values.push(data.transaction_id || data.tx_id);
    }
    if (data.pay_amount || data.amount) {
      fields.push('pay_amount = ?');
      values.push(data.pay_amount || data.amount);
    }
    if (data.pay_currency || data.currency) {
      fields.push('pay_currency = ?');
      values.push(data.pay_currency || data.currency);
    }
    if (data.actually_paid || data.paid_amount) {
      fields.push('actually_paid = ?');
      values.push(data.actually_paid || data.paid_amount);
    }
    if (data.pay_address || data.address) {
      fields.push('pay_address = ?');
      values.push(data.pay_address || data.address);
    }
    if (data.outcome_amount) {
      fields.push('outcome_amount = ?');
      values.push(data.outcome_amount);
    }
    if (data.outcome_currency) {
      fields.push('outcome_currency = ?');
      values.push(data.outcome_currency);
    }

    // Adicionar status e metadata
    fields.push('status = ?');
    values.push(status);
    fields.push('metadata = ?');
    values.push(JSON.stringify(data));
    fields.push('updated_at = NOW()');

    // Adicionar paid_at se status for concluído
    if (status === 'finished' || status === 'completed' || status === 'confirmed') {
      fields.push('paid_at = NOW()');
    }

    if (fields.length === 0) {
      return this.findByPaymentId(paymentId);
    }

    const sql = `UPDATE payments SET ${fields.join(', ')} WHERE payment_id = ?`;
    values.push(paymentId);
    
    await query(sql, values);
    return this.findByPaymentId(paymentId);
  }

  // ============================================================
  // CONFIRMAR PAGAMENTO
  // ============================================================
  static async confirmPayment(paymentId, transactionId, data) {
    const sql = `
      UPDATE payments 
      SET status = 'finished',
          transaction_id = ?,
          metadata = ?,
          paid_at = NOW(),
          updated_at = NOW()
      WHERE payment_id = ?
    `;
    await query(sql, [transactionId, JSON.stringify(data), paymentId]);
    return this.findByPaymentId(paymentId);
  }

  // ============================================================
  // CANCELAR PAGAMENTO
  // ============================================================
  static async cancelPayment(id) {
    const sql = `
      UPDATE payments 
      SET status = 'canceled',
          updated_at = NOW()
      WHERE id = ?
    `;
    await query(sql, [id]);
    return this.findById(id);
  }

  // ============================================================
  // VERIFICAR SE ESTÁ EXPIRADO
  // ============================================================
  static async isExpired(id) {
    const sql = 'SELECT expires_at FROM payments WHERE id = ?';
    const rows = await query(sql, [id]);
    if (!rows[0]) return true;
    if (!rows[0].expires_at) return false;
    return new Date(rows[0].expires_at) < new Date();
  }

  // ============================================================
  // ESTATÍSTICAS
  // ============================================================
  static async getStats() {
    const sql = `
      SELECT 
        COUNT(*) as total,
        SUM(CASE WHEN status = 'finished' OR status = 'completed' OR status = 'confirmed' THEN 1 ELSE 0 END) as completed,
        SUM(CASE WHEN status = 'pending' OR status = 'waiting' THEN 1 ELSE 0 END) as pending,
        SUM(CASE WHEN status = 'canceled' OR status = 'expired' THEN 1 ELSE 0 END) as canceled,
        SUM(CASE WHEN status = 'finished' OR status = 'completed' OR status = 'confirmed' THEN price_amount ELSE 0 END) as total_revenue,
        SUM(CASE WHEN status = 'finished' OR status = 'completed' OR status = 'confirmed' THEN pay_amount ELSE 0 END) as total_paid
      FROM payments
    `;
    const rows = await query(sql);
    return rows[0] || { total: 0, completed: 0, pending: 0, canceled: 0, total_revenue: 0, total_paid: 0 };
  }

  // ============================================================
  // ESTATÍSTICAS POR MÉTODO
  // ============================================================
  static async getStatsByMethod() {
    const sql = `
      SELECT 
        COALESCE(payment_method, 'unknown') as method,
        COUNT(*) as count,
        SUM(CASE WHEN status = 'finished' OR status = 'completed' THEN 1 ELSE 0 END) as completed,
        SUM(CASE WHEN status = 'finished' OR status = 'completed' THEN price_amount ELSE 0 END) as total
      FROM payments
      GROUP BY payment_method
    `;
    return await query(sql);
  }

  // ============================================================
  // DELETAR PAGAMENTO
  // ============================================================
  static async delete(id) {
    const sql = 'DELETE FROM payments WHERE id = ?';
    await query(sql, [id]);
    return true;
  }

  // ============================================================
  // BUSCAR POR PERÍODO
  // ============================================================
  static async findByPeriod(startDate, endDate) {
    const sql = `
      SELECT * FROM payments 
      WHERE created_at BETWEEN ? AND ?
      ORDER BY created_at DESC
    `;
    return await query(sql, [startDate, endDate]);
  }

  // ============================================================
  // RESUMO DO USUÁRIO
  // ============================================================
  static async getUserSummary(userId) {
    const sql = `
      SELECT 
        COUNT(*) as total,
        SUM(CASE WHEN status = 'finished' OR status = 'completed' THEN 1 ELSE 0 END) as completed,
        SUM(CASE WHEN status = 'finished' OR status = 'completed' THEN price_amount ELSE 0 END) as total_spent,
        MAX(CASE WHEN status = 'finished' OR status = 'completed' THEN created_at ELSE NULL END) as last_payment,
        MAX(CASE WHEN status = 'finished' OR status = 'completed' THEN plan_type ELSE NULL END) as last_plan
      FROM payments
      WHERE user_id = ?
    `;
    const rows = await query(sql, [userId]);
    return rows[0] || { total: 0, completed: 0, total_spent: 0, last_payment: null, last_plan: null };
  }

  // ============================================================
  // BUSCAR ÚLTIMO PAGAMENTO DO USUÁRIO
  // ============================================================
  static async getLastPayment(userId) {
    const sql = `
      SELECT * FROM payments 
      WHERE user_id = ? 
      ORDER BY created_at DESC 
      LIMIT 1
    `;
    const rows = await query(sql, [userId]);
    return rows[0] || null;
  }

  // ============================================================
  // BUSCAR PAGAMENTOS POR STATUS
  // ============================================================
  static async findByStatus(status) {
    const sql = 'SELECT * FROM payments WHERE status = ? ORDER BY created_at DESC';
    return await query(sql, [status]);
  }

  // ============================================================
  // ATUALIZAR DADOS DO PAGAMENTO
  // ============================================================
  static async update(id, data) {
    const fields = [];
    const values = [];

    const fieldMapping = {
      payment_id: data.paymentId || data.payment_id,
      invoice_id: data.invoiceId || data.invoice_id,
      order_id: data.orderId || data.order_id,
      status: data.status,
      price_amount: data.priceAmount || data.price_amount,
      price_currency: data.priceCurrency || data.price_currency,
      pay_amount: data.payAmount || data.pay_amount,
      pay_currency: data.payCurrency || data.pay_currency,
      actually_paid: data.actuallyPaid || data.actually_paid,
      pay_address: data.payAddress || data.pay_address,
      plan_type: data.planType || data.plan_type,
      plan_days: data.planDays || data.plan_days,
      description: data.description,
      metadata: data.metadata ? JSON.stringify(data.metadata) : null
    };

    for (const [key, value] of Object.entries(fieldMapping)) {
      if (value !== undefined && value !== null) {
        fields.push(`${key} = ?`);
        values.push(value);
      }
    }

    if (fields.length === 0) return this.findById(id);

    fields.push('updated_at = NOW()');
    values.push(id);

    const sql = `UPDATE payments SET ${fields.join(', ')} WHERE id = ?`;
    await query(sql, values);
    return this.findById(id);
  }
}

module.exports = Payment;