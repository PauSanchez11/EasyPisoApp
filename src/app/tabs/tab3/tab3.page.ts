import { Component, inject, OnInit, OnDestroy } from '@angular/core';
import { IonicModule, ToastController } from '@ionic/angular';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { Auth } from '@angular/fire/auth';
import {
  Firestore, collection, query, where, getDocs,
  doc, setDoc, getDoc, serverTimestamp, addDoc,
  onSnapshot, orderBy, updateDoc, writeBatch
} from '@angular/fire/firestore';
import { addIcons } from 'ionicons';
import {
  locationOutline, cashOutline, heart, closeOutline, refreshOutline,
  settingsOutline, sparklesOutline, gameControllerOutline, pawOutline,
  banOutline, informationCircleOutline, chatbubbleOutline, personOutline,
  notificationsOutline, notificationsOffOutline
} from 'ionicons/icons';
import { TranslateModule } from '@ngx-translate/core';
import { LocalNotifications } from '@capacitor/local-notifications';

interface Notificacion {
  id: string;
  tipo: string;
  deNombre: string;
  leida: boolean;
  hora: string;
}

@Component({
  selector: 'app-tab3',
  templateUrl: 'tab3.page.html',
  styleUrls: ['tab3.page.scss'],
  standalone: true,
  imports: [IonicModule, CommonModule, TranslateModule]
})
export class Tab3Page implements OnInit, OnDestroy {
  cargando: boolean = true;
  usuarios: any[] = [];
  animacionClase: string = '';

  mostrarModal: boolean = false;
  usuarioDetalle: any = null;

  mostrarMatchOverlay: boolean = false;
  matchUsuario: any = null;
  misFoto: string = '';
  particulas: { x: number, delay: number, color: string }[] = [];

  mostrarNotificaciones: boolean = false;
  notificaciones: Notificacion[] = [];
  totalNotificaciones: number = 0;
  cargandoNotifs: boolean = false;
  private unsubNotifs: any = null;

  private auth = inject(Auth);
  private firestore = inject(Firestore);
  private router = inject(Router);
  private toastCtrl = inject(ToastController);

  constructor() {
    addIcons({
      locationOutline, cashOutline, heart, closeOutline, refreshOutline,
      settingsOutline, sparklesOutline, gameControllerOutline, pawOutline,
      banOutline, informationCircleOutline, chatbubbleOutline, personOutline,
      notificationsOutline, notificationsOffOutline
    });
  }

  async ngOnInit() {
    await this.cargarMiFoto();
    this.cargarUsuariosReal();
    this.escucharNotificaciones();
  }

  ngOnDestroy() {
    if (this.unsubNotifs) this.unsubNotifs();
  }

  private escucharNotificaciones() {
    const currentUser = this.auth.currentUser;
    if (!currentUser) return;

    const notifsRef = collection(this.firestore, `notificaciones/${currentUser.uid}/items`);
    const q = query(notifsRef, where('leida', '==', false));

    this.unsubNotifs = onSnapshot(q, (snap) => {
      this.totalNotificaciones = snap.size;
    });
  }

  async abrirNotificaciones() {
    this.mostrarNotificaciones = true;
    this.cargandoNotifs = true;

    const currentUser = this.auth.currentUser;
    if (!currentUser) { this.cargandoNotifs = false; return; }

    try {
      const notifsRef = collection(this.firestore, `notificaciones/${currentUser.uid}/items`);
      const q = query(notifsRef, orderBy('timestamp', 'desc'));
      const snap = await getDocs(q);

      this.notificaciones = snap.docs.map(d => {
        const data = d.data();
        return {
          id: d.id,
          tipo: data['tipo'] || 'like',
          deNombre: data['deNombre'] || 'Alguien',
          leida: data['leida'] || false,
          hora: data['timestamp']?.toDate
            ? data['timestamp'].toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            : ''
        };
      });

    } catch (e) {
      console.error('Error cargando notificaciones:', e);
    } finally {
      this.cargandoNotifs = false;
    }

  }

