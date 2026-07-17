/**
 * Tüm domain modellerinin türediği temel arayüz.
 * id, createdAt ve updatedAt alanları her ana modelde zorunludur (proje şartı).
 */
export interface BaseEntity {
  id: string;
  createdAt: string; // ISO 8601
  updatedAt: string; // ISO 8601
}

/** Basit sayfalama isteği. Liste ekranlarındaki tüm servis çağrılarında kullanılır. */
export interface PageRequest {
  page: number; // 1 tabanlı
  pageSize: number;
  search?: string;
  sortField?: string;
  sortDirection?: 'asc' | 'desc';
  /**
   * Alan adı -> beklenen değer eşlemesi (tam eşleşme filtresi).
   * Örn: { status: 'YAYINDA', category: 'Yazılım' } — sadece bu iki alanı
   * birebir eşleşen kayıtlar döner. Arama (search) alt-string eşleşmesi
   * yaparken, filters TAM eşleşme yapar — ikisi farklı amaçlara hizmet eder.
   */
  filters?: Record<string, string>;
}

/** Sayfalanmış sonuç zarfı. */
export interface PagedResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}