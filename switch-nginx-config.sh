#!/bin/bash

# Script para alternar configurações do Nginx
# Facilita teste de diferentes estratégias de load balancing

NGINX_DIR="/home/mistarts/Documents/projects/area51/angular-socket/docker/nginx"
DOCKER_DIR="/home/mistarts/Documents/projects/area51/angular-socket/docker"

show_menu() {
    echo "╔════════════════════════════════════════════════════════════╗"
    echo "║   🔄 ALTERNAR CONFIGURAÇÃO DO NGINX LOAD BALANCER         ║"
    echo "╚════════════════════════════════════════════════════════════╝"
    echo ""
    echo "Configurações disponíveis:"
    echo ""
    echo "  1) 🏭 PRODUÇÃO - ip_hash (Sticky Sessions)"
    echo "     ├─ Mantém cliente no mesmo backend"
    echo "     ├─ Recomendado para Socket.IO em produção"
    echo "     └─ Testes locais vão sempre pro mesmo backend"
    echo ""
    echo "  2) 🔄 TESTE - Round Robin"
    echo "     ├─ Distribui uniformemente entre backends"
    echo "     ├─ Alterna backend a cada nova conexão"
    echo "     └─ Ideal para visualizar load balancing"
    echo ""
    echo "  3) ⚖️  TESTE - Least Connections"
    echo "     ├─ Envia para backend com menos conexões"
    echo "     ├─ Balanceamento inteligente por carga"
    echo "     └─ Ideal para testes de alta carga"
    echo ""
    echo "  4) 📊 Ver configuração atual"
    echo ""
    echo "  5) 🚪 Sair"
    echo ""
}

show_current() {
    echo "📄 Configuração atual do Nginx:"
    echo "────────────────────────────────────────────────────────────"
    if grep -q "ip_hash" "$NGINX_DIR/nginx.conf"; then
        echo "✅ PRODUÇÃO - ip_hash (Sticky Sessions)"
    elif grep -q "least_conn" "$NGINX_DIR/nginx.conf"; then
        echo "✅ TESTE - Least Connections"
    else
        echo "✅ TESTE - Round Robin"
    fi
    echo "────────────────────────────────────────────────────────────"
    echo ""
    head -10 "$NGINX_DIR/nginx.conf"
    echo ""
}

apply_config() {
    local config_file=$1
    local config_name=$2
    
    echo ""
    echo "🔄 Aplicando configuração: $config_name"
    
    # Backup da configuração atual
    cp "$NGINX_DIR/nginx.conf" "$NGINX_DIR/nginx.conf.backup.$(date +%Y%m%d_%H%M%S)"
    
    # Copiar nova configuração
    cp "$config_file" "$NGINX_DIR/nginx.conf"
    
    echo "✅ Configuração copiada"
    
    # Verificar se Docker está rodando
    if docker ps | grep -q nginx_load_balancer; then
        echo "🔄 Recarregando Nginx..."
        docker exec nginx_load_balancer nginx -s reload
        
        if [ $? -eq 0 ]; then
            echo "✅ Nginx recarregado com sucesso!"
        else
            echo "❌ Erro ao recarregar Nginx. Tentando restart..."
            cd "$DOCKER_DIR"
            docker-compose restart nginx
        fi
    else
        echo "⚠️  Container Nginx não está rodando"
        echo "💡 Execute: cd docker && docker-compose up -d"
    fi
    
    echo ""
    echo "✅ Configuração '$config_name' aplicada!"
    echo ""
}

# Menu principal
while true; do
    clear
    show_menu
    read -p "Escolha uma opção [1-5]: " choice
    
    case $choice in
        1)
            if [ -f "$NGINX_DIR/nginx-backup.conf" ]; then
                apply_config "$NGINX_DIR/nginx-backup.conf" "PRODUÇÃO (ip_hash)"
            else
                echo "❌ Arquivo nginx-backup.conf não encontrado"
            fi
            read -p "Pressione Enter para continuar..."
            ;;
        2)
            if [ -f "$NGINX_DIR/nginx-round-robin.conf" ]; then
                apply_config "$NGINX_DIR/nginx-round-robin.conf" "TESTE (Round Robin)"
            else
                echo "❌ Arquivo nginx-round-robin.conf não encontrado"
            fi
            read -p "Pressione Enter para continuar..."
            ;;
        3)
            if [ -f "$NGINX_DIR/nginx-least-conn.conf" ]; then
                apply_config "$NGINX_DIR/nginx-least-conn.conf" "TESTE (Least Connections)"
            else
                echo "❌ Arquivo nginx-least-conn.conf não encontrado"
            fi
            read -p "Pressione Enter para continuar..."
            ;;
        4)
            clear
            show_current
            read -p "Pressione Enter para continuar..."
            ;;
        5)
            echo ""
            echo "👋 Até logo!"
            exit 0
            ;;
        *)
            echo "❌ Opção inválida!"
            sleep 2
            ;;
    esac
done

