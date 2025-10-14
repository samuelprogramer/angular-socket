# 🐳 Docker + Nginx + Load Balancer + Istio + Socket.IO

## Configuração Completa para Angular Socket Project

---

## 💡 Contexto

Projeto **MiStarts - Soluções Tecnológicas**  
Desenvolvido por: **Samuel Lisboa**

**Projetos existentes:**
- 🎨 **Frontend:** `app-angular-socket` - Dashboard em Tempo Real com Angular 20 e Socket.IO
- ⚙️ **Backend:** `backsockt` - Servidor Express com Socket.IO para dados em tempo real

**Objetivo:**
Rodar tudo em containers Docker, com:
- ✅ Frontend servido via Nginx
- ✅ Backend replicado (2 instâncias para alta disponibilidade)
- ✅ Nginx central atuando como Load Balancer e proxy reverso
- ✅ Estrutura compatível com Istio (para migração futura para Kubernetes)
- ✅ Comunicação Socket.IO funcional com WebSocket upgrade

---

## 🎯 Tarefas de Implementação

### 1. Criar a seguinte estrutura de diretórios:

```
/home/mistarts/Documents/projects/area51/angular-socket/
├── docker/
│   ├── app-angular-socket/
│   │   └── Dockerfile
│   ├── backsockt/
│   │   └── Dockerfile
│   ├── nginx/
│   │   ├── Dockerfile
│   │   └── nginx.conf
│   ├── docker-compose.yml
│   └── istio.yaml
├── app-angular-socket/        (projeto Angular existente)
└── backsockt/                 (projeto Node.js existente)
```

---

### 2. **Dockerfile do Frontend** (`docker/app-angular-socket/Dockerfile`)

**Especificações:**
- Usar `node:18` para buildar o Angular
- Executar `npm install && npm run build -- --configuration production`
- Copiar artefatos de `dist/app-angular-socket/browser` para `/usr/share/nginx/html`
- Container final: `nginx:1.25`
- Expor porta 80

⚠️ **Importante:** Angular 20 gera build em `dist/app-angular-socket/browser`

---

### 3. **Dockerfile do Backend** (`docker/backsockt/Dockerfile`)

**Especificações:**
- Usar `node:18`
- Copiar o projeto `backsockt` existente
- Instalar dependências via `npm install`
- Executar servidor: `node server.js`
- Expor porta 3000

⚠️ **Importante:** O arquivo principal é `server.js` (não `index.js`)

---

### 4. **Dockerfile do Nginx** (`docker/nginx/Dockerfile`)

**Especificações:**
- Usar `nginx:1.25` como base
- Copiar `nginx.conf` para `/etc/nginx/conf.d/default.conf`
- Expor porta 80

---

### 5. **Configuração do Nginx** (`docker/nginx/nginx.conf`)

**Especificações:**
- Criar `upstream` chamado `backsockt_cluster` com os serviços:
  - `backsockt1:3000`
  - `backsockt2:3000`
- **Rota `/`** → proxy para o serviço `app-angular-socket` (frontend Angular)
- **Rota `/api/`** → proxy para `backsockt_cluster` (load balancer)
- **Rota `/socket.io/`** → proxy para `backsockt_cluster` com headers WebSocket:
  ```nginx
  proxy_http_version 1.1;
  proxy_set_header Upgrade $http_upgrade;
  proxy_set_header Connection "Upgrade";
  proxy_set_header Host $host;
  proxy_cache_bypass $http_upgrade;
  ```

---

### 6. **docker-compose.yml** (`docker/docker-compose.yml`)

**Serviços a criar:**

1. **`app-angular-socket`** (Frontend)
   - Build: `docker/app-angular-socket/Dockerfile`
   - Container: `app_angular_socket`
   - Network: `angular-socket-network`

2. **`backsockt1`** (Backend Instância 1)
   - Build: `docker/backsockt/Dockerfile`
   - Container: `backsockt_1`
   - Porta interna: 3000
   - Network: `angular-socket-network`

