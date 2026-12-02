import { Component, OnInit, OnDestroy, inject } from '@angular/core';
import { IonApp, IonRouterOutlet } from '@ionic/angular/standalone';
import { ToastController } from '@ionic/angular';
import { addIcons } from 'ionicons';
import {
  logOutOutline, personCircleOutline, cameraOutline, personOutline, sparklesOutline,
  leafOutline, closeCircle, addOutline, arrowBackOutline, colorPaletteOutline,
  gameControllerOutline, cashOutline, optionsOutline, refreshOutline, send, heart, close,
  closeOutline, heartOutline, chatbubblesOutline, chatbubbleOutline, locationOutline, settingsOutline,
  notificationsOutline, languageOutline, lockClosedOutline, sunnyOutline, moonOutline,
  phonePortraitOutline, informationCircleOutline, trashOutline, chevronDownOutline,
  chevronUpOutline, chevronForwardOutline, textOutline
} from 'ionicons/icons';
import { Preferences } from '@capacitor/preferences';
import { TranslateService } from '@ngx-translate/core';
import { Auth, onAuthStateChanged } from '@angular/fire/auth';
import { Firestore, collection, onSnapshot, query, orderBy, updateDoc, doc } from '@angular/fire/firestore';
import { LocalNotifications } from '@capacitor/local-notifications';

@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  standalone: true,
  imports: [IonApp, IonRouterOutlet],
})
export class AppComponent implements OnInit, OnDestroy {

  private translate = inject(TranslateService);
  private auth = inject(Auth);
  private firestore = inject(Firestore);
  private toastCtrl = inject(ToastController);
  private unsubNotif: any = null;

  constructor() {
    addIcons({
      logOutOutline, personCircleOutline, cameraOutline, personOutline, sparklesOutline,
      leafOutline, closeCircle, addOutline, arrowBackOutline, colorPaletteOutline,
      gameControllerOutline, cashOutline, optionsOutline, refreshOutline, send, heart, close,
      closeOutline, heartOutline, chatbubblesOutline, chatbubbleOutline, locationOutline, settingsOutline,
      notificationsOutline, languageOutline, lockClosedOutline, sunnyOutline, moonOutline,
      phonePortraitOutline, informationCircleOutline, trashOutline, chevronDownOutline,
      chevronUpOutline, chevronForwardOutline, textOutline
    });
  }

  async ngOnInit() {
    await this.cargarTema();
    await this.cargarFuente();
    await this.cargarIdioma();
    this.ocultarSplash();
    this.escucharNotificaciones();
  }

  ngOnDestroy() {
    if (this.unsubNotif) this.unsubNotif();
  }

  private escucharNotificaciones() {
    onAuthStateChanged(this.auth, (user) => {
      if (this.unsubNotif) {
        this.unsubNotif();
        this.unsubNotif = null;
      }

      if (!user) return;

      const notifRef = collection(this.firestore, `notificaciones/${user.uid}/items`);
      let cargaInicial = true;

      this.unsubNotif = onSnapshot(notifRef, async (snapshot) => {

        if (cargaInicial) {
          cargaInicial = false;
          return;

        }

        const nuevas = snapshot.docChanges().filter(change =>
          change.type === 'added' && change.doc.data()['leida'] === false
        );

        for (const cambio of nuevas) {
          const data = cambio.doc.data();
          const nombre = data['deNombre'] || 'Alguien';
          const tipo = data['tipo'];

          if (tipo === 'like') {

            const toast = await this.toastCtrl.create({
              message: `💛 ¡${nombre} te ha dado like!`,
              duration: 4000,
              position: 'top',
              color: 'warning',
              buttons: [{ text: '👀 Ver', role: 'cancel' }]
            });
            await toast.present();

            await this.lanzarNotificacionLocal(nombre);

            await updateDoc(
              doc(this.firestore, `notificaciones/${user.uid}/items/${cambio.doc.id}`),
              { leida: true }
            );

          }
        }
      });

    });
   }

  private async lanzarNotificacionLocal(nombre: string) {
    try {
      const { display } = await LocalNotifications.checkPermissions();
      if (display !== 'granted') return;
      await LocalNotifications.schedule({
        notifications: [{
          id: Math.floor(Math.random() * 100000),
          title: '¡Tienes un nuevo like! 💛',
          body: `${nombre} te ha dado like. ¡Entra a verlo!`,
          schedule: { at: new Date(Date.now() + 500) },
          sound: 'default'
        }]
      });
     } catch (e) {}
  }

  private async cargarIdioma() {
    const { value } = await Preferences.get({ key: 'idioma' });
    const idioma = value ?? 'es';

    this.translate.setDefaultLang('es');
    this.translate.use(idioma);
  }

  private ocultarSplash() {
    setTimeout(() => {
      const splash = document.getElementById('custom-splash');
      if (splash) {
        splash.style.opacity = '0';
        setTimeout(() => splash.remove(), 500);
      }

    }, 2500);
  }

  private async cargarTema() {
    const { value } = await Preferences.get({ key: 'tema' });
    const tema = value ?? 'auto';
    if (tema === 'dark') {
      document.body.classList.add('dark');
      document.body.classList.remove('light');
    } else if (tema === 'light') {
      document.body.classList.add('light');
      document.body.classList.remove('dark');
    } else {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      prefersDark ? document.body.classList.add('dark') : document.body.classList.remove('dark');
    }
  }

  private async cargarFuente() {
    const { value } = await Preferences.get({ key: 'fuente' });
    const sizes: Record<string, string> = { small: '14px', normal: '16px', large: '19px' };
    const tamano = value ?? 'normal';
    document.documentElement.style.setProperty('--ion-font-size', sizes[tamano] ?? '16px');
  }
}
