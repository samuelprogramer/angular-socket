/**
 * Backend Socket.IO - Servidor de Dados em Tempo Real com Redis Adapter
 * 
 * @author Samuel Lisboa
 * @company MiStarts - Soluções Tecnológicas
 * @website https://mistarts.com.br
 * @email samuellisboa97@gmail.com
 * @phone +55 75 99846 0383
 * 
 * @description
 * Servidor Express com Socket.IO que emite dados simulados de sensores,
 * vendas e métricas em tempo real. Usa Redis para sincronização entre instâncias.
 * 
 * @version 1.1.0
 * @license ISC
 */

const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const { createClient } = require('redis');
const { createAdapter } = require('@socket.io/redis-adapter');

const app = express();
const server = http.createServer(app);

// Configurações de ambiente
const PORT = process.env.PORT || 3000;
const BACKEND_ID = process.env.BACKEND_ID || 'unknown';
const REDIS_HOST = process.env.REDIS_HOST || 'localhost';
const REDIS_PORT = process.env.REDIS_PORT || 6379;
const REDIS_MAX_RETRIES = parseInt(process.env.REDIS_MAX_RETRIES || '10');
const REDIS_CONNECT_TIMEOUT = parseInt(process.env.REDIS_CONNECT_TIMEOUT || '10000');

// Configuração CORS para permitir conexão do Angular
const io = socketIo(server, {
  cors: {
    origin: ["http://localhost:4200", "http://localhost"],
    methods: ["GET", "POST"],
    credentials: true
  }
});

app.use(cors());
app.use(express.json());

// ============================================
// CONFIGURAÇÃO SEGURA DO REDIS ADAPTER
// ============================================

let redisConnected = false;
let pubClient, subClient;

async function setupRedisAdapter() {
  try {
    console.log(`🔄 [${BACKEND_ID}] Conectando ao Redis em ${REDIS_HOST}:${REDIS_PORT}...`);

    // Configuração do cliente Redis com retry exponencial
    const redisConfig = {
      socket: {
        host: REDIS_HOST,
        port: REDIS_PORT,
        connectTimeout: REDIS_CONNECT_TIMEOUT,
        reconnectStrategy: (retries) => {
          if (retries > REDIS_MAX_RETRIES) {
            console.error(`❌ [${BACKEND_ID}] Redis: Máximo de tentativas (${REDIS_MAX_RETRIES}) excedido`);
            return new Error('Redis max retries exceeded');
          }
          const delay = Math.min(retries * 100, 3000);
          console.log(`⏳ [${BACKEND_ID}] Redis: Tentativa ${retries}/${REDIS_MAX_RETRIES} em ${delay}ms...`);
          return delay;
        }
      }
    };

    // Criar clientes pub/sub
    pubClient = createClient(redisConfig);
    subClient = pubClient.duplicate();

    // Tratamento de erros
    pubClient.on('error', (err) => {
      console.error(`❌ [${BACKEND_ID}] Redis PubClient erro:`, err.message);
      redisConnected = false;
    });

    subClient.on('error', (err) => {
      console.error(`❌ [${BACKEND_ID}] Redis SubClient erro:`, err.message);
      redisConnected = false;
    });

    pubClient.on('connect', () => {
      console.log(`✅ [${BACKEND_ID}] Redis PubClient conectado`);
    });

    subClient.on('connect', () => {
      console.log(`✅ [${BACKEND_ID}] Redis SubClient conectado`);
    });

    pubClient.on('ready', () => {
      console.log(`🟢 [${BACKEND_ID}] Redis PubClient pronto`);
      redisConnected = true;
    });

    subClient.on('ready', () => {
      console.log(`🟢 [${BACKEND_ID}] Redis SubClient pronto`);
      redisConnected = true;
    });

    // Conectar ambos os clientes
    await Promise.all([pubClient.connect(), subClient.connect()]);

    // Configurar adapter do Socket.IO
    io.adapter(createAdapter(pubClient, subClient));

    console.log(`✅ [${BACKEND_ID}] Redis Adapter configurado com sucesso`);
    console.log(`🔄 [${BACKEND_ID}] Sincronização entre instâncias ATIVA`);
    
    return true;
  } catch (error) {
    console.error(`❌ [${BACKEND_ID}] Falha ao configurar Redis Adapter:`, error.message);
    console.warn(`⚠️  [${BACKEND_ID}] Servidor continuará SEM sincronização entre instâncias`);
    return false;
  }
}

// Inicializar Redis Adapter
setupRedisAdapter().catch(err => {
  console.error(`❌ [${BACKEND_ID}] Erro crítico no Redis:`, err);
});

// ============================================
// ROTAS HTTP
// ============================================

app.get('/', (req, res) => {
  res.json({ 
    message: 'Backend Socket.IO está rodando!',
    backendId: BACKEND_ID,
    redisConnected,
    timestamp: new Date().toISOString()
  });
});

app.get('/health', (req, res) => {
  const health = {
    status: 'ok',
    backendId: BACKEND_ID,
    redis: redisConnected ? 'connected' : 'disconnected',
    uptime: process.uptime(),
    timestamp: new Date().toISOString()
  };
  res.status(redisConnected ? 200 : 503).json(health);
});

// ============================================
// FUNÇÕES DE GERAÇÃO DE DADOS
// ============================================

function gerarDadosSensores() {
  return {
    timestamp: new Date().toISOString(),
    temperatura: (20 + Math.random() * 10).toFixed(2),
    umidade: (40 + Math.random() * 40).toFixed(2),
    pressao: (1000 + Math.random() * 30).toFixed(2),
    luminosidade: Math.floor(Math.random() * 1000),
    backendId: BACKEND_ID
  };
}

