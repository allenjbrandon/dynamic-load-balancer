import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, forkJoin } from 'rxjs';
import { LoadBalancingAlgorithm } from '../enums/load-balancing-algorithm';

interface AlgorithmConfiguration {
  id: string;
  name: LoadBalancingAlgorithm;
  datetime: Date;
}

interface TransactionRequest {
  algorithmName: LoadBalancingAlgorithm;
  requestGroupId: string;
  requestOrder: number;
  isSynchronous: boolean;
}

interface TransactionResponse {
  id: string;
  algorithmId: string;
  requestGroupId: string;
  serverProcessed: string;
  requestOrder: number;
  datetime: Date;
}

@Injectable({
  providedIn: 'root'
})
export class LoadBalancerApiService {
  //Load balancer
  private apiUrl = 'http://localhost:5072/api';

  //Single API server
  private singleApiUrl = 'http://localhost:3001/api';


  constructor(private http: HttpClient) {}

  getAlgorithmConfiguration(): Observable<AlgorithmConfiguration> {
    return this.http.get<AlgorithmConfiguration>(`${this.apiUrl}/algorithm-configuration`);
  }

  updateAlgorithmConfiguration(algorithmName: LoadBalancingAlgorithm): Observable<AlgorithmConfiguration> {
    return this.http.post<AlgorithmConfiguration>(`${this.apiUrl}/algorithm-configuration`, {
      name: algorithmName
    });
  }

  // Parallel version - sends all requests at once
  sendBatchRequests(batchSize: number, requestGroupId: string, algorithmName: LoadBalancingAlgorithm): Observable<TransactionResponse[]> {
    const requests: Observable<TransactionResponse>[] = [];

    for (let i = 1; i <= batchSize; i++) {
      const payload: TransactionRequest = {
        algorithmName: algorithmName,
        requestGroupId: requestGroupId,
        requestOrder: i,
        isSynchronous: false
      };
      requests.push(this.http.post<TransactionResponse>(`${this.apiUrl}/transactions`, payload));
    }

    return forkJoin(requests);
  }

  // Sequential version - sends requests one at a time for clearer round-robin demonstration
  sendBatchRequestsSequential(batchSize: number, requestGroupId: string, algorithmName: LoadBalancingAlgorithm): Observable<TransactionResponse[]> {
    return new Observable<TransactionResponse[]>(observer => {
      const results: TransactionResponse[] = [];
      
      const sendNext = async (index: number) => {
        if (index > batchSize) {
          observer.next(results);
          observer.complete();
          return;
        }

        const payload: TransactionRequest = {
          algorithmName: algorithmName,
          requestGroupId: requestGroupId,
          requestOrder: index,
          isSynchronous: true
        };

        this.http.post<TransactionResponse>(`${this.apiUrl}/transactions`, payload).subscribe({
          next: (response) => {
            results.push(response);
            sendNext(index + 1);
          },
          error: (err) => observer.error(err)
        });
      };

      sendNext(1);
    });
  }

  // Parallel version - sends all requests at once
  // Yes, we could have passed the server in or decided on the server based on an extra parameter.
  // But for clarity and simplicity in the demo, we have a separate method for single server requests.
  sendBatchRequestsSingleApi(batchSize: number, requestGroupId: string, algorithmName: LoadBalancingAlgorithm): Observable<TransactionResponse[]> {
    const requests: Observable<TransactionResponse>[] = [];

    for (let i = 1; i <= batchSize; i++) {
      const payload: TransactionRequest = {
        algorithmName: LoadBalancingAlgorithm.SingleServer,
        requestGroupId: requestGroupId,
        requestOrder: i,
        isSynchronous: false
      };
      requests.push(this.http.post<TransactionResponse>(`${this.singleApiUrl}/transactions`, payload));
    }

    return forkJoin(requests);
  }

  // Sequential version - sends requests one at a time for clearer round-robin demonstration
  sendBatchRequestsSingleApiSequential(batchSize: number, requestGroupId: string, algorithmName: LoadBalancingAlgorithm): Observable<TransactionResponse[]> {
    return new Observable<TransactionResponse[]>(observer => {
      const results: TransactionResponse[] = [];
      
      const sendNext = async (index: number) => {
        if (index > batchSize) {
          observer.next(results);
          observer.complete();
          return;
        }

        const payload: TransactionRequest = {
          algorithmName: LoadBalancingAlgorithm.SingleServer,
          requestGroupId: requestGroupId,
          requestOrder: index,
          isSynchronous: true
        };

        this.http.post<TransactionResponse>(`${this.singleApiUrl}/transactions`, payload).subscribe({
          next: (response) => {
            results.push(response);
            sendNext(index + 1);
          },
          error: (err) => observer.error(err)
        });
      };

      sendNext(1);
    });
  }

  getTransactionHistory(requestGroupId: string): Observable<TransactionResponse[]> {
    return this.http.get<TransactionResponse[]>(`${this.apiUrl}/transactions/${requestGroupId}`);
  }

  getPerformanceResults(): Observable<PerformanceResult[]> {
    return this.http.get<PerformanceResult[]>(`${this.singleApiUrl}/performance-results`);
  }
}

export interface PerformanceResult {
  algorithmName: string;
  isSynchronous: boolean;
  averageMs: number;
}


