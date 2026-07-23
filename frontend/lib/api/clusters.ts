import { ClusterListResponse, ClusterDetailResponse, ClusterHistoryResponse } from '../types';

const NODE_URL = process.env.NEXT_PUBLIC_NODE_URL || 'http://localhost:4000';

export async function getClusters(): Promise<ClusterListResponse> {
  const res = await fetch(`${NODE_URL}/api/clusters`, { cache: 'no-store' });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.error || `Failed to fetch active clusters (${res.status})`);
  }
  return res.json();
}

export async function getClusterDetail(clusterId: string): Promise<ClusterDetailResponse> {
  const res = await fetch(`${NODE_URL}/api/clusters/${clusterId}`, { cache: 'no-store' });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.error || `Failed to fetch cluster detail (${res.status})`);
  }
  return res.json();
}

export async function getClusterHistory(): Promise<ClusterHistoryResponse> {
  const res = await fetch(`${NODE_URL}/api/clusters/history`, { cache: 'no-store' });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.error || `Failed to fetch cluster history (${res.status})`);
  }
  return res.json();
}
