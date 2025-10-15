FROM nginx:1.25

# Copiar apenas a configuração principal
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Copiar configurações alternativas para um diretório separado
RUN mkdir -p /etc/nginx/conf.d/backup
COPY nginx-backup.conf /etc/nginx/conf.d/backup/nginx-backup.conf
COPY nginx-backend1-only.conf /etc/nginx/conf.d/backup/nginx-backend1-only.conf
COPY nginx-backend2-only.conf /etc/nginx/conf.d/backup/nginx-backend2-only.conf

# Criar diretório de logs
RUN mkdir -p /var/log

EXPOSE 80

# Comando para iniciar Nginx
CMD ["nginx", "-g", "daemon off;"]