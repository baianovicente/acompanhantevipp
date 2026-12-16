const express = require('express');
const router = express.Router();
const { query, transaction } = require('../config/database');
const auth = require('../middleware/auth');

// =============================================
// OBTER SALDO E INFORMAÇÕES DA CARTEIRA
// =============================================
router.get('/balance', auth, async (req, res) => {
    try {
        const userId = req.userId;

        const wallets = await query(
            `SELECT 
                w.*,
                u.email as user_email,
                u.user_type,
                u.plan as user_plan,
                p.name as plan_name,
                p.price as plan_price,
                p.commission_rate
            FROM wallets w
            LEFT JOIN users u ON w.user_id = u.id
            LEFT JOIN subscriptions s ON u.id = s.user_id AND s.status = 'active'
            LEFT JOIN plans p ON s.plan_id = p.id
            WHERE w.user_id = ?`,
            [userId]
        );

        if (wallets.length === 0) {
            return res.status(404).json({ error: 'Carteira não encontrada' });
        }

        res.json({ success: true, data: wallets[0] });
    } catch (error) {
        console.error('❌ Erro ao buscar saldo:', error);
        res.status(500).json({ error: 'Erro ao buscar saldo da carteira' });
    }
});

// =============================================
// LISTAR TRANSAÇÕES COM FILTROS
// =============================================
router.get('/transactions', auth, async (req, res) => {
    try {
        const userId = req.userId;
        const { type, startDate, endDate, limit = 50, offset = 0 } = req.query;

        let sql = `
            SELECT 
                t.*,
                DATE_FORMAT(t.created_at, '%d/%m/%Y %H:%i') as formatted_date
            FROM transactions t
            WHERE t.user_id = ?
        `;
        const params = [userId];

        if (type) {
            sql += ' AND t.type = ?';
            params.push(type);
        }

        if (startDate) {
            sql += ' AND DATE(t.created_at) >= ?';
            params.push(startDate);
        }

        if (endDate) {
            sql += ' AND DATE(t.created_at) <= ?';
            params.push(endDate);
        }

        sql += ' ORDER BY t.created_at DESC LIMIT ? OFFSET ?';
        params.push(parseInt(limit), parseInt(offset));

        const transactions = await query(sql, params);

        let countSql = 'SELECT COUNT(*) as total FROM transactions t WHERE t.user_id = ?';
        const countParams = [userId];

        if (type) {
            countSql += ' AND t.type = ?';
            countParams.push(type);
        }

        if (startDate) {
            countSql += ' AND DATE(t.created_at) >= ?';
            countParams.push(startDate);
        }

        if (endDate) {
            countSql += ' AND DATE(t.created_at) <= ?';
            countParams.push(endDate);
        }

        const countResult = await query(countSql, countParams);

        res.json({
            success: true,
            data: transactions,
            pagination: {
                total: countResult[0]?.total || 0,
                limit: parseInt(limit),
                offset: parseInt(offset)
            }
        });
    } catch (error) {
        console.error('❌ Erro ao listar transações:', error);
        res.status(500).json({ error: 'Erro ao listar transações' });
    }
});

// =============================================
// SOLICITAR SAQUE (PIX)
// =============================================
router.post('/withdraw', auth, async (req, res) => {
    try {
        const userId = req.userId;
        const { amount, pixKey, pixKeyType, pixName } = req.body;

        if (!amount || amount <= 0) {
            return res.status(400).json({ error: 'Valor inválido para saque' });
        }

        if (amount < 10) {
            return res.status(400).json({ error: 'Valor mínimo para saque é R$ 10,00' });
        }

        if (!pixKey || !pixName) {
            return res.status(400).json({ error: 'Dados PIX incompletos' });
        }

        const result = await transaction(async (connection) => {
            const [wallets] = await connection.query(
                'SELECT id, balance FROM wallets WHERE user_id = ? FOR UPDATE',
                [userId]
            );

            if (!wallets || wallets.length === 0) {
                throw new Error('Carteira não encontrada');
            }

            const wallet = wallets[0];

            if (parseFloat(wallet.balance) < parseFloat(amount)) {
                throw new Error('Saldo insuficiente');
            }

            const newBalance = parseFloat(wallet.balance) - parseFloat(amount);

            await connection.query(
                `INSERT INTO withdrawals 
                (id, user_id, wallet_id, amount, pix_key, pix_key_type, pix_name, status) 
                VALUES (UUID(), ?, ?, ?, ?, ?, ?, 'pending')`,
                [userId, wallet.id, amount, pixKey, pixKeyType, pixName]
            );

            await connection.query(
                'UPDATE wallets SET balance = ?, pending_withdrawals = pending_withdrawals + ? WHERE id = ?',
                [newBalance, amount, wallet.id]
            );

            await connection.query(
                `INSERT INTO transactions 
                (id, user_id, wallet_id, type, amount, balance_before, balance_after, description, reference_type, status)
                VALUES (UUID(), ?, ?, 'withdrawal', ?, ?, ?, ?, 'withdrawal', 'pending')`,
                [userId, wallet.id, amount, wallet.balance, newBalance, `Saque PIX solicitado - R$ ${parseFloat(amount).toFixed(2)}`]
            );

            return { newBalance };
        });

        res.json({
            success: true,
            message: 'Saque solicitado com sucesso!',
            data: {
                amount: parseFloat(amount),
                status: 'pending',
                balance: result.newBalance
            }
        });
    } catch (error) {
        console.error('❌ Erro ao solicitar saque:', error);
        res.status(500).json({ error: error.message || 'Erro ao solicitar saque' });
    }
});