function gerarDadosVendas() {
  const produtos = ['Produto A', 'Produto B', 'Produto C', 'Produto D', 'Produto E'];
  return {
    timestamp: new Date().toISOString(),
    produto: produtos[Math.floor(Math.random() * produtos.length)],
    quantidade: Math.floor(Math.random() * 50) + 1,
    valor: (Math.random() * 500 + 50).toFixed(2),
    vendedor: `Vendedor ${Math.floor(Math.random() * 5) + 1}`,
    backendId: BACKEND_ID
  };
}

function gerarMetricas() {
  return {
    timestamp: new Date().toISOString(),
    usuariosAtivos: Math.floor(Math.random() * 500) + 100,
    requisicoesPorMinuto: Math.floor(Math.random() * 1000) + 200,
    tempoResposta: (Math.random() * 200 + 50).toFixed(2),
    taxaErro: (Math.random() * 5).toFixed(2),
    cpuUsage: (Math.random() * 100).toFixed(2),
    memoryUsage: (Math.random() * 100).toFixed(2),
    backendId: BACKEND_ID
  };
}

// Histórico inicial para novos clientes
function gerarHistoricoInicial(tipo, quantidade = 10) {
  const historico = [];
  const agora = Date.now();
  
  for (let i = quantidade - 1; i >= 0; i--) {
    const timestamp = new Date(agora - (i * 2000));
    let dados;
    
    switch(tipo) {
      case 'sensores':
        dados = gerarDadosSensores();
        break;
      case 'vendas':
        dados = gerarDadosVendas();
        break;
      case 'metricas':
        dados = gerarMetricas();
        break;
    }
    
    dados.timestamp = timestamp.toISOString();
    historico.push(dados);
  }
  
  return historico;
}

// ============================================
// SOCKET.IO CONNECTIONS
// ============================================

io.on('connection', (socket) => {
  console.log(`✅ [${BACKEND_ID}] Novo cliente conectado: ${socket.id}`);
  
  // Enviar histórico inicial ao cliente
  socket.emit('historico-sensores', gerarHistoricoInicial('sensores', 20));
  socket.emit('historico-vendas', gerarHistoricoInicial('vendas', 15));
  socket.emit('historico-metricas', gerarHistoricoInicial('metricas', 20));
  
  // Intervalos para enviar dados em tempo real
  
  // Sensores - atualiza a cada 2 segundos
  const intervalSensores = setInterval(() => {
    const dadosSensores = gerarDadosSensores();
    socket.emit('dados-sensores', dadosSensores);
  }, 2000);
  
  // Vendas - atualiza a cada 3 segundos
  const intervalVendas = setInterval(() => {
    const dadosVendas = gerarDadosVendas();
    socket.emit('dados-vendas', dadosVendas);
  }, 3000);
  
  // Métricas - atualiza a cada 1.5 segundos
  const intervalMetricas = setInterval(() => {
    const dadosMetricas = gerarMetricas();
    socket.emit('dados-metricas', dadosMetricas);
  }, 1500);
  
  // Limpar intervalos quando o cliente desconectar
  socket.on('disconnect', () => {
    console.log(`❌ [${BACKEND_ID}] Cliente desconectado: ${socket.id}`);
    clearInterval(intervalSensores);
    clearInterval(intervalVendas);
    clearInterval(intervalMetricas);
  });
  
  // Eventos personalizados do cliente
  socket.on('solicitar-dados', (tipo) => {
    console.log(`📊 [${BACKEND_ID}] Cliente ${socket.id} solicitou dados: ${tipo}`);
    
    switch(tipo) {
      case 'sensores':
        socket.emit('dados-sensores', gerarDadosSensores());
        break;
      case 'vendas':
        socket.emit('dados-vendas', gerarDadosVendas());
        break;
      case 'metricas':
        socket.emit('dados-metricas', gerarMetricas());
        break;
      default:
        socket.emit('erro', { message: 'Tipo de dados desconhecido' });
    }
  });
});

// ============================================
// GRACEFUL SHUTDOWN
// ============================================

async function gracefulShutdown(signal) {
  console.log(`\n⚠️  [${BACKEND_ID}] Recebido sinal ${signal}, encerrando...`);
  
  try {
    // Fechar servidor HTTP
    server.close(() => {
      console.log(`✅ [${BACKEND_ID}] Servidor HTTP fechado`);
    });
    
    // Fechar conexões Socket.IO
    io.close(() => {
      console.log(`✅ [${BACKEND_ID}] Socket.IO fechado`);
    });
    
    // Fechar clientes Redis
    if (pubClient) await pubClient.quit();
    if (subClient) await subClient.quit();
    console.log(`✅ [${BACKEND_ID}] Redis desconectado`);
    
    process.exit(0);
  } catch (error) {
    console.error(`❌ [${BACKEND_ID}] Erro no shutdown:`, error);
    process.exit(1);
  }
}

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// ============================================
// INICIAR SERVIDOR
// ============================================

server.listen(PORT, () => {
  console.log(`🚀 [${BACKEND_ID}] Servidor rodando na porta ${PORT}`);
  console.log(`📡 [${BACKEND_ID}] Socket.IO pronto para conexões`);
  console.log(`🌐 [${BACKEND_ID}] URL: http://localhost:${PORT}`);
  console.log(`🔒 [${BACKEND_ID}] Modo: ${process.env.NODE_ENV || 'development'}`);
});
