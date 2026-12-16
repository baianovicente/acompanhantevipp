const Notification = require('../models/Notification');
const { query } = require('../config/database');

class NotificationService {
  
  async createReferralNotification(userId, referredEmail, type = 'new') {
    const messages = {
      new: {
        title: '📢 Nova Indicação!',
        message: `${referredEmail} se cadastrou usando seu link de indicação.`,
        icon: '👤'
      },
      active: {
        title: '🔄 Indicação Ativada!',
        message: `${referredEmail} contratou um plano e se tornou uma indicação ativa!`,
        icon: '✅'
      }
    };

    const msg = messages[type] || messages.new;
    
    return await Notification.create({
      userId: userId,
      type: 'referral',
      title: msg.title,
      message: msg.message,
      link: '/dashboard/indicacoes',
      icon: msg.icon,
      isRead: 0,
      metadata: { referredEmail, type }
    });
  }

  async createGoalReachedNotification(userId, activeCount) {
    return await Notification.create({
      userId: userId,
      type: 'goal',
      title: '🎉 Meta Alcançada!',
      message: `Parabéns! Você atingiu ${activeCount} indicações ativas e ganhou R$ 100,00!`,
      link: '/dashboard/indicacoes',
      icon: '🏆',
      isRead: 0,
      metadata: { activeCount, bonus: 100.00 }
    });
  }

  async createProgressNotification(userId, activeCount, goal = 10) {
    const remaining = goal - activeCount;
    return await Notification.create({
      userId: userId,
      type: 'progress',
      title: `📊 Faltam ${remaining} indicações!`,
      message: `Você tem ${activeCount} indicações ativas. Faltam ${remaining} para ganhar R$ 100,00!`,
      link: '/dashboard/indicacoes',
      icon: '📈',
      isRead: 0,
      metadata: { activeCount, remaining, goal }
    });
  }

  async createBonusPaidNotification(userId, amount) {
    return await Notification.create({
      userId: userId,
      type: 'bonus',
      title: '💰 Bônus Creditado!',
      message: `R$ ${amount.toFixed(2)} foi creditado na sua carteira pelo sistema de indicação!`,
      link: '/dashboard/carteira',
      icon: '💰',
      isRead: 0,
      metadata: { amount }
    });
  }

  async createWelcomeNotification(userId) {
    return await Notification.create({
      userId: userId,
      type: 'welcome',
      title: '👋 Bem-vindo ao AcompanhanteVIPP!',
      message: 'Comece a indicar amigos e ganhe R$ 100,00 ao atingir 10 indicações ativas!',
      link: '/dashboard/indicacoes',
      icon: '🎯',
      isRead: 0,
      metadata: { goal: 10, bonus: 100.00 }
    });
  }

  async checkAndSendProgressNotifications(userId) {
    try {
      const stats = await query(`
        SELECT 
          COUNT(*) as total,
          SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) as active
        FROM referrals
        WHERE referrer_id = ?
      `, [userId]);

      const activeCount = parseInt(stats[0]?.active || 0);
      const goal = 10;

      if (activeCount >= goal) {
        const bonusPaid = await query(`
          SELECT COUNT(*) as count 
          FROM notifications 
          WHERE user_id = ? AND type = 'goal'
        `, [userId]);

        if (parseInt(bonusPaid[0]?.count || 0) === 0) {
          await this.createGoalReachedNotification(userId, activeCount);
          await this.createBonusPaidNotification(userId, 100.00);
          await query(
            'UPDATE users SET wallet_balance = wallet_balance + 100 WHERE id = ?',
            [userId]
          );
        }
        return;
      }

      if (activeCount > 0 && activeCount % 2 === 0) {
        const lastProgress = await query(`
          SELECT COUNT(*) as count 
          FROM notifications 
          WHERE user_id = ? AND type = 'progress'
        `, [userId]);

        if (parseInt(lastProgress[0]?.count || 0) === 0) {
          await this.createProgressNotification(userId, activeCount);
        }
      }
    } catch (error) {
      console.error('❌ Erro ao verificar progresso:', error);
    }
  }
}

module.exports = new NotificationService();