// =============================================
// HISTÓRICO DE SAQUES
// =============================================
router.get('/withdrawals', auth, async (req, res) => {
    try {
        const userId = req.userId;
        const { status, limit = 50, offset = 0 } = req.query;

        let sql = `
            SELECT 
                w.*,
                DATE_FORMAT(w.created_at, '%d/%m/%Y %H:%i') as formatted_date,
                DATE_FORMAT(w.processed_at, '%d/%m/%Y %H:%i') as processed_formatted
            FROM withdrawals w
            WHERE w.user_id = ?
        `;
        const params = [userId];

        if (status) {
            sql += ' AND w.status = ?';
            params.push(status);
        }

        sql += ' ORDER BY w.created_at DESC LIMIT ? OFFSET ?';
        params.push(parseInt(limit), parseInt(offset));

        const withdrawals = await query(sql, params);

        res.json({
            success: true,
            data: withdrawals
        });
    } catch (error) {
        console.error('❌ Erro ao listar saques:', error);
        res.status(500).json({ error: 'Erro ao listar saques' });
    }
});

// =============================================
// RESUMO DA CARTEIRA (Dashboard)
// =============================================
router.get('/summary', auth, async (req, res) => {
    try {
        const userId = req.userId;

        const walletData = await query(
            'SELECT balance, total_earned, total_withdrawn FROM wallets WHERE user_id = ?',
            [userId]
        );

        const monthData = await query(
            `SELECT 
                COALESCE(SUM(amount), 0) as total
            FROM transactions 
            WHERE user_id = ? 
            AND type IN ('payment', 'commission') 
            AND status = 'completed'
            AND MONTH(created_at) = MONTH(CURRENT_DATE())
            AND YEAR(created_at) = YEAR(CURRENT_DATE())`,
            [userId]
        );

        const lastWithdraw = await query(
            `SELECT 
                amount,
                DATE_FORMAT(created_at, '%d/%m/%Y') as date
            FROM withdrawals 
            WHERE user_id = ? AND status = 'completed'
            ORDER BY created_at DESC 
            LIMIT 1`,
            [userId]
        );

        const goalData = await query(
            `SELECT 
                target_amount,
                achieved_amount,
                bonus_amount,
                is_achieved,
                status
            FROM goals 
            WHERE user_id = ? 
            AND month_year = DATE_FORMAT(CURRENT_DATE(), '%Y-%m-01')
            LIMIT 1`,
            [userId]
        );

        res.json({
            success: true,
            data: {
                balance: walletData[0]?.balance || 0,
                total_earned: walletData[0]?.total_earned || 0,
                total_withdrawn: walletData[0]?.total_withdrawn || 0,
                monthly_earnings: parseFloat(monthData[0]?.total) || 0,
                last_withdrawal: lastWithdraw[0] || null,
                current_goal: goalData[0] || null
            }
        });
    } catch (error) {
        console.error('❌ Erro ao buscar resumo:', error);
        res.status(500).json({ error: 'Erro ao buscar resumo da carteira' });
    }
});

// =============================================
// FATURAMENTO MENSAL (GRÁFICO) - CORRIGIDO
// =============================================
router.get('/monthly-earnings', auth, async (req, res) => {
    try {
        const userId = req.userId;

        console.log(`📊 Buscando faturamento mensal para usuário: ${userId}`);

        // CORRIGIDO: Usar ANY_VALUE ou incluir todas as colunas no GROUP BY
        const monthlyData = await query(
            `SELECT 
                DATE_FORMAT(created_at, '%b') as month,
                DATE_FORMAT(created_at, '%Y-%m') as month_year,
                COALESCE(SUM(amount), 0) as value
            FROM transactions 
            WHERE user_id = ? 
            AND type IN ('payment', 'commission') 
            AND status = 'completed'
            AND created_at >= DATE_SUB(CURRENT_DATE(), INTERVAL 5 MONTH)
            GROUP BY DATE_FORMAT(created_at, '%Y-%m'), DATE_FORMAT(created_at, '%b')
            ORDER BY MIN(created_at) ASC`,
            [userId]
        );

        // Preencher meses faltantes
        const months = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
        const currentMonth = new Date().getMonth();
        
        const result = [];
        for (let i = 5; i >= 0; i--) {
            const monthIndex = (currentMonth - i + 12) % 12;
            const monthName = months[monthIndex];
            const found = monthlyData.find((d) => d.month === monthName);
            result.push({
                month: monthName,
                value: found ? parseFloat(found.value) : 0,
                isCurrent: i === 0
            });
        }

        console.log(`✅ Faturamento mensal: ${result.length} meses`);

        res.json({
            success: true,
            data: result
        });
    } catch (error) {
        console.error('❌ Erro ao buscar faturamento mensal:', error);
        // Em vez de erro 500, retorna dados vazios
        res.json({
            success: true,
            data: []
        });
    }
});

module.exports = router;