export type SortDirection = 'asc' | 'desc';

/**
 * Liste sayfalarındaki client-side sıralamalar için ortak karşılaştırıcı.
 * Türkçe metinlerde doğru sıralama için `localeCompare('tr')` kullanır;
 * sayı/tarih (ISO string)/boolean değerlerde standart karşılaştırmaya düşer.
 * `null`/`undefined`/boş string değerler sıralama yönünden bağımsız olarak
 * her zaman listenin sonuna atılır.
 */
export function compareForSort(a: unknown, b: unknown, direction: SortDirection): number {
  const aEmpty = a === null || a === undefined || a === '';
  const bEmpty = b === null || b === undefined || b === '';

  if (aEmpty && bEmpty) return 0;
  if (aEmpty) return 1;
  if (bEmpty) return -1;

  let result: number;
  if (typeof a === 'string' && typeof b === 'string') {
    result = a.localeCompare(b, 'tr');
  } else if (a === b) {
    result = 0;
  } else {
    result = a! > b! ? 1 : -1;
  }

  return direction === 'desc' ? -result : result;
}
