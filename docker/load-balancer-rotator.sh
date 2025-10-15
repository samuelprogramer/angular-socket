#!/bin/bash

# Script de Rotação Automática do Load Balancer
# Alterna entre backends a cada minuto para testar resiliência

echo "🔄 Iniciando rotação automática do Load Balancer..."
echo "📊 Testando mudanças de rota a cada 60 segundos"
echo "⏰ Início: $(date)"
echo "================================================"

# Contador de ciclos
cycle=1

while true; do
    echo ""
    echo "🔄 CICLO $cycle - $(date)"
    echo "================================================"
    
    # Alternar entre configurações
    case $((cycle % 3)) in
        0)
            echo "📡 Modo: AMBOS os backends (Load Balance completo)"
            cp /etc/nginx/conf.d/backup/nginx-backup.conf /etc/nginx/conf.d/default.conf
            ;;
        1)
            echo "🎯 Modo: APENAS Backend 1 (Porta 3001)"
            cp /etc/nginx/conf.d/backup/nginx-backend1-only.conf /etc/nginx/conf.d/default.conf
            ;;
        2)
            echo "🎯 Modo: APENAS Backend 2 (Porta 3002)"
            cp /etc/nginx/conf.d/backup/nginx-backend2-only.conf /etc/nginx/conf.d/default.conf
            ;;
    esac
    
    # Recarregar configuração do Nginx
    echo "🔄 Recarregando configuração do Nginx..."
    nginx -s reload
    
    if [ $? -eq 0 ]; then
        echo "✅ Nginx recarregado com sucesso!"
    else
        echo "❌ Erro ao recarregar Nginx!"
    fi
    
    # Log da mudança
    echo "📝 Log: $(date) - Ciclo $cycle - Configuração aplicada" >> /var/log/load-balancer-rotation.log
    
    # Aguardar 60 segundos
    echo "⏳ Aguardando 60 segundos para próxima rotação..."
    sleep 60
    
    cycle=$((cycle + 1))
done