  cerrarNotificaciones() {
    this.mostrarNotificaciones = false;
  }

  async marcarTodasLeidas() {
    const currentUser = this.auth.currentUser;
    if (!currentUser) return;

    try {
      const notifsRef = collection(this.firestore, `notificaciones/${currentUser.uid}/items`);
      const snap = await getDocs(notifsRef);

      const batch = writeBatch(this.firestore);
      snap.docs.forEach(d => batch.delete(d.ref)); // ← borra en lugar de marcar
      await batch.commit();

      this.notificaciones = [];
      this.totalNotificaciones = 0;
    } catch (e) {
      console.error('Error borrando notificaciones:', e);
    }
  }

  private async cargarMiFoto() {
    const currentUser = this.auth.currentUser;
    if (!currentUser) return;
    try {
      const userDoc = await getDoc(doc(this.firestore, `usuarios/${currentUser.uid}`));
      if (userDoc.exists()) this.misFoto = userDoc.data()['imagenPortada'] || '';
    } catch (e) {}
  }

  irAjustes() {
    this.router.navigate(['/ajustes']);
  }

  async cargarUsuariosReal() {
    this.cargando = true;
    this.usuarios = [];
    try {
      const currentUser = this.auth.currentUser;
      if (!currentUser) { this.usuarios = this.obtenerUsuariosPrueba(); return; }

      const usuariosRef = collection(this.firestore, 'usuarios');
      const q = query(usuariosRef, where('onboardingPaso2', '==', true));
      const querySnapshot = await getDocs(q);

      const tempUsuarios: any[] = [];
      querySnapshot.forEach((docSnap) => {
        if (docSnap.id !== currentUser.uid) {
          const data = docSnap.data();
          tempUsuarios.push({
            id: docSnap.id,
            nombre: data['nombre'] || 'Compañero/a',
            edad: data['edad'] || '??',
            zona: data['zonaPreferida'] || 'Sin zona',
            presupuesto: data['presupuesto'] || 0,
            foto: data['imagenPortada'] || 'assets/default-user.png',
            cualidades: data['cualidades'] || [],
            fumador: data['fumador'],
            mascotas: data['mascotas'],
            hobbies: data['hobbies'] || ''
          });
        }
      });

      this.usuarios = tempUsuarios.length > 0 ? tempUsuarios : this.obtenerUsuariosPrueba();
    } catch (error) {
      console.error('Error cargando usuarios:', error);
      this.usuarios = this.obtenerUsuariosPrueba();
    } finally {
      this.cargando = false;
    }
  }

  obtenerUsuariosPrueba() {
    return [
      {
        nombre: 'Lucía', edad: 24, zona: 'Ruzafa', presupuesto: 500,
        foto: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?q=80&w=1961&auto=format&fit=crop',
        cualidades: ['Creativa', 'Cinéfila'], hobbies: 'Cine, lectura y yoga', fumador: false, mascotas: false
      },
      {
        nombre: 'Carlos', edad: 21, zona: 'Benimaclet', presupuesto: 420,
        foto: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=1887&auto=format&fit=crop',
        cualidades: ['Deportista', 'Sociable'], hobbies: 'Fútbol, gym y videojuegos', fumador: false, mascotas: true
      }
    ];
  }

  verDetalle(usuario: any) {
    this.usuarioDetalle = usuario;
    this.mostrarModal = true;
  }

  cerrarModal() {
    this.mostrarModal = false;
    this.usuarioDetalle = null;
  }

  accionDesdeModal(direccion: 'like' | 'dislike') {
    this.cerrarModal();
    setTimeout(() => this.siguienteUsuario(direccion), 300);
  }

  siguienteUsuario(direccion: 'like' | 'dislike') {
    const usuarioSeleccionado = this.usuarios[0];
    if (!usuarioSeleccionado) return;

    this.animacionClase = direccion;

    setTimeout(async () => {
      this.usuarios.shift();
      this.animacionClase = '';

      if (direccion === 'like') {
        await this.procesarLike(usuarioSeleccionado);
      } else {
        await this.procesarDislike(usuarioSeleccionado);
      }

      if (this.usuarios.length === 0) this.cargarUsuariosReal();
    }, 500);
  }

