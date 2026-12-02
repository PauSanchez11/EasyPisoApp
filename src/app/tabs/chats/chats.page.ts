import { Component, OnInit, OnDestroy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonicModule } from '@ionic/angular';
import { Router } from '@angular/router';
import { Auth } from '@angular/fire/auth';
import {
  Firestore, collection, getDocs, doc, onSnapshot,
  orderBy, limit, query, updateDoc
} from '@angular/fire/firestore';
import { addIcons } from 'ionicons';
import { chatbubblesOutline, personOutline, refreshOutline } from 'ionicons/icons';
import { TranslateModule } from '@ngx-translate/core';

interface ChatPreview {
  chatId: string;
  otroUsuarioId: string;
  otroUsuarioNombre: string;
  otroUsuarioFoto: string;
  ultimoMensaje: string;
  ultimaHora: string;
  tieneChat: boolean;
  noLeidos: number;
  esMensajeSistema: boolean;
}

@Component({
  selector: 'app-chats',
  templateUrl: './chats.page.html',
  styleUrls: ['./chats.page.scss'],
  standalone: true,
  imports: [IonicModule, CommonModule, FormsModule, TranslateModule]
})
export class ChatsPage implements OnInit, OnDestroy {

  chats: ChatPreview[] = [];
  cargando: boolean = true;
  private unsubscribers: any[] = [];

  private auth = inject(Auth);
  private firestore = inject(Firestore);
  private router = inject(Router);

  constructor() {
    addIcons({ chatbubblesOutline, personOutline, refreshOutline });
  }

  ngOnInit() {
    this.cargarChats();
  }

  ngOnDestroy() {
    this.unsubscribers.forEach(unsub => unsub());
  }

  async cargarChats() {
    this.cargando = true;
    const currentUser = this.auth.currentUser;
    if (!currentUser) { this.cargando = false; return; }

    this.unsubscribers.forEach(unsub => unsub());
    this.unsubscribers = [];

    try {
      const usuariosRef = collection(this.firestore, 'usuarios');
      const snapshot = await getDocs(usuariosRef);
      const chatPreviews: ChatPreview[] = [];

      for (const docSnap of snapshot.docs) {
        if (docSnap.id === currentUser.uid) continue;

        const otroUsuarioId = docSnap.id;
        const data = docSnap.data();
        const uids = [currentUser.uid, otroUsuarioId].sort();
        const chatId = uids.join('_');

        const mensajesRef = collection(this.firestore, `chats/${chatId}/mensajes`);
        const q = query(mensajesRef, orderBy('timestamp', 'desc'), limit(1));
        const mensajesSnap = await getDocs(q);

        if (!mensajesSnap.empty) {

          const ultimoMsgData = mensajesSnap.docs[0].data();
          const esSistema = ultimoMsgData['senderId'] === 'sistema';
          const campoNoLeidos = `noLeidos_${currentUser.uid}`;

          const preview: ChatPreview = {
            chatId,
            otroUsuarioId,
            otroUsuarioNombre: data['nombre'] || 'Usuario',
            otroUsuarioFoto: data['imagenPortada'] || 'assets/default-user.png',
            ultimoMensaje: esSistema ? '🎉 ¡Hicisteis match!' : (ultimoMsgData['texto'] || ''),
            ultimaHora: ultimoMsgData['timestamp']?.toDate

              ? ultimoMsgData['timestamp'].toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
              : '',

            tieneChat: true,
            noLeidos: 0,
            esMensajeSistema: esSistema
          };

          const mensajesUnsub = onSnapshot(
            query(mensajesRef, orderBy('timestamp', 'desc'), limit(1)),
            (snap) => {
              if (!snap.empty) {
                const msgData = snap.docs[0].data();
                const esSis = msgData['senderId'] === 'sistema';
                preview.ultimoMensaje = esSis ? '🎉 ¡Hicisteis match!' : (msgData['texto'] || '');
                preview.ultimaHora = msgData['timestamp']?.toDate
                  ? msgData['timestamp'].toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                  : '';
                preview.esMensajeSistema = esSis;
                this.chats = [...this.chats].sort((a, b) => b.ultimaHora.localeCompare(a.ultimaHora));
              }
            }
          );
          this.unsubscribers.push(mensajesUnsub);


          const chatDocRef = doc(this.firestore, `chats/${chatId}`);
          const chatUnsub = onSnapshot(chatDocRef, (snap) => {
            if (snap.exists()) {
              preview.noLeidos = snap.data()[campoNoLeidos] || 0;
              this.chats = [...this.chats];
            }
          });

          this.unsubscribers.push(chatUnsub);

          chatPreviews.push(preview);
        }

      }

      this.chats = chatPreviews;

    } catch (error) {
      console.error('Error cargando chats:', error);
    } finally {
      this.cargando = false;
    }
  }

  async abrirChat(chat: ChatPreview) {
    const currentUser = this.auth.currentUser;
    if (currentUser) {
      try {
        await updateDoc(doc(this.firestore, `chats/${chat.chatId}`), {
          [`noLeidos_${currentUser.uid}`]: 0
        });
      } catch (e) {}

    }

    this.router.navigate(['/tabs/tab4'], {
      queryParams: {
        nombre: chat.otroUsuarioNombre,
        id: chat.otroUsuarioId,
        foto: chat.otroUsuarioFoto
      }
    });
  }

  async doRefresh(event: any) {
    await this.cargarChats();
    event.target.complete();
  }

  ionViewWillEnter() {
    this.cargarChats();
  }
}
