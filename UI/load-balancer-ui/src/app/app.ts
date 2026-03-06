import { Component, signal, inject, OnInit, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { LoadBalancingAlgorithm } from './enums/load-balancing-algorithm';
import { TransactionResponse } from './models/transaction-response';
import { LoadBalancerApiService, PerformanceResult } from './services/load-balancer-api.service';
import { RequestVisualizerComponent } from './components/request-visualizer';

@Component({
  selector: 'app-root',
  imports: [CommonModule, FormsModule, RequestVisualizerComponent],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App implements OnInit {
  private apiService = inject(LoadBalancerApiService);

  serverAlgorithm = signal<LoadBalancingAlgorithm>(LoadBalancingAlgorithm.RoundRobin);
  currentServerAlgorithm = signal<LoadBalancingAlgorithm>(LoadBalancingAlgorithm.RoundRobin);
  pendingAlgorithm = signal<LoadBalancingAlgorithm | null>(null);
  showUpdateNotice = signal<boolean>(false);
  updateCountdown = signal<number>(0);

  selectedAlgorithm = signal<LoadBalancingAlgorithm>(LoadBalancingAlgorithm.RoundRobin);
  batchSize = signal<number>(30);
  useLoadBalancer = signal<boolean>(true);
  sendSynchronous = signal<boolean>(false);
  requestGroupId = signal<string>('');
  showAlgorithmInfo = signal<boolean>(false);
  isLoading = signal<boolean>(false);
  lastRequestGroupId = signal<string | null>(null);
  countdown = signal<number>(0);

  transactions = signal<TransactionResponse[]>([]);
  isLoadingTransactions = signal<boolean>(false);

  performanceResults = signal<PerformanceResult[]>([]);
  isLoadingPerformance = signal<boolean>(false);
  speedImprovement = signal<number>(0);
  showSynchronous = signal<boolean>(false);

  hasAlgorithmChanged = computed(() => this.serverAlgorithm() !== this.currentServerAlgorithm());

  serverDistribution = computed(() => {
    const txns = this.transactions();
    const servers = ['API-3001', 'API-3002', 'API-3003', 'API-3004', 'API-3005'];
    const distribution: Record<string, number> = {};
    
    servers.forEach(server => {
      distribution[server] = txns.filter(t => t.serverProcessed === server).length;
    });
    
    return Object.entries(distribution).map(([server, count]) => ({ server, count }));
  });

  timeBetweenRequests = computed(() => {
    const txns = this.transactions();
    if (txns.length < 2) return 0;
    const times = txns.map(t => new Date(t.dateTime).getTime());
    return Math.max(...times) - Math.min(...times);
  });

  algorithms = Object.values(LoadBalancingAlgorithm).filter(a => a !== LoadBalancingAlgorithm.SingleServer);
  batchSizes = [30, 50, 200, 500, 1000];

  algorithmDescriptions: Record<LoadBalancingAlgorithm, string> = {
    [LoadBalancingAlgorithm.RoundRobin]: 'Distributes requests sequentially across all servers in a circular pattern. Each server gets exactly one request before the cycle repeats. Simple and fair, works well when all servers have similar capacity.',
    [LoadBalancingAlgorithm.LeastConnections]: 'Routes each new request to the server with the fewest active connections. Ideal for long-lived connections or sessions, as it automatically balances based on current server load rather than just request count.',
    [LoadBalancingAlgorithm.Random]: 'Selects a random server for each request with no consideration for server state or load. Simple to implement but can result in uneven distribution over short periods.',
    [LoadBalancingAlgorithm.WeightedRoundRobin]: 'Like Round Robin, but some servers are assigned higher weights and receive proportionally more requests. Useful when servers have different capacities or performance tiers.',
    [LoadBalancingAlgorithm.SingleServer]: 'All requests are sent to a single specified server. Useful for testing or when one server is designated for specific tasks.'
  };

  ngOnInit(): void {
    this.loadServerConfiguration();
  }

  private loadServerConfiguration(): void {
    this.apiService.getAlgorithmConfiguration().subscribe({
      next: (config: any) => {
        this.serverAlgorithm.set(config.name);
        this.currentServerAlgorithm.set(config.name);
      },
      error: (err: any) => {
        console.error('Failed to load algorithm configuration:', err);
      }
    });
  }

  onUpdateServerAlgorithm(): void {
    const newAlgorithm = this.serverAlgorithm();
    this.currentServerAlgorithm.set(newAlgorithm);
    this.pendingAlgorithm.set(newAlgorithm);
    this.showUpdateNotice.set(true);
    this.startUpdateCountdown();

    this.apiService.updateAlgorithmConfiguration(newAlgorithm).subscribe({
      next: () => {
        console.log('Algorithm update sent to server');
      },
      error: (err: any) => {
        console.error('Failed to update algorithm:', err);
        this.showUpdateNotice.set(false);
      }
    });
  }

  openAlgorithmInfo(): void {
    this.showAlgorithmInfo.set(true);
  }

  closeAlgorithmInfo(): void {
    this.showAlgorithmInfo.set(false);
  }

  onSendBatchRequest(): void {
    const groupId = this.generateRequestGroupId();
    this.lastRequestGroupId.set(groupId);
    this.isLoading.set(true);

    const useLoadBalancer = this.useLoadBalancer();
    const sendSynchronous = this.sendSynchronous();

    let request$;
    if (useLoadBalancer && sendSynchronous) {
      request$ = this.apiService.sendBatchRequestsSequential(this.batchSize(), groupId, this.serverAlgorithm());
    } else if (!useLoadBalancer && !sendSynchronous) {
      request$ = this.apiService.sendBatchRequestsSingleApi(this.batchSize(), groupId, this.serverAlgorithm());
    } else if (useLoadBalancer && !sendSynchronous) {
      request$ = this.apiService.sendBatchRequests(this.batchSize(), groupId, this.serverAlgorithm());
    } else {
      request$ = this.apiService.sendBatchRequestsSingleApiSequential(this.batchSize(), groupId, this.serverAlgorithm());
    }

    this.isLoadingTransactions.set(true);
    request$.subscribe({
      next: (responses: any) => {
        this.isLoading.set(false);
        this.isLoadingTransactions.set(false);
        console.log('Batch requests completed:', responses.length);
      },
      error: (err: any) => {
        console.error('Batch request failed:', err);
        this.isLoading.set(false);
        this.isLoadingTransactions.set(false);
      }
    });
  }

  onViewTransactionHistory(): void {
    const groupId = this.requestGroupId();
    if (!groupId || groupId.trim() === '') {
      console.error('Please enter a valid Request Group ID');
      return;
    }

    this.isLoadingTransactions.set(true);
    this.apiService.getTransactionHistory(groupId).subscribe({
      next: (data: any) => {
        const transactions = data.map((t: any) => ({
          algorithmName: t.algorithmName,
          requestGroupId: t.requestGroupId,
          serverProcessed: t.serverProcessed,
          dateTime: t.datetime,
          requestOrder: t.requestOrder
        }));
        this.transactions.set(transactions);
        this.isLoadingTransactions.set(false);
        console.log('Transactions loaded:', transactions.length);
      },
      error: (err: any) => {
        console.error('Failed to load transactions:', err);
        this.isLoadingTransactions.set(false);
      }
    });
  }

  //Instead of copying, we could just move value to transactions, but this is nicer for db use.
  onCopyRequestGroupId(): void {
    const id = this.lastRequestGroupId();
    if (id) {
      navigator.clipboard.writeText(id).then(() => {
        console.log('Request Group ID copied to clipboard');
      });
    }
  }

  onDownloadCsv(): void {
    const txns = this.transactions();
    if (txns.length === 0) return;

    const header = 'Request #,Server,Timestamp';
    const rows = txns.map(t => `${t.requestOrder},${t.serverProcessed},${t.dateTime}`);
    const csvContent = [header, ...rows].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    
    const link = document.createElement('a');
    link.href = url;
    link.download = `transactions-${txns[0].requestGroupId}.csv`;
    link.click();
    
    URL.revokeObjectURL(url);
  }

  onViewPerformanceResults(): void {
    this.isLoadingPerformance.set(true);

    this.apiService.getPerformanceResults().subscribe({
      next: (results) => {
        this.performanceResults.set(results);
        this.calculateSpeedImprovement(results);
        this.isLoadingPerformance.set(false);
      },
      error: (err) => {
        console.error('Failed to load performance results:', err);
        this.isLoadingPerformance.set(false);
      }
    });
  }

  private calculateSpeedImprovement(results: PerformanceResult[]): void {
    // Find single server async time
    const singleServer = results.find(r => r.algorithmName === 'SingleServer' && !r.isSynchronous);
    
    // Find fastest load balanced async algorithm
    const loadBalancedAsync = results.filter(r => r.algorithmName !== 'SingleServer' && !r.isSynchronous);
    const fastest = loadBalancedAsync.reduce((min, r) => r.averageMs < min.averageMs ? r : min, loadBalancedAsync[0]);

    if (singleServer && fastest && singleServer.averageMs > 0) {
      const improvement = ((singleServer.averageMs - fastest.averageMs) / singleServer.averageMs) * 100;
      this.speedImprovement.set(Math.round(improvement));
    }
  }

  private generateRequestGroupId(): string {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
      const r = Math.random() * 16 | 0;
      const v = c === 'x' ? r : (r & 0x3 | 0x8);
      return v.toString(16);
    });
  }

  private startCountdown(): void {
    this.countdown.set(30);
    const interval = setInterval(() => {
      const current = this.countdown();
      if (current > 0) {
        this.countdown.set(current - 1);
      } else {
        clearInterval(interval);
      }
    }, 1000);
  }

  private startUpdateCountdown(): void {
    this.updateCountdown.set(30);
    const interval = setInterval(() => {
      const current = this.updateCountdown();
      if (current > 0) {
        this.updateCountdown.set(current - 1);
      } else {
        clearInterval(interval);
        this.showUpdateNotice.set(false);
      }
    }, 1000);
  }
}
