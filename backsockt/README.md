# Backend Socket.IO - Dados em Tempo Real

Backend Express com Socket.IO para enviar dados em tempo real para aplicações Angular.

## 📋 Funcionalidades

- ✅ Envio de dados de **sensores** (temperatura, umidade, pressão, luminosidade)
- ✅ Envio de dados de **vendas** (produto, quantidade, valor, vendedor)
- ✅ Envio de **métricas** (usuários ativos, requisições, tempo de resposta, CPU, memória)
- ✅ Histórico inicial ao conectar
- ✅ Atualizações em tempo real via WebSocket
- ✅ Configuração CORS para Angular

## 🚀 Como usar

### 1. Instalar dependências

```bash
npm install
```

### 2. Executar o servidor

#### Modo normal:
```bash
npm start
```

#### Modo desenvolvimento (com auto-reload):
```bash
npm run dev
```

O servidor iniciará na porta **3000**: `http://localhost:3000`

## 📡 Eventos Socket.IO

### Eventos enviados pelo servidor:

| Evento | Frequência | Descrição |
|--------|-----------|-----------|
| `historico-sensores` | Ao conectar | Histórico inicial com 20 leituras |
| `historico-vendas` | Ao conectar | Histórico inicial com 15 vendas |
| `historico-metricas` | Ao conectar | Histórico inicial com 20 métricas |
| `dados-sensores` | A cada 2s | Dados atualizados dos sensores |
| `dados-vendas` | A cada 3s | Nova venda registrada |
| `dados-metricas` | A cada 1.5s | Métricas do sistema atualizadas |

### Eventos aceitos do cliente:

| Evento | Parâmetro | Descrição |
|--------|-----------|-----------|
| `solicitar-dados` | `'sensores'`, `'vendas'` ou `'metricas'` | Solicita dados sob demanda |

## 📊 Estrutura dos Dados

### Dados de Sensores
```json
{
  "timestamp": "2025-10-08T10:30:00.000Z",
  "temperatura": "25.43",
  "umidade": "62.18",
  "pressao": "1015.24",
  "luminosidade": 750
}
```

### Dados de Vendas
```json
{
  "timestamp": "2025-10-08T10:30:00.000Z",
  "produto": "Produto A",
  "quantidade": 25,
  "valor": "234.50",
  "vendedor": "Vendedor 3"
}
```

### Dados de Métricas
```json
{
  "timestamp": "2025-10-08T10:30:00.000Z",
  "usuariosAtivos": 325,
  "requisicoesPorMinuto": 850,
  "tempoResposta": "125.34",
  "taxaErro": "2.15",
  "cpuUsage": "45.67",
  "memoryUsage": "62.89"
}
```

## 🔌 Integração com Angular

No seu componente Angular, use o cliente Socket.IO:

```typescript
import { io, Socket } from 'socket.io-client';

export class DashboardComponent {
  private socket: Socket;

  ngOnInit() {
    this.socket = io('http://localhost:3000');
    
    // Receber histórico inicial
    this.socket.on('historico-sensores', (dados) => {
      console.log('Histórico de sensores:', dados);
    });
    
    // Receber dados em tempo real
    this.socket.on('dados-sensores', (dados) => {
      console.log('Novos dados de sensores:', dados);
      // Atualizar gráfico aqui
    });
  }
  
  ngOnDestroy() {
    this.socket.disconnect();
  }
}
```

## 📦 Dependências

- **express**: Framework web
- **socket.io**: WebSocket em tempo real
- **cors**: Permitir requisições cross-origin
- **nodemon**: Auto-reload em desenvolvimento

## 🛠️ Configuração

Para mudar a porta do servidor, defina a variável de ambiente `PORT`:

```bash
PORT=4000 npm start
```

Para mudar a URL do Angular (CORS), edite em `server.js`:

```javascript
const io = socketIo(server, {
  cors: {
    origin: "http://localhost:4200", // Mude aqui
    methods: ["GET", "POST"],
    credentials: true
  }
});
```

## 📝 Notas

- Os dados são gerados aleatoriamente para simulação
- Cada cliente conectado recebe seus próprios intervalos de atualização
- Os intervalos são limpos automaticamente ao desconectar

---

## 👨‍💻 Autor & Créditos

**Samuel Lisboa**  
**MiStarts - Soluções Tecnológicas**

- 🌐 Website: [mistarts.com.br](https://mistarts.com.br)
- 📧 Email: [samuellisboa97@gmail.com](mailto:samuellisboa97@gmail.com)
- 📱 Telefone: [+55 75 99846 0383](tel:+5575998460383)

*Desenvolvido com ❤️ usando Express e Socket.IO*
