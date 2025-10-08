# 🔌 Guia de Integração com Angular

Este guia mostra como integrar o backend Socket.IO com sua aplicação Angular e usar bibliotecas de gráficos como `ng2-charts` ou `recharts`.

## 📦 Instalação no Angular

### 1. Instalar Socket.IO Client

```bash
cd app-angular-socket
npm install socket.io-client
npm install @types/socket.io-client --save-dev
```

### 2. Instalar biblioteca de gráficos

#### Opção A: ng2-charts (Chart.js)

```bash
npm install ng2-charts chart.js
```

#### Opção B: ngx-charts (baseado em D3.js)

```bash
npm install @swimlane/ngx-charts
```

## 🎯 Implementação no Angular

### 1. Criar um serviço Socket

Crie o arquivo `src/app/services/socket.service.ts`:

```typescript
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
}
```

### 2. Componente com Gráficos - Exemplo com ng2-charts

Crie `src/app/components/dashboard/dashboard.component.ts`:

```typescript
import { Component, OnInit, OnDestroy } from '@angular/core';
import { SocketService } from '../../services/socket.service';
import { ChartConfiguration, ChartType } from 'chart.js';
import { Subscription } from 'rxjs';

interface DadosSensor {
  timestamp: string;
  temperatura: string;
  umidade: string;
  pressao: string;
  luminosidade: number;
}

interface DadosVenda {
  timestamp: string;
  produto: string;
  quantidade: number;
  valor: string;
  vendedor: string;
}

interface DadosMetrica {
  timestamp: string;
  usuariosAtivos: number;
  requisicoesPorMinuto: number;
  tempoResposta: string;
  taxaErro: string;
  cpuUsage: string;
  memoryUsage: string;
}

@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.css']
})
export class DashboardComponent implements OnInit, OnDestroy {
  private subscriptions: Subscription[] = [];
  
  // Configuração do gráfico de temperatura
  public lineChartData: ChartConfiguration['data'] = {
    datasets: [
      {
        data: [],
        label: 'Temperatura (°C)',
        backgroundColor: 'rgba(255, 99, 132, 0.2)',
        borderColor: 'rgb(255, 99, 132)',
        pointBackgroundColor: 'rgb(255, 99, 132)',
        fill: true,
        tension: 0.4
      },
      {
        data: [],
        label: 'Umidade (%)',
        backgroundColor: 'rgba(54, 162, 235, 0.2)',
        borderColor: 'rgb(54, 162, 235)',
        pointBackgroundColor: 'rgb(54, 162, 235)',
        fill: true,
        tension: 0.4
      }
    ],
    labels: []
  };

  public lineChartOptions: ChartConfiguration['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: true,
        position: 'top'
      },
      title: {
        display: true,
        text: 'Monitoramento de Sensores em Tempo Real'
      }
    },
    scales: {
      y: {
        beginAtZero: true
      }
    }
  };

  public lineChartType: ChartType = 'line';

  // Gráfico de vendas por produto (barra)
  public barChartData: ChartConfiguration['data'] = {
    datasets: [
      {
        data: [],
        label: 'Quantidade Vendida',
        backgroundColor: [
          'rgba(255, 99, 132, 0.7)',
          'rgba(54, 162, 235, 0.7)',
          'rgba(255, 206, 86, 0.7)',
          'rgba(75, 192, 192, 0.7)',
          'rgba(153, 102, 255, 0.7)'
        ]
      }
    ],
    labels: []
  };

  public barChartOptions: ChartConfiguration['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: true
      },
      title: {
        display: true,
        text: 'Vendas por Produto'
      }
    }
  };

  public barChartType: ChartType = 'bar';

  // Dados das métricas
  public metricas: DadosMetrica | null = null;

  constructor(private socketService: SocketService) {}

  ngOnInit(): void {
    this.socketService.connect();
    this.setupSocketListeners();
  }

  ngOnDestroy(): void {
    this.subscriptions.forEach(sub => sub.unsubscribe());
    this.socketService.disconnect();
  }

  private setupSocketListeners(): void {
    // Histórico de sensores
    const historicoSub = this.socketService.on('historico-sensores').subscribe(
      (dados: DadosSensor[]) => {
        console.log('Histórico recebido:', dados);
        this.processarHistoricoSensores(dados);
      }
    );
    this.subscriptions.push(historicoSub);

    // Dados de sensores em tempo real
    const sensoresSub = this.socketService.on('dados-sensores').subscribe(
      (dados: DadosSensor) => {
        this.atualizarGraficoSensores(dados);
      }
    );
    this.subscriptions.push(sensoresSub);

    // Dados de vendas
    const vendasSub = this.socketService.on('dados-vendas').subscribe(
      (dados: DadosVenda) => {
        this.atualizarGraficoVendas(dados);
      }
    );
    this.subscriptions.push(vendasSub);

    // Métricas
    const metricasSub = this.socketService.on('dados-metricas').subscribe(
      (dados: DadosMetrica) => {
        this.metricas = dados;
      }
    );
    this.subscriptions.push(metricasSub);
  }

  private processarHistoricoSensores(dados: DadosSensor[]): void {
    const maxPontos = 20;
    const dadosLimitados = dados.slice(-maxPontos);

    this.lineChartData.labels = dadosLimitados.map(d => 
      new Date(d.timestamp).toLocaleTimeString('pt-BR')
    );

    this.lineChartData.datasets[0].data = dadosLimitados.map(d => 
      parseFloat(d.temperatura)
    );

    this.lineChartData.datasets[1].data = dadosLimitados.map(d => 
      parseFloat(d.umidade)
    );
  }

  private atualizarGraficoSensores(dados: DadosSensor): void {
    const maxPontos = 20;
    const labels = this.lineChartData.labels as string[];
    const tempData = this.lineChartData.datasets[0].data as number[];
    const umidadeData = this.lineChartData.datasets[1].data as number[];

    // Adicionar novo ponto
    labels.push(new Date(dados.timestamp).toLocaleTimeString('pt-BR'));
    tempData.push(parseFloat(dados.temperatura));
    umidadeData.push(parseFloat(dados.umidade));

    // Remover pontos antigos se exceder o limite
    if (labels.length > maxPontos) {
      labels.shift();
      tempData.shift();
      umidadeData.shift();
    }

    // Forçar atualização do gráfico
    this.lineChartData = { ...this.lineChartData };
  }

  private atualizarGraficoVendas(dados: DadosVenda): void {
    const labels = this.barChartData.labels as string[];
    const vendaData = this.barChartData.datasets[0].data as number[];

    const index = labels.indexOf(dados.produto);

    if (index !== -1) {
      // Produto já existe, somar quantidade
      vendaData[index] = (vendaData[index] as number) + dados.quantidade;
    } else {
      // Novo produto
      labels.push(dados.produto);
      vendaData.push(dados.quantidade);
    }

    // Forçar atualização
    this.barChartData = { ...this.barChartData };
  }

  // Solicitar dados sob demanda
  solicitarDados(tipo: string): void {
    this.socketService.emit('solicitar-dados', tipo);
  }
}
```

