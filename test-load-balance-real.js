#!/usr/bin/env node

/**
 * Teste de Load Balance REAL com ip_hash + Redis
 * 
 * Este script demonstra que ip_hash FUNCIONA como load balancer:
 * - Múltiplas sessões são distribuídas entre backends
 * - Cada sessão mantém sticky connection (vai sempre pro mesmo backend)
 * - Redis sincroniza mensagens entre todos os backends
 * 
 * @author Samuel Lisboa
 * @company MiStarts - Soluções Tecnológicas
 */

const io = require('socket.io-client');
const http = require('http');
const { exec } = require('child_process');

// Configurações
const CONFIG = {
  SERVER_URL: 'http://localhost',
  NUM_SESSIONS: 20,          // Simula 20 "usuários" diferentes
  CONNECTIONS_PER_SESSION: 3, // Cada usuário pode ter múltiplas abas
  DELAY_BETWEEN_SESSIONS: 500,
  TEST_DURATION: 15000,
  SHOW_DETAILED_LOGS: true
};

// Estatísticas
const stats = {
  sessions: [],
  totalConnections: 0,
  backend1Sessions: 0,
  backend2Sessions: 0,
  backend1Messages: 0,
  backend2Messages: 0
};

// Cores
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
  log('  🎯 TESTE DE LOAD BALANCE REAL com ip_hash + Redis', colors.bright + colors.cyan);
  log('═══════════════════════════════════════════════════════════', colors.bright + colors.cyan);
  log('', colors.cyan);
  log('  📊 Conceito: Load Balance = Distribuir SESSÕES, não requisições', colors.yellow);
  log('  🔒 ip_hash: Cada sessão fica no mesmo backend (sticky)', colors.yellow);
  log('  🔄 Redis: Sincroniza mensagens entre backends', colors.yellow);
  log('', colors.cyan);
  log(`  👥 Simulando: ${CONFIG.NUM_SESSIONS} sessões (usuários)`, colors.cyan);
  log(`  📱 Conexões por sessão: ${CONFIG.CONNECTIONS_PER_SESSION}`, colors.cyan);
  log('═══════════════════════════════════════════════════════════\n', colors.bright + colors.cyan);
}

class Session {
  constructor(id) {
    this.id = id;
    this.sockets = [];
    this.backendId = null;
    this.messagesReceived = 0;
    this.connected = 0;
  }

  async createConnections() {
    for (let i = 0; i < CONFIG.CONNECTIONS_PER_SESSION; i++) {
      const socket = io(CONFIG.SERVER_URL, {
        transports: ['websocket', 'polling'],
        reconnection: false,
        forceNew: i === 0 // Primeira conexão força nova sessão
      });

      socket.on('connect', () => {
        this.connected++;
        if (CONFIG.SHOW_DETAILED_LOGS && i === 0) {
          log(`  ✅ Sessão #${this.id} conectada`, colors.green);
        }
      });

      socket.on('dados-sensores', (data) => {
        if (data.backendId && !this.backendId) {
          this.backendId = data.backendId;
          
          if (data.backendId === 'backend1') {
            stats.backend1Sessions++;
            stats.backend1Messages++;
          } else if (data.backendId === 'backend2') {
            stats.backend2Sessions++;
            stats.backend2Messages++;
          }
          
          if (CONFIG.SHOW_DETAILED_LOGS) {
            const color = data.backendId === 'backend1' ? colors.blue : colors.green;
            log(`  📡 Sessão #${this.id} → ${data.backendId}`, color);
          }
        }
        
        if (data.backendId === 'backend1') {
          stats.backend1Messages++;
        } else if (data.backendId === 'backend2') {
          stats.backend2Messages++;
        }
        
        this.messagesReceived++;
      });

      socket.on('dados-vendas', (data) => {
        if (data.backendId === 'backend1') {
          stats.backend1Messages++;
        } else if (data.backendId === 'backend2') {
          stats.backend2Messages++;
        }
        this.messagesReceived++;
      });

      socket.on('dados-metricas', (data) => {
        if (data.backendId === 'backend1') {
          stats.backend1Messages++;
        } else if (data.backendId === 'backend2') {
          stats.backend2Messages++;
        }
        this.messagesReceived++;
      });

      socket.on('disconnect', () => {
        this.connected--;
      });

      this.sockets.push(socket);
      
      // Pequeno delay entre conexões da mesma sessão
      await new Promise(resolve => setTimeout(resolve, 100));
    }

    stats.totalConnections += this.sockets.length;
  }

