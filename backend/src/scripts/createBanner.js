const { promisify } = require('util');
const exec = promisify(require('child_process').exec);
const fs = require('fs');
const path = require('path');

async function createBannerWithChrome() {
  try {
    const htmlPath = '/home/baianovicente/htdocs/acompanhantevipp.com/backend/public/uploads/banners/banner-destaque.html';
    const outputPath = '/home/baianovicente/htdocs/acompanhantevipp.com/backend/public/uploads/banners/banner-destaque.jpg';
    
    // Verificar se o arquivo HTML existe
    if (!fs.existsSync(htmlPath)) {
      console.error('❌ Arquivo HTML não encontrado');
      process.exit(1);
    }

    // Usar o comando para capturar tela via linha de comando
    const command = `google-chrome --headless --disable-gpu --screenshot="${outputPath}" --window-size=1200,400 "${htmlPath}" 2>/dev/null || chromium --headless --disable-gpu --screenshot="${outputPath}" --window-size=1200,400 "${htmlPath}" 2>/dev/null || echo "Navegador não encontrado"`;
    
    console.log('📸 Gerando banner...');
    const { stdout, stderr } = await exec(command);
    
    if (fs.existsSync(outputPath)) {
      console.log('✅ Banner gerado com sucesso:', outputPath);
      console.log('📊 Tamanho:', fs.statSync(outputPath).size / 1024, 'KB');
      process.exit(0);
    } else {
      console.log('⚠️ Não foi possível gerar a imagem automaticamente.');
      console.log('💡 Você pode abrir o arquivo HTML no navegador e tirar um print:');
      console.log('   ', htmlPath);
      process.exit(1);
    }
  } catch (error) {
    console.error('❌ Erro:', error.message);
    console.log('💡 Alternativa: Abra o HTML no navegador e tire um print');
    process.exit(1);
  }
}

createBannerWithChrome();
