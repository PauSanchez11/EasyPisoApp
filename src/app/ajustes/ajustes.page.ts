import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonicModule, AlertController, ToastController } from '@ionic/angular';
import { trigger, state, style, animate, transition } from '@angular/animations';
import { Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { Preferences } from '@capacitor/preferences';
import { Auth } from '@angular/fire/auth';
import { Firestore, doc, getDoc } from '@angular/fire/firestore';
import { LocalNotifications } from '@capacitor/local-notifications';
import { TranslateModule, TranslateService } from '@ngx-translate/core';

interface SeccionAjuste {
  id: string;
  titulo: string;
  terminos: string[];
  visible: boolean;
}

@Component({
  selector: 'app-ajustes',
  templateUrl: './ajustes.page.html',
  styleUrls: ['./ajustes.page.scss'],
  standalone: true,
  imports: [IonicModule, CommonModule, FormsModule, TranslateModule],
  animations: [
    trigger('expandCollapse', [
      state('collapsed', style({ height: '0px', minHeight: '0', overflow: 'hidden' })),
      state('expanded', style({ height: '*' })),
      transition('expanded <=> collapsed', animate('300ms ease-in-out')),
    ]),
  ],
})
export class AjustesPage implements OnInit {

  public secciones: SeccionAjuste[] = [
    { id: 'cuenta', titulo: 'MI CUENTA', terminos: ['cuenta', 'perfil', 'contraseña', 'eliminar'], visible: true },
    { id: 'notificaciones', titulo: 'NOTIFICACIONES', terminos: ['notificaciones', 'push', 'matches', 'mensajes'], visible: true },
    { id: 'apariencia', titulo: 'APARIENCIA', terminos: ['apariencia', 'tema', 'oscuro', 'claro'], visible: true },
    { id: 'idioma', titulo: 'IDIOMA', terminos: ['idioma', 'language', 'español', 'inglés', 'valenciano', 'francés'], visible: true },
    { id: 'sesion', titulo: 'Cerrar Sesión', terminos: ['sesión', 'salir'], visible: true },
  ];

  public seccionAbierta: string | null = null;
  public opcionAbierta: string | null = null;

  nombreCompleto: string = '';
  correoElectronico: string = '';
  nombreOriginal: string = '';
  correoOriginal: string = '';
  guardandoPerfil: boolean = false;
  erroresPerfil = { nombre: '', correo: '' };

  contrasenaActual: string = '';
  nuevaContrasena: string = '';
  confirmarContrasena: string = '';

  notifPush: boolean = false;
  notifMatches: boolean = false;
  notifMensajes: boolean = false;
  notifZona: boolean = false;
  notifPerfil: boolean = false;

  temaSeleccionado: string = 'auto';
  fuenteSeleccionada: string = 'normal';

  idiomas = [
    { codigo: 'es', nombre: 'Español', bandera: '🇪🇸' },
    { codigo: 'ca', nombre: 'Valencià', bandera: '🏳️' },
    { codigo: 'en', nombre: 'English', bandera: '🇬🇧' },
    { codigo: 'fr', nombre: 'Français', bandera: '🇫🇷' }
  ];
  idiomaSeleccionado: string = 'es';

  private alertCtrl = inject(AlertController);
  private toastCtrl = inject(ToastController);
  private authService = inject(AuthService);
  private router = inject(Router);
  private auth = inject(Auth);
  private firestore = inject(Firestore);
  private translate = inject(TranslateService);

  constructor() { }

  async ngOnInit() {
    const { value: tema } = await Preferences.get({ key: 'tema' });
    if (tema) this.temaSeleccionado = tema;

    const { value: idioma } = await Preferences.get({ key: 'idioma' });
    this.idiomaSeleccionado = idioma ?? 'es';

    const { value: fuente } = await Preferences.get({ key: 'fuente' });
    if (fuente) this.fuenteSeleccionada = fuente;

    const { value: push } = await Preferences.get({ key: 'notif_push' });
    const { value: matches } = await Preferences.get({ key: 'notif_matches' });
    const { value: mensajes } = await Preferences.get({ key: 'notif_mensajes' });
    const { value: zona } = await Preferences.get({ key: 'notif_zona' });
    const { value: perfil } = await Preferences.get({ key: 'notif_perfil' });

    this.notifPush = push === 'true';
    this.notifMatches = matches === 'true';
    this.notifMensajes = mensajes === 'true';
    this.notifZona = zona === 'true';
    this.notifPerfil = perfil === 'true';
  }

  getSeccionIcon(id: string): string {
    const icons: Record<string, string> = {
      cuenta: 'person-outline',
      notificaciones: 'notifications-outline',
      apariencia: 'color-palette-outline',
      idioma: 'language-outline'
    };
    return icons[id] || 'settings-outline';
  }

  toggleSection(id: string) {
    this.opcionAbierta = null;
    this.seccionAbierta = this.seccionAbierta === id ? null : id;
  }

  async toggleOpcion(id: string) {
    if (this.opcionAbierta === id) { this.opcionAbierta = null; return; }
    if (id === 'perfil') {
      const currentUser = this.auth.currentUser;
      if (currentUser) {
        const userDoc = await getDoc(doc(this.firestore, `usuarios/${currentUser.uid}`));
        const userData = userDoc.data();
        this.nombreCompleto = userData?.['nombre'] ?? userData?.['nombreCompleto'] ?? currentUser.displayName ?? '';
        this.correoElectronico = currentUser.email || '';
        this.nombreOriginal = this.nombreCompleto;
        this.correoOriginal = this.correoElectronico;
        this.erroresPerfil = { nombre: '', correo: '' };
      }
    }
    if (id === 'contrasena') {
      this.contrasenaActual = '';
      this.nuevaContrasena = '';
      this.confirmarContrasena = '';
    }
    this.opcionAbierta = id;
  }

  filtrarAjustes(event: any) {
    const texto = event.detail.value?.toLowerCase() ?? '';
    if (!texto) { this.secciones.forEach(s => s.visible = true); return; }
    this.secciones.forEach(s => {
      s.visible = s.terminos.some(t => t.includes(texto)) || s.titulo.toLowerCase().includes(texto);
    });
  }

  async cambiarIdioma(codigo: string) {
    this.idiomaSeleccionado = codigo;
    this.translate.use(codigo);
    await Preferences.set({ key: 'idioma', value: codigo });
    await this.mostrarToast('Idioma cambiado correctamente ✅', 'success');
  }

  private async pedirPermisos(): Promise<boolean> {
    const { display } = await LocalNotifications.checkPermissions();
    if (display === 'granted') return true;
    const { display: resultado } = await LocalNotifications.requestPermissions();
    if (resultado !== 'granted') {
      await this.mostrarToast('Necesitas permitir las notificaciones', 'warning');
      return false;
    }
    return true;
  }

  async toggleNotifPush() {
    if (this.notifPush) {
      const permiso = await this.pedirPermisos();
      if (!permiso) { this.notifPush = false; return; }
      await this.mostrarToast('Notificaciones push activadas ✅', 'success');
    } else {
      this.notifMatches = false;
      this.notifMensajes = false;
      this.notifZona = false;
      this.notifPerfil = false;
      await this.cancelarTodasNotificaciones();
      await this.mostrarToast('Notificaciones desactivadas', 'medium');
    }
    await Preferences.set({ key: 'notif_push', value: String(this.notifPush) });
  }

  async toggleNotifMatches() {
    if (this.notifMatches) {
      const permiso = await this.pedirPermisos();
      if (!permiso) { this.notifMatches = false; return; }
      if (!this.notifPush) { this.notifPush = true; await Preferences.set({ key: 'notif_push', value: 'true' }); }
      await LocalNotifications.schedule({
        notifications: [{ id: 100, title: '¡Nuevo match! ❤️', body: 'Alguien ha hecho match contigo.', schedule: { at: new Date(Date.now() + 3000) }, sound: 'default' }]
      });
      await this.mostrarToast('Matches activados ✅', 'success');
    }
    await Preferences.set({ key: 'notif_matches', value: String(this.notifMatches) });
  }

  async toggleNotifMensajes() {
    if (this.notifMensajes) {
      const permiso = await this.pedirPermisos();
      if (!permiso) { this.notifMensajes = false; return; }
      if (!this.notifPush) { this.notifPush = true; await Preferences.set({ key: 'notif_push', value: 'true' }); }
      await LocalNotifications.schedule({
        notifications: [{ id: 101, title: 'Nuevo mensaje 💬', body: 'Tienes un mensaje pendiente.', schedule: { at: new Date(Date.now() + 3000) }, sound: 'default' }]
      });
      await this.mostrarToast('Mensajes activados ✅', 'success');
    }

    await Preferences.set({ key: 'notif_mensajes', value: String(this.notifMensajes) });
  }

  async toggleNotifZona() {
    if (this.notifZona) {

      const permiso = await this.pedirPermisos();
      if (!permiso) { this.notifZona = false; return; }
        if (!this.notifPush) { this.notifPush = true; await Preferences.set({ key: 'notif_push', value: 'true' }); }
      await LocalNotifications.schedule({
        notifications: [{ id: 102, title: 'Nuevo perfil en tu zona 📍', body: 'Hay un compañero potencial cerca.', schedule: { at: new Date(Date.now() + 3000) }, sound: 'default' }]
      });

      await this.mostrarToast('Notificaciones de zona activadas ✅', 'success');
    }
    await Preferences.set({ key: 'notif_zona', value: String(this.notifZona) });
  }

  async toggleNotifPerfil() {
    if (this.notifPerfil) {
      const permiso = await this.pedirPermisos();
      if (!permiso) { this.notifPerfil = false; return; }
      if (!this.notifPush) { this.notifPush = true; await Preferences.set({ key: 'notif_push', value: 'true' }); }
      const manana = new Date();
      manana.setDate(manana.getDate() + 1);
      manana.setHours(10, 0, 0, 0);
      await LocalNotifications.schedule({
        notifications: [{ id: 103, title: 'Completa tu perfil 👤', body: 'Mejora tus posibilidades de encontrar compañero.', schedule: { at: manana, repeats: true, every: 'day' }, sound: 'default' }]
      });
      await this.mostrarToast('Recordatorio diario activado ✅', 'success');
    }
    await Preferences.set({ key: 'notif_perfil', value: String(this.notifPerfil) });
  }

  private async cancelarTodasNotificaciones() {
    await LocalNotifications.cancel({ notifications: [{ id: 100 }, { id: 101 }, { id: 102 }, { id: 103 }] });
  }

  async guardarPerfil() {
    this.erroresPerfil = { nombre: '', correo: '' };

    const nombreSinCambios = this.nombreCompleto.trim() === this.nombreOriginal.trim();
    const correoSinCambios = this.correoElectronico.trim() === this.correoOriginal.trim();

    if (nombreSinCambios && correoSinCambios) {
      await this.mostrarToast('No has realizado ningún cambio', 'medium');
      return;
    }

    let valido = true;
    if (!this.nombreCompleto || this.nombreCompleto.trim().length < 3) {
      this.erroresPerfil.nombre = 'Nombre inválido'; valido = false;
    }
    if (!valido) return;

    this.guardandoPerfil = true;
    try {
      await this.authService.updateProfile(this.nombreCompleto, this.correoElectronico);
      this.nombreOriginal = this.nombreCompleto;
      this.correoOriginal = this.correoElectronico;
      await this.mostrarToast('Perfil actualizado ✅', 'success');
      this.opcionAbierta = null;
    } catch (error) {
      await this.mostrarToast('Error al guardar', 'danger');
    } finally {
      this.guardandoPerfil = false;
    }
  }

  async guardarContrasena() {
    if (this.nuevaContrasena !== this.confirmarContrasena) {
      await this.mostrarToast('Las contraseñas no coinciden', 'danger'); return;
    }
    try {
      await this.authService.changePassword(this.contrasenaActual, this.nuevaContrasena);
      await this.mostrarToast('Contraseña cambiada ✅', 'success');
      this.opcionAbierta = null;
    } catch (error) {
      await this.mostrarToast('Error al cambiar contraseña', 'danger');
    }
  }

  async mostrarToast(mensaje: string, color: string = 'medium') {
    const toast = await this.toastCtrl.create({ message: mensaje, duration: 3000, position: 'bottom', color });
    await toast.present();
  }

  async eliminarCuenta() {
    const alert = await this.alertCtrl.create({
      header: 'Eliminar Cuenta',
      message: 'Esta acción es irreversible. Escribe ELIMINAR para confirmar.',
      inputs: [{ name: 'confirmacion', type: 'text', placeholder: 'Escribe ELIMINAR' }],
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Eliminar', cssClass: 'danger-button',
          handler: async (data) => {
            if (data.confirmacion === 'ELIMINAR') {
              try {
                await this.authService.deleteAccount();
                this.router.navigate(['/login'], { replaceUrl: true });
              } catch (error) {
                await this.mostrarToast('Error al eliminar', 'danger');
              }
            }
          }
        }
      ]
    });
    await alert.present();
  }

  async cerrarSesion() {
    const alert = await this.alertCtrl.create({
      header: '¿Cerrar sesión?',
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Salir', cssClass: 'danger-button',
          handler: async () => {
            await this.authService.logout();
            this.router.navigate(['/login'], { replaceUrl: true });
          }
        }
      ]

    });
    await alert.present();
  }

  aplicarTema(tema: string) {
    this.temaSeleccionado = tema;
    document.body.classList.toggle('dark', tema === 'dark');
    Preferences.set({ key: 'tema', value: tema });
  }

  cambiarFuente(tamanio: 'small' | 'normal' | 'large') {
    this.fuenteSeleccionada = tamanio;
    const sizes: Record<string, string> = { small: '14px', normal: '16px', large: '19px' };
    document.documentElement.style.setProperty('--ion-font-size', sizes[tamanio]);
    Preferences.set({ key: 'fuente', value: tamanio });

  }
}
