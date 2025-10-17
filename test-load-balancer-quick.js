#!/usr/bin/env node

/**
 * Teste Rápido de Load Balancer
 * 20 conexões para verificar distribuição
 */

const io = require('socket.io-client');

const CONFIG = {
  SERVER_URL: 'http://localhost',
  NUM_CONNECTIONS: 20,
  DELAY_BETWEEN_CONNECTIONS: 300,
  TEST_DURATION: 10000 // 10 segundos
};

const stats = { backend1: 0, backend2: 0, total: 0, connected: 0 };
const connections = [];

console.log('\n🔄 TESTE RÁPIDO DE LOAD BALANCER\n');
console.log(`📡 Criando ${CONFIG.NUM_CONNECTIONS} conexões...\n`);

async function createConnection(index) {
  const socket = io(CONFIG.SERVER_URL, {
    transports: ['websocket', 'polling'],
    reconnection: false
  });

  socket.on('connect', () => {
    stats.connected++;
    process.stdout.write('█');
  });

  socket.on('dados-sensores', (data) => {
    if (data.backendId === 'backend1') stats.backend1++;
    else if (data.backendId === 'backend2') stats.backend2++;
    stats.total++;
  });

  socket.on('dados-vendas', (data) => {
    if (data.backendId === 'backend1') stats.backend1++;
    else if (data.backendId === 'backend2') stats.backend2++;
    stats.total++;
  });

  socket.on('dados-metricas', (data) => {
    if (data.backendId === 'backend1') stats.backend1++;
    else if (data.backendId === 'backend2') stats.backend2++;
    stats.total++;
  });

  connections.push(socket);
  await new Promise(resolve => setTimeout(resolve, CONFIG.DELAY_BETWEEN_CONNECTIONS));
}

async function runTest() {
  // Criar conexões
  for (let i = 0; i < CONFIG.NUM_CONNECTIONS; i++) {
    await createConnection(i + 1);
  }

  console.log('\n\n✅ Conexões criadas! Coletando dados...\n');

  // Aguardar coleta de dados
  await new Promise(resolve => setTimeout(resolve, CONFIG.TEST_DURATION));

  // Resultados
  console.log('════════════════════════════════════════════════════════════');
  console.log('📊 RESULTADOS DO TESTE:');
  console.log('════════════════════════════════════════════════════════════');
  console.log(`  Total de conexões:    ${stats.connected}`);
  console.log(`  Total de mensagens:   ${stats.total}`);
  console.log('');
  console.log('🎯 DISTRIBUIÇÃO:');
  console.log('────────────────────────────────────────────────────────────');

  const pct1 = ((stats.backend1 / stats.total) * 100).toFixed(1);
  const pct2 = ((stats.backend2 / stats.total) * 100).toFixed(1);

  const bar1 = '█'.repeat(Math.round((stats.backend1 / stats.total) * 40));
  const bar2 = '█'.repeat(Math.round((stats.backend2 / stats.total) * 40));

  console.log(`  Backend 1: [${bar1.padEnd(40, '░')}] ${stats.backend1} (${pct1}%)`);
  console.log(`  Backend 2: [${bar2.padEnd(40, '░')}] ${stats.backend2} (${pct2}%)`);
  console.log('════════════════════════════════════════════════════════════');

  const diff = Math.abs(pct1 - pct2);
  if (diff < 20) {
    console.log('✅ Load Balancer funcionando PERFEITAMENTE!');
  } else {
    console.log(`⚠️  Diferença de ${diff.toFixed(1)}% (pode ser normal em testes curtos)`);
  }

  console.log('════════════════════════════════════════════════════════════\n');

  // Fechar conexões
  for (const socket of connections) {
    socket.disconnect();
  }

  process.exit(0);
}

runTest().catch(err => {
  console.error('Erro:', err);
  process.exit(1);
});

