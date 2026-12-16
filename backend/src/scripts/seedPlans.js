/**
 * Script para popular a tabela de planos
 * Executar: node src/scripts/seedPlans.js
 */

const { query } = require('../config/database');

const defaultPlans = [
  {
    id: 'basic',
    name: 'Básico',
    price: 0,
    period: 'mês',
    description: 'Comece sua jornada',
    features: { whatsapp: false, verified: false, banner: false, photos: 5 },
    isActive: true,
    isPopular: false,
    isHighlight: false,
    badge: null
  },
  {
    id: 'essential',
    name: 'Essencial',
    price: 49.90,
    period: 'mês',
    description: 'Dê o próximo passo',
    features: { whatsapp: true, verified: false, banner: false, photos: 15 },
    isActive: true,
    isPopular: false,
    isHighlight: false,
    badge: null
  },
  {
    id: 'premium',
    name: 'Premium',
    price: 99.90,
    period: 'mês',
    description: 'Para se destacar',
    features: { whatsapp: true, verified: true, banner: true, photos: 50 },
    isActive: true,
    isPopular: true,
    isHighlight: false,
    badge: 'MAIS POPULAR'
  },
  {
    id: 'vip',
    name: 'VIP',
    price: 199.90,
    period: 'mês',
    description: 'O máximo em visibilidade',
    features: { whatsapp: true, verified: true, banner: true, photos: 999 },
    isActive: true,
    isPopular: false,
    isHighlight: true,
    badge: '🏆 EXCLUSIVO'
  }
];

async function seedPlans() {
  console.log('🌱 Iniciando seed de planos...');
  
  try {
    // ✅ CORRIGIDO: Usar backticks para escapar `key`
    const tableCheck = await query(`
      SELECT COUNT(*) as count 
      FROM information_schema.tables 
      WHERE table_schema = DATABASE() 
      AND table_name = 'config'
    `);

    if (tableCheck[0]?.count === 0) {
      console.log('⚠️ Tabela config não encontrada. Criando...');
      await query(`
        CREATE TABLE IF NOT EXISTS config (
          id INT AUTO_INCREMENT PRIMARY KEY,
          \`key\` VARCHAR(255) NOT NULL UNIQUE,
          value JSON NOT NULL,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        )
      `);
      console.log('✅ Tabela config criada!');
    }

    // ✅ CORRIGIDO: Usar backticks para escapar `key`
    const existingPlans = await query(`
      SELECT \`key\` FROM config WHERE \`key\` LIKE 'plan_%'
    `);

    if (existingPlans.length > 0) {
      console.log(`📋 ${existingPlans.length} planos já existem no banco.`);
    }

    // Inserir ou atualizar planos
    for (const plan of defaultPlans) {
      const queries = [
        { key: `plan_${plan.id}_name`, value: JSON.stringify(plan.name) },
        { key: `plan_${plan.id}_price`, value: JSON.stringify(String(plan.price)) },
        { key: `plan_${plan.id}_period`, value: JSON.stringify(plan.period) },
        { key: `plan_${plan.id}_description`, value: JSON.stringify(plan.description) },
        { key: `plan_${plan.id}_features`, value: JSON.stringify(plan.features) },
        { key: `plan_${plan.id}_isActive`, value: JSON.stringify(String(plan.isActive)) },
        { key: `plan_${plan.id}_isPopular`, value: JSON.stringify(String(plan.isPopular)) },
        { key: `plan_${plan.id}_isHighlight`, value: JSON.stringify(String(plan.isHighlight)) },
        { key: `plan_${plan.id}_badge`, value: JSON.stringify(plan.badge) }
      ];
      
      for (const q of queries) {
        await query(
          'INSERT INTO config (`key`, value) VALUES (?, ?) ON DUPLICATE KEY UPDATE value = VALUES(value), updated_at = NOW()',
          [q.key, q.value]
        );
      }
      console.log(`✅ Plano "${plan.name}" inserido/atualizado`);
    }

    console.log('🎉 Seed de planos concluído com sucesso!');
    
    // ✅ CORRIGIDO: Usar backticks para escapar `key`
    const result = await query(`
      SELECT \`key\`, value FROM config WHERE \`key\` LIKE 'plan_%' ORDER BY \`key\`
    `);
    console.log(`📊 ${result.length} registros de planos no banco:`);
    result.forEach(row => {
      const valueStr = typeof row.value === 'string' ? row.value : JSON.stringify(row.value);
      console.log(`   ${row.key}: ${valueStr.substring(0, 50)}...`);
    });

  } catch (error) {
    console.error('❌ Erro ao executar seed:', error);
    process.exit(1);
  }
}

// Executar
seedPlans().then(() => {
  process.exit(0);
}).catch((error) => {
  console.error('❌ Erro:', error);
  process.exit(1);
});
