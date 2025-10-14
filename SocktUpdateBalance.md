
Vamos montar um exemplo completo com Angular + Nginx + Load Balancer + Istio + Socket.IO, tudo rodando em Docker (simulando um mini cluster local).
```
💡 Contexto:
Já existe um projeto Angular (frontend) e um projeto Node.js (backend) com Socket.IO.
O objetivo é rodar tudo em containers Docker, com:
- Frontend servido via Nginx
- Backend replicado (2 instâncias)
- Nginx central atuando como Load Balancer e proxy reverso
- Estrutura compatível com Istio (para quando for migrado para Kubernetes)
- Comunicação Socket.IO entre o Angular e o backend

---

🎯 Tarefas:
1. Criar a seguinte estrutura de diretórios:
```

/docker/
├── frontend/
│   └── Dockerfile
├── backsockt/
│   └── Dockerfile
├── nginx/
│   └── nginx.conf
├── docker-compose.yml
└── istio.yaml

````

2. **Dockerfile do frontend**
- Usar `node:18` para buildar o Angular (`npm install && npm run build --configuration production`).
- Copiar os artefatos da pasta `dist/` para `/usr/share/nginx/html` num container final `nginx:1.25`.
- Expor a porta 80.

3. **Dockerfile do backend**
- Usar `node:18`.
- Copiar o projeto já existente.
- Instalar dependências e rodar o servidor (`node index.js`).
- Expor a porta 3000.

4. **Configuração do Nginx (nginx.conf)**
- Criar um `upstream` chamado `backend_cluster` com os serviços `backend1:3000` e `backend2:3000`.
- Rota `/` → encaminhar para o serviço `frontend`.
- Rota `/api/` e `/socket.io/` → encaminhar para `backend_cluster`.
- Habilitar headers para upgrade de conexão WebSocket:
  ```
  proxy_http_version 1.1;
  proxy_set_header Upgrade $http_upgrade;
  proxy_set_header Connection "Upgrade";
  ```

5. **docker-compose.yml**
- Subir os seguintes serviços:
  - `frontend`: buildar a partir de `frontend/Dockerfile`.
  - `backend1` e `backend2`: ambos baseados em `backend/Dockerfile`.
  - `nginx`: buildar a partir de `nginx/Dockerfile`, com porta 80 exposta no host.
- Configurar dependências (`depends_on`).

6. **Arquivo istio.yaml**
- Criar um `Gateway` e um `VirtualService` para rotear o tráfego HTTP para o serviço `nginx`, porta 80.

7. **Conexão do Socket.IO**
- Garantir que o Angular use:
  ```ts
  const socket = io('http://localhost', { path: '/socket.io' });
  ```
- E o backend mantenha:
  ```js
  io.on("connection", (socket) => {
    console.log("Cliente conectado:", socket.id);
    socket.emit("welcome", "Conectado ao servidor via Socket.IO");
  });
  ```

---

✅ Resultado esperado:
Ao executar `docker-compose up --build`, o sistema deverá:
- Servir o Angular via Nginx em `http://localhost`.
- Balancear as requisições entre `backend1` e `backend2`.
- Manter o Socket.IO funcional com upgrade de conexão.
- Ter a configuração pronta para ser migrada para Kubernetes com Istio.

---

🧰 Extras:
- Use `docker network` padrão para conectar todos os serviços.
- Opcionalmente, adicione logs coloridos e nomes de container legíveis.
- Não reescreva o código do Angular ou Node.js, apenas integre no Docker.

````



---



PACOTES BASE PARA MELHOR ENTENDIMENTO

Perfeito, Samuel ⚙️🔥
Aqui está o **pacote base completo** — pronto pra você criar a pasta `docker/` e colar tudo.
Ele integra **Angular + Nginx + Load Balancer + Socket.IO**, e já deixa preparado para **Istio/Kubernetes** depois.

---

## 📁 Estrutura Final

```
docker/
├── frontend/
│   └── Dockerfile
├── backend/
│   └── Dockerfile
├── nginx/
│   ├── Dockerfile
│   └── nginx.conf
├── docker-compose.yml
└── istio.yaml
```

---

## 🧱 `frontend/Dockerfile`

```dockerfile
# Etapa 1 - Build do Angular
FROM node:18 AS build
WORKDIR /app
COPY . .
RUN npm install
RUN npm run build -- --configuration production

# Etapa 2 - Servir com Nginx
FROM nginx:1.25
COPY --from=build /app/dist /usr/share/nginx/html
COPY ./nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
```

> **Observação**:
> No seu projeto real, ajuste o caminho `/app/dist` conforme o nome gerado pelo build do Angular (ex: `/app/dist/frontend`).

---

## ⚙️ `backend/Dockerfile`

```dockerfile
FROM node:18
WORKDIR /app
COPY . .
RUN npm install
EXPOSE 3000
CMD ["node", "index.js"]
```

> Esse container roda seu **backend com Socket.IO**.

---

## 🌐 `nginx/Dockerfile`

```dockerfile
FROM nginx:1.25
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
```

---

## 🧭 `nginx/nginx.conf`

```nginx
upstream backend_cluster {
    server backend1:3000;
    server backend2:3000;
}

server {
    listen 80;

    # Frontend (Angular)
    location / {
        proxy_pass http://frontend;
    }

    # API
    location /api/ {
        proxy_pass http://backend_cluster;
    }

    # Socket.IO
    location /socket.io/ {
        proxy_pass http://backend_cluster;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "Upgrade";
        proxy_set_header Host $host;
    }
}
```

---

## 🧩 `docker-compose.yml`

```yaml
version: "3.9"

services:
  frontend:
    build:
      context: ../frontend
      dockerfile: ../docker/frontend/Dockerfile
    container_name: angular_frontend
    restart: always

  backend1:
    build:
      context: ../backend
      dockerfile: ../docker/backend/Dockerfile
    container_name: backend_1
    restart: always

  backend2:
    build:
      context: ../backend
      dockerfile: ../docker/backend/Dockerfile
    container_name: backend_2
    restart: always

  nginx:
    build:
      context: ./nginx
    container_name: nginx_lb
    ports:
      - "80:80"
    depends_on:
      - frontend
      - backend1
      - backend2
```

> 👀 Repare que os caminhos `../frontend` e `../backend` assumem que seus projetos estão **na raiz** e o `docker` está numa subpasta (`/docker`).
> Se estiver diferente, posso ajustar pra refletir seu layout real.

---

## ☸️ `istio.yaml`

```yaml
apiVersion: networking.istio.io/v1alpha3
kind: Gateway
metadata:
  name: web-gateway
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
  name: web-routing
spec:
  hosts:
  - "*"
  gateways:
  - web-gateway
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

## 🚀 Rodando o ambiente

Dentro da pasta `docker/`:

```bash
docker-compose up --build
```

Depois acesse:
👉 **[http://localhost](http://localhost)**

O Angular será servido, e o **Nginx** vai balancear chamadas entre `backend1` e `backend2`, mantendo **Socket.IO funcional**.

---

Posso gerar um **.zip pronto** com essa estrutura (com tudo organizado e nomes coerentes com seu projeto)?
Assim você só precisa extrair na raiz do repositório. Deseja que eu gere esse `.zip`?


