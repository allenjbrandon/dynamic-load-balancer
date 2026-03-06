import { Component, Input, OnChanges, OnInit, SimpleChanges, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TransactionResponse } from '../models/transaction-response';

interface AnimatedRequest {
  id: number;
  serverIndex: number;
  color: string;
}

@Component({
  selector: 'app-request-visualizer',
  imports: [CommonModule],
  templateUrl: './request-visualizer.html',
  styleUrl: './request-visualizer.scss'
})
export class RequestVisualizerComponent implements OnInit, OnChanges {
  @Input() transactions: TransactionResponse[] = [];

  readonly servers = ['API-3001', 'API-3002', 'API-3003', 'API-3004', 'API-3005'];
  readonly serverColors: Record<string, string> = {
    'API-3001': '#ef4444',
    'API-3002': '#22c55e',
    'API-3003': '#3b82f6',
    'API-3004': '#eab308',
    'API-3005': '#a855f7'
  };

  serverCounts = signal<number[]>([0, 0, 0, 0, 0]);
  animatedRequests = signal<AnimatedRequest[]>([]);
  private animationTimeouts: number[] = [];

  ngOnInit(): void {
    if (this.transactions.length > 0) {
      this.resetAndAnimate();
    }
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['transactions'] && this.transactions.length > 0) {
      this.resetAndAnimate();
    }
  }

  onReplay(): void {
    this.resetAndAnimate();
  }

  private resetAndAnimate(): void {
    this.animationTimeouts.forEach(id => clearTimeout(id));
    this.animationTimeouts = [];
    this.animatedRequests.set([]);
    this.serverCounts.set([0, 0, 0, 0, 0]);

    this.transactions.forEach((transaction, index) => {
      const timeoutId = window.setTimeout(() => {
        this.addRequest(transaction, index);
      }, index * 400);
      this.animationTimeouts.push(timeoutId);
    });
  }

  private addRequest(transaction: TransactionResponse, id: number): void {
    const serverIndex = this.servers.indexOf(transaction.serverProcessed);
    if (serverIndex === -1) return;

    this.animatedRequests.update(requests => [
      ...requests,
      {
        id,
        serverIndex,
        color: this.serverColors[transaction.serverProcessed]
      }
    ]);

    setTimeout(() => {
      this.serverCounts.update(counts => {
        const newCounts = [...counts];
        newCounts[serverIndex]++;
        return newCounts;
      });
      this.animatedRequests.update(requests => requests.filter(r => r.id !== id));
    }, 2000);
  }

  getServerColor(server: string): string {
    return this.serverColors[server];
  }
}
