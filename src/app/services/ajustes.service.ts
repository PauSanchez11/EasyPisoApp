import { Injectable, Renderer2, RendererFactory2, inject } from '@angular/core';
import { Preferences } from '@capacitor/preferences';

@Injectable({
  providedIn: 'root'
})
export class AjustesService {

  private renderer: Renderer2;
  private rendererFactory = inject(RendererFactory2);

  constructor() {
    this.renderer = this.rendererFactory.createRenderer(null, null);
  }

  async guardarAjuste(clave: string, valor: any) {
    await Preferences.set({
      key: clave,
      value: JSON.stringify(valor),
    });
  }

  async cargarAjustes() {
    const { keys } = await Preferences.keys();
    const ajustes: Record<string, any> = {};
    for (const key of keys) {
      const { value } = await Preferences.get({ key });
      if (value) {
        try {
          ajustes[key] = JSON.parse(value);
        } catch {
          ajustes[key] = value;
        }
      }
    }
    return ajustes;
  }

  aplicarTema(tema: 'light' | 'dark' | 'auto') {
    if (tema === 'auto') {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      this.renderer.removeClass(document.body, prefersDark ? 'light' : 'dark');
      this.renderer.addClass(document.body, prefersDark ? 'dark' : 'light');
    } else {
      this.renderer.removeClass(document.body, tema === 'dark' ? 'light' : 'dark');
      this.renderer.addClass(document.body, tema);
    }
    this.guardarAjuste('tema', tema);
  }

  aplicarColorAcento(color: string) {
    document.documentElement.style.setProperty('--ion-color-primary', color);
    this.guardarAjuste('colorAcento', color);
  }
}
