# 🔌 Angular Socket.IO - Dashboard em Tempo Real

Projeto completo de integração entre **Angular** e **Socket.IO** para visualização de dados em tempo real com gráficos interativos.

## 📋 Descrição

Sistema de dashboard que exibe dados atualizados em tempo real através de WebSocket (Socket.IO):
- 🌡️ **Sensores**: Temperatura, umidade, pressão e luminosidade
- 💰 **Vendas**: Vendas por produto com gráficos acumulativos
- 📈 **Métricas**: Usuários ativos, requisições, CPU, memória e mais

## 🏗️ Estrutura do Projeto

```
angular-socket/
├── backsockt/              # Backend Express + Socket.IO
│   ├── server.js           # Servidor WebSocket
│   ├── package.json        # Dependências do backend
│   ├── README.md           # Documentação do backend
│   ├── INTEGRATION.md      # Guia de integração
│   └── test-client.html    # Cliente de teste HTML
│
└── app-angular-socket/     # Frontend Angular
    ├── src/
    │   └── app/
    │       ├── services/
    │       │   └── socket.service.ts      # Serviço Socket.IO
    │       └── components/
    │           └── dashboard/
    │               ├── dashboard.component.ts    # Lógica do dashboard
    │               ├── dashboard.component.html  # Template
    │               └── dashboard.component.css   # Estilos
    └── package.json
```

## 🚀 Como Executar

### Pré-requisitos

- Node.js 18+ instalado
- npm ou yarn

### 1️⃣ Instalar Dependências

#### Backend:
```bash
cd backsockt
npm install
```

#### Frontend:
```bash
cd app-angular-socket
npm install
```

### 2️⃣ Iniciar os Servidores

Você precisa de **2 terminais** abertos.

#### Terminal 1 - Backend (Socket.IO):
```bash
cd backsockt
npm start
```
✅ Servidor rodando em: `http://localhost:3000`

#### Terminal 2 - Frontend (Angular):
```bash
cd app-angular-socket
ng serve
```
✅ App rodando em: `http://localhost:4200`

### 3️⃣ Acessar o Dashboard

Abra seu navegador em: **http://localhost:4200**

Você verá:
- ✅ Dashboard com gráficos atualizando em tempo real
- ✅ Indicador de conexão (verde = conectado)
- ✅ Dados de sensores, vendas e métricas

## 📊 Funcionalidades

### Backend (Socket.IO)

#### Eventos Emitidos:
| Evento | Frequência | Descrição |
|--------|-----------|-----------|
| `historico-sensores` | Ao conectar | 20 leituras iniciais |
| `historico-vendas` | Ao conectar | 15 vendas iniciais |
| `historico-metricas` | Ao conectar | 20 métricas iniciais |
| `dados-sensores` | 2 segundos | Dados atualizados |
| `dados-vendas` | 3 segundos | Nova venda |
| `dados-metricas` | 1.5 segundos | Métricas atualizadas |

#### Eventos Recebidos:
| Evento | Parâmetro | Descrição |
|--------|-----------|-----------|
| `solicitar-dados` | 'sensores', 'vendas' ou 'metricas' | Solicita dados sob demanda |

### Frontend (Angular)

#### Componentes:
- **SocketService**: Gerencia conexão WebSocket
- **DashboardComponent**: Exibe gráficos e métricas
- **ng2-charts**: Biblioteca de gráficos (Chart.js)

#### Gráficos:
1. **Gráfico de Linha**: Temperatura e Umidade em tempo real
2. **Gráfico de Barras**: Vendas acumuladas por produto
3. **Painel de Métricas**: CPU, Memória, Usuários, etc.

## 🧪 Testar sem Angular

Se quiser testar apenas o backend, abra o arquivo `test-client.html` no navegador:

```bash
cd backsockt
# Abra test-client.html no navegador
```

Você verá uma interface HTML simples com os dados em tempo real.

## 🔧 Tecnologias Utilizadas

### Backend
- **Express** 4.18.2
- **Socket.IO** 4.6.1
- **CORS** 2.8.5
- **Node.js** 18+

