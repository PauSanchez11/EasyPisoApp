import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonContent, IonHeader, IonToolbar, IonTitle, IonButtons, IonButton,
  IonIcon, IonSkeletonText } from '@ionic/angular/standalone';
import { Router } from '@angular/router';
import { Auth } from '@angular/fire/auth';
import { Firestore, doc, getDoc, updateDoc } from '@angular/fire/firestore';
import { TranslateModule } from '@ngx-translate/core';
import { addIcons } from 'ionicons';
import {
  personOutline, locationOutline, cashOutline, settingsOutline,
  pencilOutline, logOutOutline, sparklesOutline, homeOutline,
  gameControllerOutline, pawOutline, checkmarkCircleOutline,
  starOutline, cameraOutline, trashOutline
} from 'ionicons/icons';
import { AuthService } from '../../services/auth.service';
import { Haptics, ImpactStyle } from '@capacitor/haptics';

interface PerfilUsuario {
  nombre: string;
  email: string;
  edad: number;
  cualidades: string[];
  fumador: boolean;
  mascotas: boolean;
  imagenPortada: string;
  imagenSecundaria: string;
  presupuesto: number;
  zonaPreferida: string;
  hobbies: string;
}

@Component({
  selector: 'app-perfil',
  templateUrl: './perfil.page.html',
  styleUrls: ['./perfil.page.scss'],
  standalone: true,
  imports: [
    CommonModule, TranslateModule,
    IonContent, IonHeader, IonToolbar, IonTitle, IonButtons, IonButton,
    IonIcon, IonSkeletonText
  ]
})
export class PerfilPage implements OnInit {

  perfil: PerfilUsuario | null = null;
  cargando: boolean = true;
  guardandoFoto: boolean = false;

  coloresChips = [
    '#ec4899', '#8b5cf6', '#06b6d4', '#10b981',
    '#f59e0b', '#ef4444', '#3b82f6', '#84cc16'
  ];

  private auth = inject(Auth);
  private firestore = inject(Firestore);
  private router = inject(Router);
  private authService = inject(AuthService);

  constructor() {
    addIcons({
      personOutline, locationOutline, cashOutline, settingsOutline,
      pencilOutline, logOutOutline, sparklesOutline, homeOutline,
      gameControllerOutline, pawOutline, checkmarkCircleOutline,
      starOutline, cameraOutline, trashOutline
    });
  }

  async ngOnInit() {
    await this.cargarPerfil();
  }

  async cargarPerfil() {
    this.cargando = true;
    try {
      const currentUser = this.auth.currentUser;
      if (!currentUser) { this.router.navigate(['/login']); return; }

      const userDoc = await getDoc(doc(this.firestore, `usuarios/${currentUser.uid}`));
      if (userDoc.exists()) {
        const data = userDoc.data();
        this.perfil = {
          nombre: data['nombre'] || currentUser.displayName || 'Sin nombre',
          email: currentUser.email || '',
          edad: data['edad'] || 0,
          cualidades: data['cualidades'] || [],
          fumador: data['fumador'] || false,
          mascotas: data['mascotas'] || false,
          imagenPortada: data['imagenPortada'] || '',
          imagenSecundaria: data['imagenSecundaria'] || '',
          presupuesto: data['presupuesto'] || 0,
          zonaPreferida: data['zonaPreferida'] || '',
          hobbies: data['hobbies'] || ''
        };
      }
    } catch (error) {
      console.error('Error cargando perfil:', error);
    } finally {
      this.cargando = false;
    }
  }

  abrirSelectorFoto(posicion: number) {
    const inputId = posicion === 1 ? 'inputFoto1' : 'inputFoto2';
    const input = document.getElementById(inputId) as HTMLInputElement;
    input?.click();
  }

  async seleccionarFoto(event: any, posicion: number) {
    const file = event.target.files[0];
    if (!file || !this.perfil) return;


    try {
      await Haptics.impact({ style: ImpactStyle.Light });

    } catch (e) {}

    this.guardandoFoto = true;

    const reader = new FileReader();
    reader.onload = async (e: any) => {
      const img = new Image();
      img.src = e.target.result;
      img.onload = async () => {

        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');

        const MAX_WIDTH = 800;
        let width = img.width;
        let height = img.height;
        if (width > MAX_WIDTH) { height *= MAX_WIDTH / width; width = MAX_WIDTH; }
        canvas.width = width;
        canvas.height = height;
        ctx?.drawImage(img, 0, 0, width, height);

        const dataUrl = canvas.toDataURL('image/jpeg', 0.6);

        if (posicion === 1) {
          this.perfil!.imagenPortada = dataUrl;
        } else {

          this.perfil!.imagenSecundaria = dataUrl;
        }

        await this.guardarFotoEnFirestore(posicion, dataUrl);

        this.guardandoFoto = false;

        try {
          await Haptics.impact({ style: ImpactStyle.Medium });
        } catch (e) {}
      };
    };
    reader.readAsDataURL(file);
  }

  async eliminarFoto(posicion: number) {
    if (!this.perfil) return;

    try {

      await Haptics.impact({ style: ImpactStyle.Light });
    } catch (e) {}

    if (posicion === 1) {
      this.perfil.imagenPortada = '';
    } else {
      this.perfil.imagenSecundaria = '';

    }

    await this.guardarFotoEnFirestore(posicion, '');
  }

  private async guardarFotoEnFirestore(posicion: number, dataUrl: string) {
    const currentUser = this.auth.currentUser;
    if (!currentUser) return;

    try {
      const campo = posicion === 1 ? 'imagenPortada' : 'imagenSecundaria';
      await updateDoc(doc(this.firestore, `usuarios/${currentUser.uid}`), {
        [campo]: dataUrl
      });
    } catch (error) {
      console.error('Error guardando foto:', error);
    }
  }

  getColorChip(index: number): string {
    return this.coloresChips[index % this.coloresChips.length];
  }

  irAjustes() {
    this.router.navigate(['/ajustes']);
  }


  async cerrarSesion() {
    await this.authService.logout();
    this.router.navigate(['/login'], { replaceUrl: true });
  }

}
