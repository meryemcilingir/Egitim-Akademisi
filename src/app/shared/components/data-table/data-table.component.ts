import { Component, input, output } from '@angular/core';
import { PagedResult } from '../../../core/models';

export interface TableColumn<T> {
  key: keyof T & string;
  label: string;
  /** Hücre değerini özel formatlamak için (örn. tarih, para birimi, enum etiketi). */
  formatter?: (value: T) => string;
}

/**
 * Tüm liste ekranlarının ortak tablo bileşeni.
 * Sayfalama, sıralama ve satıra tıklama davranışını tek yerde tanımlar;
 * her feature kendi sütun tanımını ve verisini sağlar.
 * Veri çekme mantığını (servis çağrısı) İÇERMEZ — bu bileşen sadece
 * kendisine verilen veriyi gösterir, "dumb component" prensibi.
 */
@Component({
  selector: 'app-data-table',
  standalone: true,
  templateUrl: './data-table.component.html',
  styleUrl: './data-table.component.scss',
})
export class DataTableComponent<T extends { id: string }> {
  readonly columns = input.required<TableColumn<T>[]>();
  readonly result = input.required<PagedResult<T> | null>();
  readonly loading = input<boolean>(false);
  readonly emptyMessage = input<string>('Kayıt bulunamadı.');

  readonly pageChange = output<number>();
  readonly sortChange = output<keyof T & string>();
  readonly rowClick = output<T>();

  cellValue(row: T, column: TableColumn<T>): string {
    if (column.formatter) {
      return column.formatter(row);
    }
    return String(row[column.key] ?? '');
  }

  totalPages(result: PagedResult<T>): number {
    return Math.max(1, Math.ceil(result.total / result.pageSize));
  }
}