### 3. Template do Componente

`src/app/components/dashboard/dashboard.component.html`:

```html
<div class="dashboard">
  <h1>📊 Dashboard em Tempo Real</h1>

  <div class="grid">
    <!-- Gráfico de Sensores -->
    <div class="card">
      <div class="chart-container">
        <canvas baseChart
          [data]="lineChartData"
          [options]="lineChartOptions"
          [type]="lineChartType">
        </canvas>
      </div>
      <button (click)="solicitarDados('sensores')">Atualizar Agora</button>
    </div>

    <!-- Gráfico de Vendas -->
    <div class="card">
      <div class="chart-container">
        <canvas baseChart
          [data]="barChartData"
          [options]="barChartOptions"
          [type]="barChartType">
        </canvas>
      </div>
      <button (click)="solicitarDados('vendas')">Atualizar Agora</button>
    </div>

    <!-- Métricas do Sistema -->
    <div class="card metrics" *ngIf="metricas">
      <h2>📈 Métricas do Sistema</h2>
      <div class="metric-item">
        <span class="label">👥 Usuários Ativos:</span>
        <span class="value">{{ metricas.usuariosAtivos }}</span>
      </div>
      <div class="metric-item">
        <span class="label">🔄 Requisições/min:</span>
        <span class="value">{{ metricas.requisicoesPorMinuto }}</span>
      </div>
      <div class="metric-item">
        <span class="label">⏱️ Tempo de Resposta:</span>
        <span class="value">{{ metricas.tempoResposta }}ms</span>
      </div>
      <div class="metric-item">
        <span class="label">🖥️ CPU:</span>
        <span class="value">{{ metricas.cpuUsage }}%</span>
      </div>
      <div class="metric-item">
        <span class="label">💾 Memória:</span>
        <span class="value">{{ metricas.memoryUsage }}%</span>
      </div>
    </div>
  </div>
</div>
```

