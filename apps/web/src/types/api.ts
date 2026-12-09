export interface Pagination {
  size: number;
  total_data: number;
  total_pages: number;
}

export interface MetadataSuccess {
  status: 'success';
  execution_time: number;
  pagination?: Pagination | null;
}

/** Envelope every backend endpoint returns (BaseResponse in apps/backend). */
export interface BaseResponse<T> {
  data: T;
  metaData: MetadataSuccess;
}
