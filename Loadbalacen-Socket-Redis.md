Vamos implementar **Redis como adapter do Socket.IO** para que os múltiplos backends possam compartilhar sessões e mensagens.


Você precisa do **Redis como adapter do Socket.IO** para que:
1. Os 2 backends (backsockt1 e backsockt2) compartilhem as sessões dos clientes
2. Quando um cliente conecta no backend1 e depois é redirecionado para backend2, o backend2 saiba o estado/dados daquele cliente
3. Broadcast de mensagens funcione entre todas as instâncias

## 📋 Aqui está a solução completa:

### **1. Adicionar Redis ao `docker-compose.yml`**

```yaml
# ... código existente ...

  redis:
    image: redis:7-alpine
    container_name: redis_adapter
    restart: always
    ports:
      - "6379:6379"
    networks:
      - angular-socket-network
    command: redis-server --appendonly yes
    volumes:
      - redis_data:/data

  backsockt1:
    build:
      context: ../
      dockerfile: docker/backsockt/Dockerfile
    container_name: backsockt_1
    restart: always
    environment:
      - PORT=3001
      - NODE_ENV=production
      - BACKEND_ID=backend1
      - REDIS_HOST=redis
      - REDIS_PORT=6379
    depends_on:
      - redis
    networks:
      - angular-socket-network

  backsockt2:
    build:
      context: ../
      dockerfile: docker/backsockt/Dockerfile
    container_name: backsockt_2
    restart: always
    environment:
      - PORT=3002
      - NODE_ENV=production
      - BACKEND_ID=backend2
      - REDIS_HOST=redis
      - REDIS_PORT=6379
    depends_on:
      - redis
    networks:
      - angular-socket-network

# ... resto do código ...

volumes:
  redis_data:
    driver: local
```

### **2. Atualizar `backsockt/package.json`**

```json
{
  "name": "backsockt",
  "version": "1.0.0",
  "description": "Backend Express com Socket.IO para dados em tempo real",
  "main": "server.js",
  "scripts": {
    "start": "node server.js",
    "dev": "nodemon server.js"
  },
  "keywords": ["socket.io", "express", "real-time"],
  "author": {
    "name": "Samuel Lisboa",
    "email": "samuellisboa97@gmail.com",
    "url": "https://mistarts.com.br"
  },
  "company": "MiStarts - Soluções Tecnológicas",
  "license": "ISC",
  "dependencies": {
    "express": "^4.18.2",
    "socket.io": "^4.6.1",
    "cors": "^2.8.5",
    "@socket.io/redis-adapter": "^8.2.1",
    "redis": "^4.6.7"
  },
  "devDependencies": {
    "nodemon": "^3.0.1"
  }
}
```

### **3. Modificar `backsockt/server.js`** 

Adicione após as importações iniciais:

```javascript
const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const { createClient } = require('redis');
const { createAdapter } = require('@socket.io/redis-adapter');

const app = express();
const server = http.createServer(app);

// Configuração CORS para permitir conexão do Angular
const io = socketIo(server, {
  cors: {
    origin: ["http://localhost:4200", "http://localhost"], 
    methods: ["GET", "POST"],
    credentials: true
  }
});

// Configurar Redis Adapter
const REDIS_HOST = process.env.REDIS_HOST || 'localhost';
const REDIS_PORT = process.env.REDIS_PORT || 6379;
const BACKEND_ID = process.env.BACKEND_ID || 'unknown';

const pubClient = createClient({ 
  socket: {
    host: REDIS_HOST,
    port: REDIS_PORT
  }
});

const subClient = pubClient.duplicate();

Promise.all([pubClient.connect(), subClient.connect()])
  .then(() => {
    io.adapter(createAdapter(pubClient, subClient));
    console.log(`✅ [${BACKEND_ID}] Redis Adapter conectado em ${REDIS_HOST}:${REDIS_PORT}`);
    console.log(`🔄 [${BACKEND_ID}] Pronto para sincronização entre instâncias`);
  })
  .catch((err) => {
    console.error(`❌ [${BACKEND_ID}] Erro ao conectar Redis:`, err);
  });

// ... resto do código permanece igual ...
```

## 🎯 O que isso resolve:

1. **Sessões Compartilhadas**: Todos os backends sabem de todas as conexões
2. **Broadcast Unificado**: `io.emit()` funciona em todas as instâncias
3. **Rooms Sincronizadas**: Clientes em rooms ficam sincronizados independente do backend
4. **Estado Persistente**: Redis mantém o estado mesmo se um backend cair

## 🚀 Para aplicar:

```bash
cd /home/mistarts/Documents/projects/area51/angular-socket/backsockt
npm install @socket.io/redis-adapter redis

cd ../docker
docker-compose down
docker-compose up --build -d
```

Quer que eu aplique essas mudanças para você? (mude para o modo agent se quiser que eu faça isso automaticamente)