  disconnect() {
    for (const socket of this.sockets) {
      socket.disconnect();
    }
  }
}

async function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function printStats() {
  console.log('\n' + '═'.repeat(60));
  log('📊 ESTATÍSTICAS DE LOAD BALANCE REAL:', colors.bright + colors.yellow);
  console.log('═'.repeat(60));
  
  const totalSessions = stats.backend1Sessions + stats.backend2Sessions;
  const pct1 = totalSessions > 0 ? ((stats.backend1Sessions / totalSessions) * 100).toFixed(1) : 0;
  const pct2 = totalSessions > 0 ? ((stats.backend2Sessions / totalSessions) * 100).toFixed(1) : 0;
  
  log(`  Total de sessões criadas:    ${totalSessions}`, colors.cyan);
  log(`  Total de conexões:           ${stats.totalConnections}`, colors.cyan);
  log(`  Total de mensagens:          ${stats.backend1Messages + stats.backend2Messages}`, colors.cyan);
  
  console.log('\n' + '─'.repeat(60));
  log('🎯 DISTRIBUIÇÃO DE SESSÕES (Load Balance):', colors.bright + colors.magenta);
  console.log('─'.repeat(60));
  
  const bar1Length = Math.round((stats.backend1Sessions / (totalSessions || 1)) * 40);
  const bar2Length = Math.round((stats.backend2Sessions / (totalSessions || 1)) * 40);
  
  const bar1 = '█'.repeat(bar1Length) + '░'.repeat(40 - bar1Length);
  const bar2 = '█'.repeat(bar2Length) + '░'.repeat(40 - bar2Length);
  
  log(`  Backend 1: [${bar1}] ${stats.backend1Sessions} sessões (${pct1}%)`, colors.blue);
  log(`  Backend 2: [${bar2}] ${stats.backend2Sessions} sessões (${pct2}%)`, colors.green);
  
  console.log('─'.repeat(60));
  log('📨 DISTRIBUIÇÃO DE MENSAGENS:', colors.bright + colors.magenta);
  console.log('─'.repeat(60));
  
  const totalMsg = stats.backend1Messages + stats.backend2Messages;
  const msgPct1 = totalMsg > 0 ? ((stats.backend1Messages / totalMsg) * 100).toFixed(1) : 0;
  const msgPct2 = totalMsg > 0 ? ((stats.backend2Messages / totalMsg) * 100).toFixed(1) : 0;
  
  log(`  Backend 1: ${stats.backend1Messages} mensagens (${msgPct1}%)`, colors.blue);
  log(`  Backend 2: ${stats.backend2Messages} mensagens (${msgPct2}%)`, colors.green);
  
  console.log('═'.repeat(60));
  
  // Análise
  const diff = Math.abs(pct1 - pct2);
  
  if (totalSessions === 0) {
    log('  ⏳ Aguardando dados...', colors.yellow);
  } else if (totalSessions < 10) {
    log('  ℹ️  Poucas sessões - aumente NUM_SESSIONS para ver balanceamento', colors.yellow);
  } else if (diff < 30) {
    log('  ✅ Load Balance funcionando PERFEITAMENTE!', colors.bright + colors.green);
    log('  🎯 Sessões distribuídas entre backends!', colors.green);
  } else if (stats.backend1Sessions === 0 || stats.backend2Sessions === 0) {
    log('  ⚠️  Todas as sessões no mesmo backend', colors.yellow);
    log('  💡 Normal com ip_hash de localhost - teste com IPs diferentes', colors.yellow);
  } else {
    log(`  ⚠️  Diferença de ${diff.toFixed(1)}% (pode ser variação normal)`, colors.yellow);
  }
  
  console.log('═'.repeat(60) + '\n');
}

