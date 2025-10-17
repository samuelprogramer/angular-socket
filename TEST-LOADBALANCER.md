# 🔄 Teste de Load Balancer - Socket.IO com Redis

Este script cria múltiplas conexões Socket.IO simultâneas para testar e visualizar o load balancer funcionando em tempo real.

## 🎯 O que o script faz:

1. **Cria 20 conexões simultâneas** ao servidor Socket.IO
2. **Monitora de qual backend** cada mensagem vem (backend1 ou backend2)
3. **Exibe estatísticas em tempo real** a cada 2 segundos
4. **Mostra gráficos visuais** da distribuição de carga
5. **Valida se o balanceamento** está funcionando corretamente

## 🚀 Como executar:

### Passo 1: Garantir que o ambiente Docker está rodando

```bash
cd /home/mistarts/Documents/projects/area51/angular-socket/docker
docker-compose up -d
```

### Passo 2: Aguardar todos os containers iniciarem

```bash
# Ver logs e aguardar Redis e backends conectarem
docker-compose logs -f backsockt1 backsockt2

# Você deve ver mensagens como:
# ✅ [backend1] Redis Adapter configurado com sucesso
# 🔄 [backend1] Sincronização entre instâncias ATIVA
```

### Passo 3: Executar o teste

```bash
cd /home/mistarts/Documents/projects/area51/angular-socket
npm run test:loadbalancer

# Ou diretamente:
node test-load-balancer.js
```

## 📊 O que você verá:

```
═══════════════════════════════════════════════════════════
  🔄 TESTE DE LOAD BALANCER - Socket.IO com Redis
═══════════════════════════════════════════════════════════
  🌐 Servidor: http://localhost
  📊 Conexões: 20
  ⏱️  Delay: 500ms
═══════════════════════════════════════════════════════════

🚀 Iniciando teste de carga...
📡 Criando 20 conexões...

████████████████████

✅ Todas as conexões criadas!
📊 Coletando dados em tempo real...

────────────────────────────────────────────────────────────
📊 ESTATÍSTICAS EM TEMPO REAL:
────────────────────────────────────────────────────────────
  🟢 Conectados:      20
  🔴 Desconectados:   0
  ❌ Erros:           0
  📈 Total de dados:  240

────────────────────────────────────────────────────────────
🎯 DISTRIBUIÇÃO POR BACKEND:
────────────────────────────────────────────────────────────
  📡 Backend 1: [████████████████████░░░░░░░░░░░░░░░░░░░░] 120 (50.0%)
  📡 Backend 2: [████████████████████░░░░░░░░░░░░░░░░░░░░] 120 (50.0%)
────────────────────────────────────────────────────────────
  ✅ Load Balancer funcionando PERFEITAMENTE!
────────────────────────────────────────────────────────────
```

## ⚙️ Configurações Personalizáveis:

Edite o arquivo `test-load-balancer.js` para alterar:

```javascript
const CONFIG = {
  SERVER_URL: 'http://localhost',        // URL do servidor
  NUM_CONNECTIONS: 20,                   // Número de conexões (padrão: 20)
  DELAY_BETWEEN_CONNECTIONS: 500,        // Delay em ms (padrão: 500ms)
  SHOW_DETAILED_LOGS: false              // Mostrar logs detalhados
};
```

### Exemplos de uso:

**Teste rápido com 10 conexões:**
```javascript
NUM_CONNECTIONS: 10,
DELAY_BETWEEN_CONNECTIONS: 200,
```

**Teste pesado com 50 conexões:**
```javascript
NUM_CONNECTIONS: 50,
DELAY_BETWEEN_CONNECTIONS: 100,
```

**Teste extremo com 100 conexões:**
```javascript
NUM_CONNECTIONS: 100,
DELAY_BETWEEN_CONNECTIONS: 50,
```

## 🛑 Como parar o teste:

Pressione `Ctrl+C` para encerrar. O script irá:
1. Fechar todas as conexões gracefully
2. Exibir um relatório final
3. Mostrar estatísticas completas

## 📈 Interpretando os Resultados:

### ✅ Load Balancer Funcionando:
- **Distribuição equilibrada**: Backend1 e Backend2 com ~50% cada
- **Diferença menor que 20%**: Balanceamento aceitável
- **Sem erros de conexão**: Todos os backends estáveis

### ⚠️ Possíveis Problemas:

**Um backend recebe 100% das conexões:**
- ✅ **Normal se usando `ip_hash`** no Nginx (sticky sessions)
- ✅ Todas as conexões vêm do mesmo IP (localhost)
- 💡 Para testar distribuição real, use múltiplos IPs ou desative `ip_hash`

**Muitos erros de conexão:**
- ❌ Backends podem estar offline
- ❌ Redis pode não estar funcionando
- 💡 Verifique: `docker-compose logs`

**Distribuição muito desbalanceada (>80% para um lado):**
- ⚠️ Pode indicar problema em um dos backends
- ⚠️ Redis adapter pode não estar funcionando
- 💡 Verifique logs do Redis e backends

## 🔍 Comandos Úteis Durante o Teste:

### Ver logs dos backends em tempo real:
```bash
docker-compose logs -f backsockt1 backsockt2
```

### Ver quantas conexões cada backend tem:
```bash
docker exec backsockt_1 sh -c "netstat -an | grep :3001 | grep ESTABLISHED | wc -l"
docker exec backsockt_2 sh -c "netstat -an | grep :3002 | grep ESTABLISHED | wc -l"
```

### Ver status do Redis:
```bash
docker exec redis_adapter redis-cli INFO clients
docker exec redis_adapter redis-cli DBSIZE
```

### Ver estatísticas do Nginx:
```bash
docker exec nginx_load_balancer cat /var/log/nginx/access.log | tail -20
```

## 🎨 Recursos do Script:

- ✅ **Visualização em cores** para melhor legibilidade
- ✅ **Barras de progresso** mostrando distribuição
- ✅ **Atualização em tempo real** a cada 2 segundos
- ✅ **Relatório final** ao encerrar
- ✅ **Tratamento de erros** robusto
- ✅ **Graceful shutdown** ao pressionar Ctrl+C

## 💡 Dicas:

1. **Execute o teste por pelo menos 30 segundos** para obter estatísticas confiáveis
2. **Monitore os logs dos backends** em outro terminal
3. **Teste com diferentes números de conexões** para avaliar performance
4. **Use `SHOW_DETAILED_LOGS: true`** para debugging detalhado

## 🐛 Troubleshooting:

**"Error: connect ECONNREFUSED":**
- O servidor não está rodando
- Execute: `cd docker && docker-compose up -d`

**Conexões não aparecem nos backends:**
- Verifique se o Nginx está rodando
- Verifique CORS no backend

**Todos os dados vão para um único backend:**
- ✅ Isso é **NORMAL** com `ip_hash` (sticky sessions)
- Todas as requisições do mesmo IP vão pro mesmo backend
- Para balanceamento real, use múltiplas fontes de IP

## 📚 Mais Informações:

- Documentação do Socket.IO: https://socket.io/docs/
- Documentação do Redis Adapter: https://socket.io/docs/v4/redis-adapter/
- Nginx Load Balancing: https://nginx.org/en/docs/http/load_balancing.html

