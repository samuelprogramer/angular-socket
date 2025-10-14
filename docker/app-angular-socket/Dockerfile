# Etapa 1 - Build do Angular
FROM node:20 AS build
WORKDIR /app
COPY ../../app-angular-socket/ .
RUN npm install
RUN npm run build -- --configuration production

# Etapa 2 - Servir com Nginx
FROM nginx:1.25
COPY --from=build /app/dist/app-angular-socket/browser /usr/share/nginx/html
EXPOSE 80