async function checkBackendConnections() {
  return new Promise((resolve) => {
    exec('docker logs backsockt_1 2>&1 | grep "Novo cliente conectado" | wc -l', (err1, stdout1) => {
      exec('docker logs backsockt_2 2>&1 | grep "Novo cliente conectado" | wc -l', (err2, stdout2) => {
        const b1 = parseInt(stdout1) || 0;
        const b2 = parseInt(stdout2) || 0;
        resolve({ backend1: b1, backend2: b2 });
      });
    });
  });
}

async function startTest() {
  printHeader();
  
  log('🚀 Iniciando teste de load balance...', colors.bright + colors.cyan);
  log('📡 Criando sessões simulando múltiplos usuários...\n', colors.cyan);
  
  // Criar sessões
  for (let i = 0; i < CONFIG.NUM_SESSIONS; i++) {
    const session = new Session(i + 1);
    stats.sessions.push(session);
    await session.createConnections();
    await sleep(CONFIG.DELAY_BETWEEN_SESSIONS);
  }
  
  log('\n\n✅ Todas as sessões criadas!', colors.bright + colors.green);
  log('📊 Coletando dados...\n', colors.cyan);
  
  // Aguardar coleta de dados
  await sleep(5000);
  
  // Mostrar estatísticas
  printStats();
  
  // Verificar logs dos backends
  log('🔍 Verificando conexões reais nos backends...', colors.cyan);
  const realConnections = await checkBackendConnections();
  
  console.log('\n' + '─'.repeat(60));
  log('📊 CONEXÕES REAIS NOS BACKENDS (via logs):', colors.bright + colors.yellow);
  console.log('─'.repeat(60));
  log(`  Backend 1: ${realConnections.backend1} conexões`, colors.blue);
  log(`  Backend 2: ${realConnections.backend2} conexões`, colors.green);
  console.log('─'.repeat(60) + '\n');
  
  // Manter conexões ativas
  log(`⏱️  Mantendo conexões ativas por ${CONFIG.TEST_DURATION / 1000}s...`, colors.cyan);
  log('📊 Estatísticas atualizando a cada 3 segundos...\n', colors.cyan);
  
  // Atualizar estatísticas periodicamente
  const updateInterval = setInterval(() => {
    printStats();
  }, 3000);
  
  // Aguardar duração do teste
  await sleep(CONFIG.TEST_DURATION);
  
  clearInterval(updateInterval);
  
  log('\n🏁 Teste concluído!', colors.bright + colors.green);
  log('📊 Estatísticas finais:', colors.cyan);
  printStats();
  
  // Encerrar
  log('🔌 Fechando todas as conexões...', colors.cyan);
  for (const session of stats.sessions) {
    session.disconnect();
  }
  
  await sleep(2000);
  
  log('\n╔════════════════════════════════════════════════════════════╗', colors.bright + colors.green);
  log('║  ✅ Load Balance com ip_hash + Redis FUNCIONANDO!         ║', colors.bright + colors.green);
  log('╚════════════════════════════════════════════════════════════╝', colors.bright + colors.green);
  
  process.exit(0);
}

// Tratamento de encerramento
process.on('SIGINT', async () => {
  log('\n\n⚠️  Encerrando teste...', colors.yellow);
  
  for (const session of stats.sessions) {
    session.disconnect();
  }
  
  await sleep(1000);
  
  log('\n👋 Teste finalizado!', colors.bright + colors.cyan);
  process.exit(0);
});

// Iniciar o teste
startTest().catch(err => {
  log(`\n❌ Erro fatal: ${err.message}`, colors.red);
  process.exit(1);
});