### 4. Estilos do Componente

`src/app/components/dashboard/dashboard.component.css`:

```css
.dashboard {
  padding: 20px;
  max-width: 1400px;
  margin: 0 auto;
}

h1 {
  text-align: center;
  margin-bottom: 30px;
  color: #333;
}

.grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(400px, 1fr));
  gap: 20px;
}

.card {
  background: white;
  border-radius: 10px;
  padding: 20px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.chart-container {
  height: 300px;
  margin-bottom: 15px;
}

button {
  width: 100%;
  padding: 10px;
  background: #667eea;
  color: white;
  border: none;
  border-radius: 5px;
  cursor: pointer;
  font-size: 14px;
  transition: background 0.3s;
}

button:hover {
  background: #5568d3;
}

.metrics h2 {
  margin-bottom: 20px;
  color: #333;
}

.metric-item {
  display: flex;
  justify-content: space-between;
  padding: 12px;
  margin-bottom: 10px;
  background: #f3f4f6;
  border-radius: 5px;
  border-left: 4px solid #667eea;
}

.metric-item .label {
  font-weight: 500;
  color: #555;
}

.metric-item .value {
  font-weight: bold;
  color: #667eea;
}
```

### 5. Registrar no módulo (se usar módulos)

`app.module.ts`:

```typescript
import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { NgChartsModule } from 'ng2-charts';

import { AppComponent } from './app.component';
import { DashboardComponent } from './components/dashboard/dashboard.component';
import { SocketService } from './services/socket.service';

@NgModule({
  declarations: [
    AppComponent,
    DashboardComponent
  ],
  imports: [
    BrowserModule,
    NgChartsModule
  ],
  providers: [SocketService],
  bootstrap: [AppComponent]
})
export class AppModule { }
```

### 6. Ou configurar como standalone (Angular 14+)

No `app.config.ts`:

```typescript
import { ApplicationConfig } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideCharts, withDefaultRegisterables } from 'ng2-charts';

import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideRouter(routes),
    provideCharts(withDefaultRegisterables())
  ]
};
```

## 🚀 Executar

### Terminal 1 - Backend
```bash
cd backsockt
npm start
```

### Terminal 2 - Angular
```bash
cd app-angular-socket
ng serve
```

Acesse: `http://localhost:4200`

## 🎨 Resultado Esperado

Você verá:
- ✅ Gráfico de linha mostrando temperatura e umidade atualizando em tempo real
- ✅ Gráfico de barras mostrando vendas por produto acumuladas
- ✅ Painel de métricas atualizando automaticamente
- ✅ Botões para solicitar dados sob demanda

## 📝 Notas Importantes

1. **CORS**: Certifique-se de que o backend permite conexões do Angular
2. **Performance**: Limite o número de pontos nos gráficos (recomendado: 20-50)
3. **Memória**: Use `ngOnDestroy` para desconectar o Socket.IO
4. **Produção**: Configure variáveis de ambiente para URLs do servidor
