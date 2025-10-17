# 🔄 Configurações de Load Balance

## 📋 Problema Identificado:

**Todos os testes foram para o backend2** porque o Nginx estava usando **`ip_hash`** (sticky sessions). Isso faz com que todas as conexões do **mesmo IP** (localhost) sejam direcionadas para o **mesmo backend**.

## ✅ Solução Aplicada:

Agora o sistema possui **3 configurações** de load balancing:

### 1️⃣ **PRODUÇÃO - ip_hash (Sticky Sessions)**
```nginx
upstream backsockt_cluster {
    ip_hash;  # Sticky sessions baseado no IP
    server backsockt1:3001;
    server backsockt2:3002;
}
```

**Quando usar:**
- ✅ Ambiente de produção
- ✅ Quando precisa manter sessões persistentes
- ✅ Socket.IO com reconexão automática
- ⚠️ Testes locais vão sempre pro mesmo backend

### 2️⃣ **TESTE - Round Robin** ⭐ **ATIVA AGORA**
```nginx
upstream backsockt_cluster {
    # Sem ip_hash = round-robin simples
    server backsockt1:3001;
    server backsockt2:3002;
}
```

**Quando usar:**
- ✅ Testes de load balancing
- ✅ Visualizar distribuição entre backends
- ✅ Demonstrações e POCs
- ✅ **Cada nova conexão vai para um backend diferente**

### 3️⃣ **TESTE - Least Connections**
```nginx
upstream backsockt_cluster {
    least_conn;  # Backend com menos conexões ativas
    server backsockt1:3001;
    server backsockt2:3002;
}
```

**Quando usar:**
- ✅ Testes de alta carga
- ✅ Balanceamento inteligente por carga
- ✅ Otimização de performance
- ✅ Distribuição baseada em conexões ativas

## 🎯 Status Atual:

✅ **Configuração ATIVA: Round Robin**
- Nginx foi recarregado com sucesso
- Pronto para testar o load balance real
- Cada conexão será alternada entre backend1 e backend2

## 🚀 Como Testar Agora:

```bash
# Execute o teste de load balancer
npm run test:loadbalancer
```

Você verá uma **distribuição ~50/50** entre os backends! 🎉

## 🔧 Como Alternar Entre Configurações:

### Método 1: Script Interativo (Recomendado)
```bash
./switch-nginx-config.sh
```

### Método 2: Manual

**Para Round Robin (teste):**
```bash
cp docker/nginx/nginx-round-robin.conf docker/nginx/nginx.conf
docker exec nginx_load_balancer nginx -s reload
```

**Para Least Connections (teste):**
```bash
cp docker/nginx/nginx-least-conn.conf docker/nginx/nginx.conf
docker exec nginx_load_balancer nginx -s reload
```

**Para ip_hash (produção):**
```bash
cp docker/nginx/nginx-backup.conf docker/nginx/nginx.conf
docker exec nginx_load_balancer nginx -s reload
```

## 📊 O Que Esperar em Cada Modo:

### Com **ip_hash** (Produção):
```
Backend 1: ████████████████████████████████████████ 100%
Backend 2:                                          0%
```
✅ **Correto!** Todas do mesmo IP vão pro mesmo backend.

### Com **Round Robin** (Teste):
```
Backend 1: ████████████████████░░░░░░░░░░░░░░░░░░░░ 48%
Backend 2: ████████████████████░░░░░░░░░░░░░░░░░░░░ 52%
```
✅ **Correto!** Distribuição ~50/50.

### Com **Least Connections** (Teste):
```
Backend 1: ███████████████████░░░░░░░░░░░░░░░░░░░░░ 45%
Backend 2: ██████████████████████░░░░░░░░░░░░░░░░░░ 55%
```
✅ **Correto!** Distribuição dinâmica baseada na carga.

## 🔍 Verificar Configuração Atual:

```bash
# Ver configuração ativa
head -10 docker/nginx/nginx.conf

# Ver logs do Nginx
docker logs nginx_load_balancer

# Ver estatísticas em tempo real
docker stats nginx_load_balancer
```

## ⚠️ Importante:

1. **Em Produção**: Sempre use `ip_hash` para Socket.IO
2. **Para Testes**: Use `round-robin` ou `least_conn`
3. **Redis ainda funciona**: Independente da configuração do Nginx
4. **Sem downtime**: A troca de configuração é feita sem reiniciar containers

## 🎓 Conceitos:

### ip_hash (Sticky Sessions)
- Hash do IP do cliente determina o backend
- Mesmo IP = mesmo backend sempre
- Essencial para sessões com estado

### Round Robin
- Distribui requisições sequencialmente
- Backend1 → Backend2 → Backend1 → Backend2...
- Distribuição igualitária

### Least Connections
- Envia para o backend com menos conexões
- Balanceamento inteligente
- Melhor para cargas desiguais

## 🐛 Troubleshooting:

**Ainda vai tudo para um backend:**
```bash
# Verificar se configuração foi aplicada
docker exec nginx_load_balancer cat /etc/nginx/conf.d/default.conf

# Forçar reload
docker exec nginx_load_balancer nginx -s reload

# Se não funcionar, restart
cd docker && docker-compose restart nginx
```

**Erro ao recarregar Nginx:**
```bash
# Verificar sintaxe
docker exec nginx_load_balancer nginx -t

# Ver logs
docker logs nginx_load_balancer --tail 50
```

## 📚 Referências:

- [Nginx Load Balancing](https://nginx.org/en/docs/http/load_balancing.html)
- [Socket.IO Sticky Sessions](https://socket.io/docs/v4/using-multiple-nodes/)
- [Redis Adapter](https://socket.io/docs/v4/redis-adapter/)

