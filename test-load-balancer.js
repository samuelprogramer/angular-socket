#!/usr/bin/env node

/**
 * Script de Teste de Load Balancer
 * Cria múltiplas conexões Socket.IO para testar o balanceamento de carga
 * 
 * @author Samuel Lisboa
 * @company MiStarts - Soluções Tecnológicas
 */

const io = require('socket.io-client');

// Configurações
const CONFIG = {
  SERVER_URL: 'http://localhost',
  NUM_CONNECTIONS: 2000,
  DELAY_BETWEEN_CONNECTIONS: 100, // ms
  SHOW_DETAILED_LOGS: false
};

// Estatísticas
const stats = {
  backend1: 0,
  backend2: 0,
  total: 0,
  connected: 0,
  disconnected: 0,
  errors: 0
};

const connections = [];

// Cores para terminal
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  green: '\x1b[32m',
  blue: '\x1b[34m',
  yellow: '\x1b[33m',
  red: '\x1b[31m',
  cyan: '\x1b[36m',
  magenta: '\x1b[35m'
};

function log(message, color = colors.reset) {
  console.log(`${color}${message}${colors.reset}`);
}

function printHeader() {
  console.clear();
  log('═══════════════════════════════════════════════════════════', colors.bright + colors.cyan);
  log('  🔄 TESTE DE LOAD BALANCER - Socket.IO com Redis', colors.bright + colors.cyan);
  log('═══════════════════════════════════════════════════════════', colors.bright + colors.cyan);
  log(`  🌐 Servidor: ${CONFIG.SERVER_URL}`, colors.cyan);
  log(`  📊 Conexões: ${CONFIG.NUM_CONNECTIONS}`, colors.cyan);
  log(`  ⏱️  Delay: ${CONFIG.DELAY_BETWEEN_CONNECTIONS}ms`, colors.cyan);
  log('═══════════════════════════════════════════════════════════\n', colors.bright + colors.cyan);
}

function printStats() {
  console.log('\n' + '─'.repeat(60));
  log('📊 ESTATÍSTICAS EM TEMPO REAL:', colors.bright + colors.yellow);
  console.log('─'.repeat(60));
  
  const backend1Percent = stats.total > 0 ? ((stats.backend1 / stats.total) * 100).toFixed(1) : 0;
  const backend2Percent = stats.total > 0 ? ((stats.backend2 / stats.total) * 100).toFixed(1) : 0;
  
  log(`  🟢 Conectados:      ${stats.connected}`, colors.green);
  log(`  🔴 Desconectados:   ${stats.disconnected}`, colors.red);
  log(`  ❌ Erros:           ${stats.errors}`, colors.red);
  log(`  📈 Total de dados:  ${stats.total}`, colors.cyan);
  
  console.log('\n' + '─'.repeat(60));
  log('🎯 DISTRIBUIÇÃO POR BACKEND:', colors.bright + colors.magenta);
  console.log('─'.repeat(60));
  
  const bar1Length = Math.round((stats.backend1 / (stats.total || 1)) * 40);
  const bar2Length = Math.round((stats.backend2 / (stats.total || 1)) * 40);
  
  const bar1 = '█'.repeat(bar1Length) + '░'.repeat(40 - bar1Length);
  const bar2 = '█'.repeat(bar2Length) + '░'.repeat(40 - bar2Length);
  
  log(`  📡 Backend 1: [${bar1}] ${stats.backend1} (${backend1Percent}%)`, colors.blue);
  log(`  📡 Backend 2: [${bar2}] ${stats.backend2} (${backend2Percent}%)`, colors.green);
  
  console.log('─'.repeat(60));
  
  if (stats.total > 0) {
    if (Math.abs(backend1Percent - backend2Percent) < 20) {
      log('  ✅ Load Balancer funcionando PERFEITAMENTE!', colors.bright + colors.green);
    } else {
      log('  ⚠️  Distribuição desbalanceada (pode ser temporário)', colors.yellow);
    }
  }
  
  console.log('─'.repeat(60) + '\n');
}