  private async procesarDislike(usuario: any) {
    const currentUser = this.auth.currentUser;
    if (!currentUser || !usuario.id) return;
    try {
      await setDoc(
        doc(this.firestore, `dislikes/${currentUser.uid}/disliked/${usuario.id}`),
        { timestamp: serverTimestamp() }
      );
    } catch (error) { console.error('Error guardando dislike:', error); }
  }

  private async procesarLike(usuario: any) {
    const currentUser = this.auth.currentUser;
    if (!currentUser || !usuario.id) return;

    try {
      await setDoc(
        doc(this.firestore, `likes/${currentUser.uid}/liked/${usuario.id}`),
        { timestamp: serverTimestamp() }
      );

      const miDoc = await getDoc(doc(this.firestore, `usuarios/${currentUser.uid}`));
      const miNombre = miDoc.exists() ? miDoc.data()['nombre'] || 'Alguien' : 'Alguien';

      await addDoc(collection(this.firestore, `notificaciones/${usuario.id}/items`), {
        tipo: 'like',
        deUid: currentUser.uid,
        deNombre: miNombre,
        timestamp: serverTimestamp(),
        leida: false
      });

      const toast = await this.toastCtrl.create({
        message: `💛 Like enviado a ${usuario.nombre}`,
        duration: 1500,
        position: 'top',
        color: 'warning'
      });
      await toast.present();

      const likeReversoSnap = await getDoc(
        doc(this.firestore, `likes/${usuario.id}/liked/${currentUser.uid}`)
      );

      if (likeReversoSnap.exists()) {
        await this.crearMatch(currentUser.uid, usuario);
      }

    } catch (error) { console.error('Error procesando like:', error); }
  }

  private async crearMatch(miUid: string, usuario: any) {
    const chatId = [miUid, usuario.id].sort().join('_');

    try {
      const chatRef = doc(this.firestore, `chats/${chatId}`);
      const chatSnap = await getDoc(chatRef);

      if (!chatSnap.exists()) {
        await setDoc(chatRef, {
          usuarios: [miUid, usuario.id],
          creadoEn: serverTimestamp(),
          ultimoMensaje: '',
          ultimaHora: serverTimestamp()
        });
      }

      await this.lanzarNotificacionMatch(usuario.nombre);
      this.generarParticulas();
      this.matchUsuario = usuario;
      this.mostrarMatchOverlay = true;

    } catch (error) { console.error('Error creando match:', error); }
  }

  generarParticulas() {
    const colores = ['#ec4899', '#8b5cf6', '#fbbf24', '#34d399', '#60a5fa', '#f87171'];
    this.particulas = Array.from({ length: 20 }, () => ({
      x: Math.random() * 100,
      delay: Math.random() * 2,
      color: colores[Math.floor(Math.random() * colores.length)]
    }));
  }

  cerrarMatchOverlay() {
    this.mostrarMatchOverlay = false;
    this.matchUsuario = null;
  }

  irAlChatDesdeMatch() {
    const usuario = this.matchUsuario;
    this.cerrarMatchOverlay();
    setTimeout(() => {
      this.router.navigate(['/tabs/tab4'], {
        queryParams: { nombre: usuario?.nombre, id: usuario?.id, foto: usuario?.foto }
      });
    }, 300);
  }

  private async lanzarNotificacionMatch(nombre: string) {
    try {
      const { display } = await LocalNotifications.checkPermissions();
      if (display !== 'granted') return;
      await LocalNotifications.schedule({
        notifications: [{
          id: Math.floor(Math.random() * 10000),
          title: '¡Nuevo match! ❤️',
          body: `Has hecho match con ${nombre}. ¡Empieza a chatear!`,
          schedule: { at: new Date(Date.now() + 500) },
          sound: 'default'
        }]
      });
    } catch (e) {}
  }
}