### Frontend
- **Angular** 20.1.0 (Standalone Components)
- **Socket.IO Client** 4.6.0
- **ng2-charts** (Chart.js)
- **RxJS** 7.8.0
- **TypeScript** 5.8.2

## 📚 Documentação Adicional

- 📖 [Documentação do Backend](./backsockt/README.md)
- 🔌 [Guia de Integração](./backsockt/INTEGRATION.md)

## 🎨 Screenshots

### Dashboard Principal
- Gráficos atualizando em tempo real
- Status de conexão visível
- Design moderno e responsivo
- Animações suaves

## 🛠️ Desenvolvimento

### Estrutura de Dados

#### Sensores:
```typescript
{
  timestamp: string;
  temperatura: string;  // °C
  umidade: string;      // %
  pressao: string;      // hPa
  luminosidade: number; // lux
}
```

#### Vendas:
```typescript
{
  timestamp: string;
  produto: string;
  quantidade: number;
  valor: string;        // R$
  vendedor: string;
}
```

#### Métricas:
```typescript
{
  timestamp: string;
  usuariosAtivos: number;
  requisicoesPorMinuto: number;
  tempoResposta: string;  // ms
  taxaErro: string;       // %
  cpuUsage: string;       // %
  memoryUsage: string;    // %
}
```

## 🔒 Configuração CORS

O backend está configurado para aceitar conexões de:
- `http://localhost:4200` (Angular padrão)

Para mudar, edite em `backsockt/server.js`:
```javascript
const io = socketIo(server, {
  cors: {
    origin: "http://localhost:4200", // Mude aqui
    methods: ["GET", "POST"],
    credentials: true
  }
});
```

## 📝 Scripts Disponíveis

### Backend (backsockt):
- `npm start` - Inicia o servidor
- `npm run dev` - Modo desenvolvimento com nodemon

### Frontend (app-angular-socket):
- `ng serve` ou `npm start` - Inicia servidor de desenvolvimento
- `ng build` - Build de produção
- `ng test` - Testes unitários

## 🐛 Troubleshooting

### Backend não conecta:
1. Verifique se a porta 3000 está livre
2. Execute `npm install` novamente
3. Verifique logs no console

### Frontend não recebe dados:
1. Confirme que o backend está rodando
2. Verifique a URL no `socket.service.ts` (deve ser `http://localhost:3000`)
3. Abra o console do navegador (F12) para ver logs
4. Verifique se há erros de CORS

### Gráficos não aparecem:
1. Limpe o cache do navegador
2. Execute `npm install` no frontend
3. Verifique se `ng2-charts` foi instalado corretamente

## 🚦 Status dos Servidores

Para verificar se os servidores estão rodando:

```bash
# Linux/Mac
ss -tlnp | grep -E ":(3000|4200)"

# Ou
ps aux | grep -E "(node server.js|ng serve)"
```

## 📦 Dependências Principais

```json
// Backend
{
  "express": "^4.18.2",
  "socket.io": "^4.6.1",
  "cors": "^2.8.5"
}

// Frontend
{
  "@angular/core": "^20.1.0",
  "socket.io-client": "^4.6.0",
  "ng2-charts": "latest",
  "chart.js": "latest"
}
```

## 🎯 Próximos Passos

- [ ] Adicionar autenticação JWT
- [ ] Persistir dados em MongoDB
- [ ] Adicionar mais tipos de gráficos
- [ ] Implementar temas (claro/escuro)
- [ ] Deploy em produção

## 📄 Licença

ISC

---

## 👨‍💻 Autor & Créditos

<div align="center">

### **Samuel Lisboa**

**MiStarts - Soluções Tecnológicas**

🌐 [mistarts.com.br](https://mistarts.com.br)

📧 [samuellisboa97@gmail.com](mailto:samuellisboa97@gmail.com)

📱 [+55 75 99846 0383](tel:+5575998460383)

---

*Desenvolvido com ❤️ usando Angular e Socket.IO*

</div>

---

**🔥 Dica**: Mantenha ambos os servidores rodando para aproveitar a experiência completa do dashboard em tempo real!