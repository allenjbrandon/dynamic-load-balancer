import { LoadBalancingAlgorithm } from '../enums/load-balancing-algorithm';

export interface TransactionResponse {
  algorithmName: LoadBalancingAlgorithm;
  requestGroupId: string;
  serverProcessed: string;
  dateTime: Date;
  requestOrder: number;
}
