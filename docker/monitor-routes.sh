#!/bin/bash

# Script de Monitoramento de Rotas
# Monitora mudanças de rota e performance do frontend

echo "📊 Monitor de Rotas - Load Balancer"
echo "================================================"
echo "⏰ Início: $(date)"
echo ""

# Função para testar conectividade
test_backend() {
    local backend=$1
    local port=$2
    
    if curl -s --connect-timeout 5 http://$backend:$port/ > /dev/null; then
        echo "✅ $backend:$port - ONLINE"
        return 0
    else
        echo "❌ $backend:$port - OFFLINE"
        return 1
    fi
}

# Função para testar Socket.IO
test_socketio() {
    local backend=$1
    local port=$2
    
    if curl -s --connect-timeout 5 http://$backend:$port/socket.io/ > /dev/null; then
        echo "✅ Socket.IO $backend:$port - RESPONDENDO"
        return 0
    else
        echo "❌ Socket.IO $backend:$port - NÃO RESPONDE"
        return 1
    fi
}

# Função para testar Redis
test_redis() {
    echo "💾 Redis Adapter:"
    if redis-cli -h redis ping > /dev/null 2>&1; then
        echo "✅ Redis - ONLINE"
        local keys=$(redis-cli -h redis DBSIZE 2>/dev/null | grep -oP '\d+' || echo "0")
        echo "   📊 Keys no DB: $keys"
        local memory=$(redis-cli -h redis INFO memory 2>/dev/null | grep "used_memory_human" | cut -d: -f2 | tr -d '\r' || echo "N/A")
        echo "   💾 Memória usada: $memory"
        return 0
    else
        echo "❌ Redis - OFFLINE"
        return 1
    fi
}

# Loop de monitoramento
while true; do
    echo "🔍 $(date) - Verificando status dos backends..."
    echo "================================================"
    
    # Testar Backend 1
    echo "📡 Backend 1 (Porta 3001):"
    test_backend "backsockt1" "3001"
    test_socketio "backsockt1" "3001"
    
    echo ""
    
    # Testar Backend 2
    echo "📡 Backend 2 (Porta 3002):"
    test_backend "backsockt2" "3002"
    test_socketio "backsockt2" "3002"
    
    echo ""
    
    # Testar Nginx
    echo "🌐 Nginx Load Balancer:"
    if curl -s --connect-timeout 5 http://nginx/ > /dev/null; then
        echo "✅ Nginx - ONLINE"
    else
        echo "❌ Nginx - OFFLINE"
    fi
    
    echo ""
    
    # Testar Redis
    test_redis
    
    echo ""
    echo "⏳ Aguardando 30 segundos para próxima verificação..."
    echo "================================================"
    sleep 30
done