3. **`backsockt2`** (Backend Instância 2)
   - Build: `docker/backsockt/Dockerfile`
   - Container: `backsockt_2`
   - Porta interna: 3000
   - Network: `angular-socket-network`

4. **`nginx`** (Load Balancer)
   - Build: `docker/nginx/Dockerfile`
   - Container: `nginx_load_balancer`
   - Porta exposta: `80:80`
   - Depends on: `app-angular-socket`, `backsockt1`, `backsockt2`
   - Network: `angular-socket-network`

**Network:**
- Nome: `angular-socket-network`
- Driver: `bridge`

---

### 7. **Arquivo Istio** (`docker/istio.yaml`)

**Recursos Kubernetes a criar:**

1. **Gateway:** `angular-socket-gateway`
   - Porta: 80 (HTTP)
   - Hosts: `*`
   - Selector: `istio: ingressgateway`

2. **VirtualService:** `angular-socket-routing`
   - Gateway: `angular-socket-gateway`
   - Rota `/` → destino: serviço `nginx` porta 80

---

### 8. **Ajustes no Código Existente**

#### 📝 Socket Service (`app-angular-socket/src/app/services/socket.service.ts`)

**Ajuste necessário:**
```typescript
// Linha 24: Alterar SERVER_URL para usar o proxy do Nginx
private readonly SERVER_URL = 'http://localhost'; // Remove porta 3000

// Linha 27: Adicionar configuração explícita do path
this.socket = io(this.SERVER_URL, { 
  path: '/socket.io' 
});
```

#### 📝 Backend CORS (`backsockt/server.js`)

**Ajuste necessário:**
```javascript
// Linha 28-32: Adicionar origem do Nginx ao CORS
const io = socketIo(server, {
  cors: {
    origin: ["http://localhost:4200", "http://localhost"], // Adiciona Nginx
    methods: ["GET", "POST"],
    credentials: true
  }
});
```

---

## ✅ Resultado Esperado

Ao executar `docker-compose up --build`, o sistema deverá:

1. ✅ **Servir o Angular** via Nginx em `http://localhost`
2. ✅ **Balancear requisições** entre `backsockt1` e `backsockt2`
3. ✅ **Manter Socket.IO funcional** com upgrade de conexão WebSocket
4. ✅ **Estrutura pronta** para migração para Kubernetes com Istio
5. ✅ **Dados em tempo real** funcionando (sensores, vendas, métricas)

---

## 🧰 Recursos e Extras

✅ Network customizada para isolamento (`angular-socket-network`)  
✅ Nomes de containers descritivos e legíveis  
✅ Logs coloridos mantidos do projeto original  
✅ Alta disponibilidade com 2 instâncias do backend  
✅ Compatibilidade total com migração para Kubernetes/Istio  
✅ Não reescreve código existente - apenas integração Docker

````



---



---
---

# 📦 PACOTES BASE - IMPLEMENTAÇÃO COMPLETA

> **Pronto para implementação** ⚙️🔥  
> Integra **app-angular-socket + backsockt + Nginx + Load Balancer + Socket.IO**  
> Preparado para **Istio/Kubernetes**

---

## 📁 Estrutura Final de Diretórios

```
/home/mistarts/Documents/projects/area51/angular-socket/
├── docker/
│   ├── app-angular-socket/
│   │   └── Dockerfile
│   ├── backsockt/
│   │   └── Dockerfile
│   ├── nginx/
│   │   ├── Dockerfile
│   │   └── nginx.conf
│   ├── docker-compose.yml
│   └── istio.yaml
├── app-angular-socket/        (Dashboard Angular 20)
└── backsockt/                 (Backend Express + Socket.IO)
```

---

## 🧱 `docker/app-angular-socket/Dockerfile`