function createConnection(index) {
  return new Promise((resolve) => {
    const socket = io(CONFIG.SERVER_URL, {
      transports: ['websocket', 'polling'],
      reconnection: false
    });

    const connectionData = {
      id: index,
      socket,
      backendId: null,
      messagesReceived: 0,
      startTime: Date.now()
    };

    socket.on('connect', () => {
      stats.connected++;
      
      if (CONFIG.SHOW_DETAILED_LOGS) {
        log(`  ✅ Conexão #${index} estabelecida (ID: ${socket.id})`, colors.green);
      } else {
        process.stdout.write(colors.green + '█' + colors.reset);
      }
    });

    // Capturar dados de sensores
    socket.on('dados-sensores', (data) => {
      if (data.backendId) {
        connectionData.backendId = data.backendId;
        if (data.backendId === 'backend1') {
          stats.backend1++;
        } else if (data.backendId === 'backend2') {
          stats.backend2++;
        }
        stats.total++;
      }
      connectionData.messagesReceived++;
    });

    // Capturar dados de vendas
    socket.on('dados-vendas', (data) => {
      if (data.backendId) {
        if (!connectionData.backendId) {
          connectionData.backendId = data.backendId;
        }
        if (data.backendId === 'backend1') {
          stats.backend1++;
        } else if (data.backendId === 'backend2') {
          stats.backend2++;
        }
        stats.total++;
      }
      connectionData.messagesReceived++;
    });

    // Capturar dados de métricas
    socket.on('dados-metricas', (data) => {
      if (data.backendId) {
        if (!connectionData.backendId) {
          connectionData.backendId = data.backendId;
        }
        if (data.backendId === 'backend1') {
          stats.backend1++;
        } else if (data.backendId === 'backend2') {
          stats.backend2++;
        }
        stats.total++;
      }
      connectionData.messagesReceived++;
    });

    socket.on('disconnect', () => {
      stats.connected--;
      stats.disconnected++;
      
      if (CONFIG.SHOW_DETAILED_LOGS) {
        log(`  ❌ Conexão #${index} desconectada`, colors.red);
      }
    });

    socket.on('connect_error', (error) => {
      stats.errors++;
      
      if (CONFIG.SHOW_DETAILED_LOGS) {
        log(`  ⚠️  Erro na conexão #${index}: ${error.message}`, colors.red);
      }
    });

    connections.push(connectionData);
    resolve(connectionData);
  });
}

async function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function startTest() {
  printHeader();
  
  log('🚀 Iniciando teste de carga...', colors.bright + colors.cyan);
  log(`📡 Criando ${CONFIG.NUM_CONNECTIONS} conexões...\n`, colors.cyan);
  
  // Criar conexões progressivamente
  for (let i = 0; i < CONFIG.NUM_CONNECTIONS; i++) {
    await createConnection(i + 1);
    await sleep(CONFIG.DELAY_BETWEEN_CONNECTIONS);
  }
  
  log('\n\n✅ Todas as conexões criadas!', colors.bright + colors.green);
  log('📊 Coletando dados em tempo real...\n', colors.cyan);
  
  // Atualizar estatísticas a cada 2 segundos
  setInterval(() => {
    printStats();
  }, 2000);
  
  // Mostrar estatísticas iniciais após 3 segundos
  setTimeout(() => {
    printStats();
  }, 3000);
}

// Tratamento de encerramento
process.on('SIGINT', async () => {
  log('\n\n⚠️  Encerrando teste...', colors.yellow);
  
  log('🔌 Fechando todas as conexões...', colors.cyan);
  for (const conn of connections) {
    if (conn.socket.connected) {
      conn.socket.disconnect();
    }
  }
  
  await sleep(1000);
  
  log('\n📊 RELATÓRIO FINAL:', colors.bright + colors.yellow);
  console.log('═══════════════════════════════════════════════════════════');
  log(`  Total de conexões criadas: ${CONFIG.NUM_CONNECTIONS}`, colors.cyan);
  log(`  Total de dados recebidos: ${stats.total}`, colors.cyan);
  log(`  Backend 1: ${stats.backend1} mensagens`, colors.blue);
  log(`  Backend 2: ${stats.backend2} mensagens`, colors.green);
  log(`  Erros: ${stats.errors}`, stats.errors > 0 ? colors.red : colors.green);
  console.log('═══════════════════════════════════════════════════════════');
  
  const balanceRatio = stats.backend2 > 0 ? (stats.backend1 / stats.backend2).toFixed(2) : 'N/A';
  log(`\n🎯 Proporção de balanceamento: ${balanceRatio}:1`, colors.bright + colors.magenta);
  
  if (Math.abs(stats.backend1 - stats.backend2) < stats.total * 0.2) {
    log('✅ Load Balancer está funcionando PERFEITAMENTE!', colors.bright + colors.green);
  } else {
    log('⚠️  Há um desequilíbrio na distribuição', colors.yellow);
  }
  
  log('\n👋 Teste finalizado!', colors.bright + colors.cyan);
  process.exit(0);
});

// Iniciar o teste
startTest().catch(err => {
  log(`\n❌ Erro fatal: ${err.message}`, colors.red);
  process.exit(1);
});

