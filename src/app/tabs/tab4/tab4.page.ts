import { Component, inject, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonicModule, IonContent } from '@ionic/angular';
import { ActivatedRoute, Router } from '@angular/router';
import { addIcons } from 'ionicons';
import { send, arrowBackOutline, colorPaletteOutline, settingsOutline } from 'ionicons/icons';
import {
  Firestore,
  collection,
  addDoc,
  query,
  orderBy,
  onSnapshot,
  Timestamp,
  doc,
  setDoc,
  deleteDoc,
  updateDoc,
  increment,
  getDoc,
  getDocs,
  limit
} from '@angular/fire/firestore';
import { Auth } from '@angular/fire/auth';
import { TranslateModule } from '@ngx-translate/core';

@Component({
  selector: 'app-tab4',
  templateUrl: './tab4.page.html',
  styleUrls: ['./tab4.page.scss'],
  standalone: true,
  imports: [IonicModule, CommonModule, FormsModule, TranslateModule]
})
export class Tab4Page {

  @ViewChild(IonContent) ionContent!: IonContent;

  nombreUsuario: string = '';
  fotoUsuario: string = 'assets/default-user.png';
  nuevoMensaje: string = '';
  colorFondo: string = '#E0F2F1';
  mostrarPaleta: boolean = false;
  mensajes: any[] = [];
  cargandoMensajes: boolean = true;

  otroUsuarioEscribiendo: boolean = false;

  chatId: string = '';
  otroUsuarioId: string = '';

  primerMensajeEnviado: boolean = false;

  private unsubscribe: any = null;
  private unsubscribeEscribiendo: any = null;
  private escribiendoTimeout: any = null;
  private mensajeBienvenidaCreado = false;

  colores: string[] = [
    '#E0F2F1', '#D0E0E3', '#C2D4D8', '#B4C8CD', '#A6BDC2',
    '#F0F0F0', '#E8EAE6', '#D9E4DD', '#F9F7F7', '#DDE7EE',
    '#F1D1D1', '#FCE38A', '#D4E2D4', '#BFCBA8', '#A2B59F',
    '#2C3639', '#DCD7C9', '#A27B5C', '#3F4E4F', '#A5C9CA'
  ];

  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private firestore = inject(Firestore);
  private auth = inject(Auth);

  constructor() {
    addIcons({ send, arrowBackOutline, colorPaletteOutline, settingsOutline });
  }

  ionViewWillEnter() {
    this.nuevoMensaje = '';
    this.mostrarPaleta = false;
    this.mensajes = [];
    this.cargandoMensajes = true;
    this.otroUsuarioEscribiendo = false;
    this.mensajeBienvenidaCreado = false;
    this.primerMensajeEnviado = false;

    this.route.queryParams.subscribe(params => {
      this.nombreUsuario = params['nombre'] || 'Usuario';
      this.fotoUsuario = params['foto'] || 'assets/default-user.png';
      this.otroUsuarioId = params['id'] || '';

      const currentUser = this.auth.currentUser;
      if (currentUser && this.otroUsuarioId) {
        const uids = [currentUser.uid, this.otroUsuarioId].sort();
        this.chatId = uids.join('_');
        this.crearMensajeBienvenidaSiEsNecesario().then(() => {
          this.cargarMensajes();
          this.escucharEscribiendo();
        });
      } else {
        this.cargandoMensajes = false;
      }
    });
  }

  ionViewWillLeave() {
    this.limpiarEscribiendo();
    if (this.unsubscribe) { this.unsubscribe(); this.unsubscribe = null; }
    if (this.unsubscribeEscribiendo) { this.unsubscribeEscribiendo(); this.unsubscribeEscribiendo = null; }
    if (this.escribiendoTimeout) { clearTimeout(this.escribiendoTimeout); }
  }

  private async crearMensajeBienvenidaSiEsNecesario() {
    if (this.mensajeBienvenidaCreado) return;
    try {
      const mensajesRef = collection(this.firestore, `chats/${this.chatId}/mensajes`);
      const q = query(mensajesRef, limit(1));
      const snap = await getDocs(q);

      if (snap.empty) {
        this.mensajeBienvenidaCreado = true;
        await addDoc(mensajesRef, {
          texto: `¡Es un match! Tú y ${this.nombreUsuario} os habéis gustado. ¡Rompe el hielo!`,
          senderId: 'sistema',
          timestamp: Timestamp.now(),
          leido: true,
          tipo: 'sistema'
        });
      } else {
        this.mensajeBienvenidaCreado = true;
      }
    } catch (e) {
      console.error('Error creando mensaje de bienvenida:', e);
    }
  }