```dockerfile
# Etapa 1 - Build do Angular
FROM node:18 AS build
WORKDIR /app
COPY ../app-angular-socket/ .
RUN npm install
RUN npm run build -- --configuration production

# Etapa 2 - Servir com Nginx
FROM nginx:1.25
COPY --from=build /app/dist/app-angular-socket/browser /usr/share/nginx/html
EXPOSE 80
```

> 📌 **Observação:**  
> Angular 20 gera o build em `dist/app-angular-socket/browser`

---

## ⚙️ `docker/backsockt/Dockerfile`

```dockerfile
FROM node:18
WORKDIR /app
COPY ../backsockt/ .
RUN npm install
EXPOSE 3000
CMD ["node", "server.js"]
```

> 📌 **Observação:**  
> O arquivo principal é `server.js` (Backend Express com Socket.IO)

---

## 🌐 `docker/nginx/Dockerfile`

```dockerfile
FROM nginx:1.25
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
```

---

## 🧭 `docker/nginx/nginx.conf`

```nginx
upstream backsockt_cluster {
    server backsockt1:3000;
    server backsockt2:3000;
}

server {
    listen 80;
    server_name localhost;

    # Frontend (app-angular-socket)
    location / {
        proxy_pass http://app-angular-socket;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # API do Backend
    location /api/ {
        proxy_pass http://backsockt_cluster;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }

    # Socket.IO - Com suporte WebSocket
    location /socket.io/ {
        proxy_pass http://backsockt_cluster;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "Upgrade";
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

---

## 🧩 `docker/docker-compose.yml`

```yaml
version: "3.9"

services:
  app-angular-socket:
    build:
      context: ../
      dockerfile: docker/app-angular-socket/Dockerfile
    container_name: app_angular_socket
    restart: always
    networks:
      - angular-socket-network

  backsockt1:
    build:
      context: ../
      dockerfile: docker/backsockt/Dockerfile
    container_name: backsockt_1
    restart: always
    environment:
      - PORT=3000
      - NODE_ENV=production
    networks:
      - angular-socket-network

  backsockt2:
    build:
      context: ../
      dockerfile: docker/backsockt/Dockerfile
    container_name: backsockt_2
    restart: always
    environment:
      - PORT=3000
      - NODE_ENV=production
    networks:
      - angular-socket-network

  nginx:
    build:
      context: ./nginx
    container_name: nginx_load_balancer
    ports:
      - "80:80"
    depends_on:
      - app-angular-socket
      - backsockt1
      - backsockt2
    restart: always
    networks:
      - angular-socket-network

networks:
  angular-socket-network:
    driver: bridge
```

> 📌 **Observação:**  
> Os contextos `../` apontam para a raiz do projeto onde estão `app-angular-socket/` e `backsockt/`  
> A pasta `docker/` está no mesmo nível que os projetos

---

## ☸️ `docker/istio.yaml`

```yaml
apiVersion: networking.istio.io/v1alpha3
kind: Gateway
metadata:
  name: angular-socket-gateway
  namespace: default
spec:
  selector:
    istio: ingressgateway
  servers:
  - port:
      number: 80
      name: http
      protocol: HTTP
    hosts:
    - "*"

---
apiVersion: networking.istio.io/v1alpha3
kind: VirtualService
metadata:
  name: angular-socket-routing
  namespace: default
spec:
  hosts:
  - "*"
  gateways:
  - angular-socket-gateway
  http:
  - match:
    - uri:
        prefix: "/"
    route:
    - destination:
        host: nginx
        port:
          number: 80
```

---

## 🚀 Comandos para Execução

### Dentro da pasta `docker/`:

```bash
# Buildar e subir todos os containers
docker-compose up --build

# Rodar em modo detached (background)
docker-compose up --build -d

# Ver logs em tempo real
docker-compose logs -f

# Ver logs de um serviço específico
docker-compose logs -f backsockt1
docker-compose logs -f app-angular-socket
docker-compose logs -f nginx

