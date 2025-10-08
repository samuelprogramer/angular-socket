import { Injectable } from '@angular/core';
import { io, Socket } from 'socket.io-client';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class SocketService {
  private socket: Socket;
  private readonly SERVER_URL = 'http://localhost:3000';

  constructor() {
    this.socket = io(this.SERVER_URL);
  }

  // Conectar ao servidor
  connect(): void {
    if (!this.socket.connected) {
      this.socket.connect();
    }
  }

  // Desconectar do servidor
  disconnect(): void {
    if (this.socket) {
      this.socket.disconnect();
    }
  }

  // Ouvir eventos
  on(eventName: string): Observable<any> {
    return new Observable(observer => {
      this.socket.on(eventName, (data: any) => {
        observer.next(data);
      });

      // Cleanup ao desinscrever
      return () => {
        this.socket.off(eventName);
      };
    });
  }

  // Emitir eventos
  emit(eventName: string, data?: any): void {
    this.socket.emit(eventName, data);
  }

  // Verificar se está conectado
  isConnected(): boolean {
    return this.socket.connected;
  }

  // Verificar status de conexão como Observable
  onConnectionStatus(): Observable<boolean> {
    return new Observable(observer => {
      this.socket.on('connect', () => {
        observer.next(true);
      });

      this.socket.on('disconnect', () => {
        observer.next(false);
      });

      // Emitir status inicial
      observer.next(this.socket.connected);
    });
  }
}
