import { Injectable } from '@angular/core';

/**
 * localStorage üzerine ince, tip-güvenli bir katman.
 * Uygulamadaki HİÇBİR başka dosya doğrudan window.localStorage'a dokunmaz;
 * hepsi bu servis üzerinden geçer (tek sorumluluk + tek nokta hata yönetimi).
 */
@Injectable({ providedIn: 'root' })
export class StorageService {
  private readonly keyPrefix = 'egitim-akademisi:';

  get<T>(key: string): T | null {
    const raw = localStorage.getItem(this.buildKey(key));
    if (raw === null) {
      return null;
    }
    try {
      return JSON.parse(raw) as T;
    } catch {
      console.error(`StorageService: '${key}' anahtarındaki veri bozuk, null döndürülüyor.`);
      return null;
    }
  }

  set<T>(key: string, value: T): void {
    localStorage.setItem(this.buildKey(key), JSON.stringify(value));
  }

  remove(key: string): void {
    localStorage.removeItem(this.buildKey(key));
  }

  has(key: string): boolean {
    return localStorage.getItem(this.buildKey(key)) !== null;
  }

  private buildKey(key: string): string {
    return `${this.keyPrefix}${key}`;
  }
}