/**
 * Backend Socket.IO - Servidor de Dados em Tempo Real
 * 
 * @author Samuel Lisboa
 * @company MiStarts - Soluções Tecnológicas
 * @website https://mistarts.com.br
 * @email samuellisboa97@gmail.com
 * @phone +55 75 99846 0383
 * 
 * @description
 * Servidor Express com Socket.IO que emite dados simulados de sensores,
 * vendas e métricas em tempo real para aplicações cliente
 * 
 * @version 1.0.0
 * @license ISC
 */

const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');

const app = express();
const server = http.createServer(app);

// Configuração CORS para permitir conexão do Angular
const io = socketIo(server, {
  cors: {
    origin: ["http://localhost:4200", "http://localhost"], // URL padrão do Angular e Nginx
    methods: ["GET", "POST"],
    credentials: true
  }
});

app.use(cors());
app.use(express.json());

// Rota de teste
app.get('/', (req, res) => {
  res.json({ message: 'Backend Socket.IO está rodando!' });
});

// Funções para gerar dados simulados
function gerarDadosSensores() {
  return {
    timestamp: new Date().toISOString(),
    temperatura: (20 + Math.random() * 10).toFixed(2),
    umidade: (40 + Math.random() * 40).toFixed(2),
    pressao: (1000 + Math.random() * 30).toFixed(2),
    luminosidade: Math.floor(Math.random() * 1000)
  };
}

function gerarDadosVendas() {
  const produtos = ['Produto A', 'Produto B', 'Produto C', 'Produto D', 'Produto E'];
  return {
    timestamp: new Date().toISOString(),
    produto: produtos[Math.floor(Math.random() * produtos.length)],
    quantidade: Math.floor(Math.random() * 50) + 1,
    valor: (Math.random() * 500 + 50).toFixed(2),
    vendedor: `Vendedor ${Math.floor(Math.random() * 5) + 1}`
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
    memoryUsage: (Math.random() * 100).toFixed(2)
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

// Conexão Socket.IO
io.on('connection', (socket) => {
  const backendId = process.env.BACKEND_ID || 'unknown';
  console.log(`✅ [${backendId}] Novo cliente conectado: ${socket.id}`);
  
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
    const backendId = process.env.BACKEND_ID || 'unknown';
    console.log(`❌ [${backendId}] Cliente desconectado: ${socket.id}`);
    clearInterval(intervalSensores);
    clearInterval(intervalVendas);
    clearInterval(intervalMetricas);
  });
  
  // Eventos personalizados do cliente
  socket.on('solicitar-dados', (tipo) => {
    const backendId = process.env.BACKEND_ID || 'unknown';
    console.log(`📊 [${backendId}] Cliente ${socket.id} solicitou dados: ${tipo}`);
    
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

const PORT = process.env.PORT || 3000;

server.listen(PORT, () => {
  console.log(`🚀 Servidor rodando na porta ${PORT}`);
  console.log(`📡 Socket.IO pronto para conexões`);
  console.log(`🌐 URL: http://localhost:${PORT}`);
});
