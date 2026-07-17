import { APP_INITIALIZER, ApplicationConfig, LOCALE_ID } from '@angular/core';
import { registerLocaleData } from '@angular/common';
import localeTr from '@angular/common/locales/tr';
import { provideRouter, TitleStrategy } from '@angular/router';

import { routes } from './app.routes';
import { StaticTitleStrategy } from './core/services/static-title.strategy';
import { StorageService } from './core/services/storage.service';
import { resetStorageToFullSeed } from './core/services/storage-reset';

registerLocaleData(localeTr);

export const appConfig: ApplicationConfig = {
  providers: [
    provideRouter(routes),
    { provide: LOCALE_ID, useValue: 'tr' },
    { provide: TitleStrategy, useClass: StaticTitleStrategy },
    {
      provide: APP_INITIALIZER,
      useFactory: (storage: StorageService) => () => resetStorageToFullSeed(storage),
      deps: [StorageService],
      multi: true,
    },
  ],
};