# Parar todos os containers
docker-compose down

# Parar e remover volumes
docker-compose down -v

# Reiniciar um serviço específico
docker-compose restart backsockt1

# Ver status dos containers
docker-compose ps
```

---

## 🌐 Acessar a Aplicação

Após executar `docker-compose up --build`:

👉 **Acesse:** [http://localhost](http://localhost)

O que acontece:
1. ✅ **Angular** (`app-angular-socket`) é servido pelo Nginx na porta 80
2. ✅ **Nginx** balanceia requisições entre `backsockt1` e `backsockt2`
3. ✅ **Socket.IO** mantém conexão WebSocket funcional
4. ✅ **Dados em tempo real** (sensores, vendas, métricas) são exibidos no dashboard

---

## 🧪 Testando o Load Balancer

Para verificar se o load balancer está funcionando:

1. Abra o console do navegador (F12)
2. Observe os logs de conexão do Socket.IO
3. Verifique nos logs do Docker qual instância está respondendo:

```bash
docker-compose logs -f backsockt1 backsockt2
```

Você verá mensagens alternadas como:
```
backsockt_1  | ✅ Novo cliente conectado: abc123
backsockt_2  | ✅ Novo cliente conectado: def456
```

---

## 📋 Checklist de Implementação

- [ ] Criar pasta `docker/` na raiz do projeto
- [ ] Criar `docker/app-angular-socket/Dockerfile`
- [ ] Criar `docker/backsockt/Dockerfile`
- [ ] Criar `docker/nginx/Dockerfile`
- [ ] Criar `docker/nginx/nginx.conf`
- [ ] Criar `docker/docker-compose.yml`
- [ ] Criar `docker/istio.yaml`
- [ ] Ajustar `app-angular-socket/src/app/services/socket.service.ts`
- [ ] Ajustar `backsockt/server.js` (CORS)
- [ ] Executar `docker-compose up --build`
- [ ] Testar em `http://localhost`
- [ ] Verificar logs do Socket.IO
- [ ] Confirmar load balancing funcionando

---

## 🎯 Próximos Passos

Após validar o ambiente Docker:

1. **Migração para Kubernetes:**
   - Criar Deployments para cada serviço
   - Configurar Services (ClusterIP, LoadBalancer)
   - Aplicar `istio.yaml` no cluster

2. **Monitoramento:**
   - Adicionar Prometheus para métricas
   - Configurar Grafana para dashboards
   - Implementar alertas

3. **CI/CD:**
   - Pipeline de build automático
   - Deploy automatizado
   - Testes de integração

---

## 🔧 Troubleshooting

### Problema: Container não inicia

```bash
docker-compose logs [nome-do-serviço]
```

### Problema: Socket.IO não conecta

Verifique:
1. CORS configurado corretamente no `backsockt/server.js`
2. Path `/socket.io` configurado no Angular
3. Nginx com headers WebSocket corretos

### Problema: Build falha no Angular

```bash
# Limpar node_modules e reinstalar
cd app-angular-socket
rm -rf node_modules package-lock.json
npm install
```

### Problema: Porta 80 já em uso

Alterar porta no `docker-compose.yml`:
```yaml
ports:
  - "8080:80"  # Usar 8080 no host
```

---

## 📚 Recursos Adicionais

- 📖 [Documentação Socket.IO](https://socket.io/docs/v4/)
- 📖 [Nginx Proxy Pass](https://nginx.org/en/docs/http/ngx_http_proxy_module.html)
- 📖 [Docker Compose](https://docs.docker.com/compose/)
- 📖 [Istio Gateway](https://istio.io/latest/docs/reference/config/networking/gateway/)

---

**Desenvolvido por:** Samuel Lisboa  
**Empresa:** MiStarts - Soluções Tecnológicas  
**Website:** https://mistarts.com.br  
**Email:** samuellisboa97@gmail.com

---