  cargarMensajes() {
    const mensajesRef = collection(this.firestore, `chats/${this.chatId}/mensajes`);
    const q = query(mensajesRef, orderBy('timestamp', 'asc'));

    this.unsubscribe = onSnapshot(q, async (snapshot) => {
      const currentUser = this.auth.currentUser;
      const refsParaMarcar: any[] = [];

      this.mensajes = snapshot.docs.map(docSnap => {
        const data = docSnap.data();
        const esSistema = data['senderId'] === 'sistema';
        const esMio = data['senderId'] === currentUser?.uid;

        if (!esSistema && !esMio && !data['leido']) {
          refsParaMarcar.push(docSnap.ref);
        }

        return {
          id: docSnap.id,
          texto: data['texto'],
          tipo: esSistema ? 'sistema' : (esMio ? 'enviado' : 'recibido'),
          fecha: data['timestamp']?.toDate
            ? data['timestamp'].toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            : '',
          leido: data['leido'] || false,
          senderId: data['senderId']
        };
      });

      for (const ref of refsParaMarcar) {
        try { await updateDoc(ref, { leido: true }); } catch (e) {}
      }

      this.cargandoMensajes = false;
      this.scrollAlFinal();
    });
  }

  escucharEscribiendo() {
    if (!this.otroUsuarioId || !this.chatId) return;

    const escribiendoRef = doc(
      this.firestore,
      `chats/${this.chatId}/escribiendo/${this.otroUsuarioId}`
    );

    this.unsubscribeEscribiendo = onSnapshot(escribiendoRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.data();
        const ahora = Date.now();
        const timestamp = data['timestamp']?.toMillis?.() ?? 0;
        this.otroUsuarioEscribiendo = (ahora - timestamp) < 5000;
        if (this.otroUsuarioEscribiendo) this.scrollAlFinal();
      } else {
        this.otroUsuarioEscribiendo = false;
      }
    });
  }

  async onEscribiendo() {
    const currentUser = this.auth.currentUser;
    if (!currentUser || !this.chatId) return;

    const escribiendoRef = doc(
      this.firestore,
      `chats/${this.chatId}/escribiendo/${currentUser.uid}`
    );

    await setDoc(escribiendoRef, { timestamp: Timestamp.now() });

    if (this.escribiendoTimeout) clearTimeout(this.escribiendoTimeout);
    this.escribiendoTimeout = setTimeout(() => {
      this.limpiarEscribiendo();
    }, 4000);
  }

  private async limpiarEscribiendo() {
    const currentUser = this.auth.currentUser;
    if (!currentUser || !this.chatId) return;
    try {
      await deleteDoc(doc(this.firestore, `chats/${this.chatId}/escribiendo/${currentUser.uid}`));
    } catch (e) {}
  }

  async enviarMensaje() {
    const texto = this.nuevoMensaje.trim();
    if (!texto) return;

    const currentUser = this.auth.currentUser;
    if (!currentUser || !this.chatId) return;

    this.nuevoMensaje = '';

    if (this.escribiendoTimeout) clearTimeout(this.escribiendoTimeout);
    await this.limpiarEscribiendo();

    try {
      const mensajesRef = collection(this.firestore, `chats/${this.chatId}/mensajes`);
      await addDoc(mensajesRef, {
        texto: texto,
        senderId: currentUser.uid,
        timestamp: Timestamp.now(),
        leido: false
      });

      if (!this.primerMensajeEnviado) {
        this.primerMensajeEnviado = true;
        const msgSistema = this.mensajes.find(m => m.tipo === 'sistema');
        if (msgSistema) {
          try {
            await deleteDoc(doc(this.firestore, `chats/${this.chatId}/mensajes/${msgSistema.id}`));
          } catch (e) {}
        }
      }

      const chatDocRef = doc(this.firestore, `chats/${this.chatId}`);
      const chatSnap = await getDoc(chatDocRef);
      const campoNoLeidos = `noLeidos_${this.otroUsuarioId}`;

      if (chatSnap.exists()) {
        await updateDoc(chatDocRef, { [`${campoNoLeidos}`]: increment(1) });
      } else {
        await setDoc(chatDocRef, {
          usuarios: [currentUser.uid, this.otroUsuarioId],
          [`${campoNoLeidos}`]: 1
        });
      }

      this.scrollAlFinal();
    } catch (error) {
      console.error('Error al enviar mensaje:', error);
      this.nuevoMensaje = texto;
    }
  }

  private scrollAlFinal() {
    setTimeout(() => {
      this.ionContent?.scrollToBottom(300);
    }, 100);
  }

  irAjustes() {
    this.router.navigate(['/ajustes']);
  }

  togglePaleta(event: Event) {
    event.stopPropagation();
    this.mostrarPaleta = !this.mostrarPaleta;
  }

  seleccionarColor(color: string) {
    this.colorFondo = color;
    this.mostrarPaleta = false;
  }
}
