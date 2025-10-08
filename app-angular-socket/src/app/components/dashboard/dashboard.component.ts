/**
 * Dashboard Component - Sistema de Visualização de Dados em Tempo Real
 * 
 * @author Samuel Lisboa
 * @company MiStarts - Soluções Tecnológicas
 * @website https://mistarts.com.br
 * @email samuellisboa97@gmail.com
 * @phone +55 75 99846 0383
 * 
 * @description
 * Componente de dashboard que exibe dados em tempo real através de Socket.IO
 * com gráficos interativos usando ng2-charts (Chart.js)
 */

import { Component, OnInit, OnDestroy, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { BaseChartDirective } from 'ng2-charts';
import { ChartConfiguration, ChartType } from 'chart.js';
import { Subscription } from 'rxjs';
import { SocketService } from '../../services/socket.service';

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
  imports: [CommonModule, BaseChartDirective],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css'
})
export class DashboardComponent implements OnInit, OnDestroy {
  private subscriptions: Subscription[] = [];
  
  // Status de conexão
  protected readonly conectado = signal(false);
  
  // Configuração do gráfico de temperatura/umidade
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
        text: '🌡️ Monitoramento de Sensores em Tempo Real',
        font: {
          size: 16
        }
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
          'rgba(153, 102, 255, 0.7)',
          'rgba(255, 159, 64, 0.7)'
        ],
        borderColor: [
          'rgb(255, 99, 132)',
          'rgb(54, 162, 235)',
          'rgb(255, 206, 86)',
          'rgb(75, 192, 192)',
          'rgb(153, 102, 255)',
          'rgb(255, 159, 64)'
        ],
        borderWidth: 2
      }
    ],
    labels: []
  };

  public barChartOptions: ChartConfiguration['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: false
      },
      title: {
        display: true,
        text: '💰 Vendas por Produto',
        font: {
          size: 16
        }
      }
    },
    scales: {
      y: {
        beginAtZero: true
      }
    }
  };

  public barChartType: ChartType = 'bar';

  // Dados das métricas
  protected readonly metricas = signal<DadosMetrica | null>(null);
  
  // Últimos dados de sensores
  protected readonly ultimoSensor = signal<DadosSensor | null>(null);

  constructor(private socketService: SocketService) {}

  ngOnInit(): void {
    console.log('🚀 Iniciando Dashboard...');
    this.socketService.connect();
    this.setupSocketListeners();
  }

  ngOnDestroy(): void {
    console.log('🛑 Finalizando Dashboard...');
    this.subscriptions.forEach(sub => sub.unsubscribe());
    this.socketService.disconnect();
  }

  private setupSocketListeners(): void {
    // Status de conexão
    const statusSub = this.socketService.onConnectionStatus().subscribe(
      (status: boolean) => {
        this.conectado.set(status);
        console.log(status ? '✅ Conectado ao servidor' : '❌ Desconectado do servidor');
      }
    );
    this.subscriptions.push(statusSub);

    // Histórico de sensores
    const historicoSub = this.socketService.on('historico-sensores').subscribe(
      (dados: DadosSensor[]) => {
        console.log('📜 Histórico de sensores recebido:', dados.length, 'registros');
        this.processarHistoricoSensores(dados);
      }
    );
    this.subscriptions.push(historicoSub);

    // Dados de sensores em tempo real
    const sensoresSub = this.socketService.on('dados-sensores').subscribe(
      (dados: DadosSensor) => {
        console.log('🌡️ Novos dados de sensores:', dados);
        this.ultimoSensor.set(dados);
        this.atualizarGraficoSensores(dados);
      }
    );
    this.subscriptions.push(sensoresSub);

    // Histórico de vendas
    const historicoVendasSub = this.socketService.on('historico-vendas').subscribe(
      (dados: DadosVenda[]) => {
        console.log('📜 Histórico de vendas recebido:', dados.length, 'registros');
        this.processarHistoricoVendas(dados);
      }
    );
    this.subscriptions.push(historicoVendasSub);

    // Dados de vendas
    const vendasSub = this.socketService.on('dados-vendas').subscribe(
      (dados: DadosVenda) => {
        console.log('💰 Nova venda:', dados);
        this.atualizarGraficoVendas(dados);
      }
    );
    this.subscriptions.push(vendasSub);

    // Métricas
    const metricasSub = this.socketService.on('dados-metricas').subscribe(
      (dados: DadosMetrica) => {
        this.metricas.set(dados);
      }
    );
    this.subscriptions.push(metricasSub);
  }

  private processarHistoricoSensores(dados: DadosSensor[]): void {
    const maxPontos = 20;
    const dadosLimitados = dados.slice(-maxPontos);

    this.lineChartData.labels = dadosLimitados.map(d => 
      new Date(d.timestamp).toLocaleTimeString('pt-BR', { 
        hour: '2-digit', 
        minute: '2-digit', 
        second: '2-digit' 
      })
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
    const timeLabel = new Date(dados.timestamp).toLocaleTimeString('pt-BR', { 
      hour: '2-digit', 
      minute: '2-digit', 
      second: '2-digit' 
    });
    
    labels.push(timeLabel);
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

  private processarHistoricoVendas(dados: DadosVenda[]): void {
    // Agrupar vendas por produto
    const vendasPorProduto: { [key: string]: number } = {};
    
    dados.forEach(venda => {
      if (vendasPorProduto[venda.produto]) {
        vendasPorProduto[venda.produto] += venda.quantidade;
      } else {
        vendasPorProduto[venda.produto] = venda.quantidade;
      }
    });

    this.barChartData.labels = Object.keys(vendasPorProduto);
    this.barChartData.datasets[0].data = Object.values(vendasPorProduto);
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
  protected solicitarDados(tipo: string): void {
    console.log(`📊 Solicitando dados: ${tipo}`);
    this.socketService.emit('solicitar-dados', tipo);
  }

  // Formatar timestamp
  protected formatarTimestamp(timestamp: string): string {
    return new Date(timestamp).toLocaleString('pt-BR');
  }
}
