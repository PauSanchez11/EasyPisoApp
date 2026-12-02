import { Component, inject } from '@angular/core';
import { IonicModule, AlertController } from '@ionic/angular';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Firestore, doc, updateDoc } from '@angular/fire/firestore';
import { Auth } from '@angular/fire/auth';
import { addIcons } from 'ionicons';
import {
  personCircleOutline, cameraOutline, personOutline, sparklesOutline,
  leafOutline, closeCircle, addOutline, arrowBackOutline, colorPaletteOutline,
  gameControllerOutline, cashOutline, optionsOutline, refreshOutline, send, heart, close, closeOutline,
  settingsOutline
} from 'ionicons/icons';
import { Haptics, ImpactStyle } from '@capacitor/haptics';

@Component({
  selector: 'app-tab1',
  templateUrl: 'tab1.page.html',
  styleUrls: ['tab1.page.scss'],
  standalone: true,
  imports: [IonicModule, CommonModule, FormsModule],
})
export class Tab1Page {
  edad: number | null = null;
  fumador: boolean = false;
  mascotas: boolean = false;
  imagenPortada: any = null;
  imagenSecundaria: any = null;

  cargandoDatos: boolean = true;
  cargando1: boolean = false;
  cargando2: boolean = false;
  errorShake: boolean = false;

  listaCualidades = [
    { nombre: 'Ordenado/a', seleccionada: false }, { nombre: 'Sociable', seleccionada: false },
    { nombre: 'Tranquilo/a', seleccionada: false }, { nombre: 'Deportista', seleccionada: false },
    { nombre: 'Cocinillas', seleccionada: false }, { nombre: 'Respetuoso/a', seleccionada: false },
    { nombre: 'Madrugador/a', seleccionada: false }, { nombre: 'Nocturno/a', seleccionada: false },
    { nombre: 'Estudioso/a', seleccionada: false }, { nombre: 'Extrovertido/a', seleccionada: false },
    { nombre: 'Independiente', seleccionada: false }, { nombre: 'Limpiador/a', seleccionada: false },
    { nombre: 'Cinéfilo/a', seleccionada: false }, { nombre: 'Gamer', seleccionada: false },
    { nombre: 'Viajero/a', seleccionada: false }, { nombre: 'Vegetariano/a', seleccionada: false },
    { nombre: 'Trabajador/a', seleccionada: false }, { nombre: 'Responsable', seleccionada: false },
    { nombre: 'Creativo/a', seleccionada: false }, { nombre: 'Empático/a', seleccionada: false }

  ];

  private auth = inject(Auth);
  private firestore = inject(Firestore);
  private router = inject(Router);
  private alertCtrl = inject(AlertController);

  constructor() {
    addIcons({
      personCircleOutline, cameraOutline, personOutline, sparklesOutline,
      leafOutline, closeCircle, addOutline, arrowBackOutline, colorPaletteOutline,
      gameControllerOutline, cashOutline, optionsOutline, refreshOutline, send, heart, close, closeOutline,
      settingsOutline
    });
    setTimeout(() => { this.cargandoDatos = false; }, 1500);
  }

  async vibrar(estilo: ImpactStyle = ImpactStyle.Light) {
    try {
      await Haptics.impact({ style: estilo });
    } catch (e) {}
  }

  toggleCualidad(cualidad: any) {
    cualidad.seleccionada = !cualidad.seleccionada;
    this.vibrar(ImpactStyle.Light);
  }

  seleccionarFoto(event: any, posicion: number) {
    const file = event.target.files[0];
    if (file) {
      if (posicion === 1) this.cargando1 = true;
      else this.cargando2 = true;

      const reader = new FileReader();
      reader.onload = (e: any) => {
        const img = new Image();
        img.src = e.target.result;
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const ctx = canvas.getContext('2d');
          const MAX_WIDTH = 800;
          let width = img.width;
          let height = img.height;
          if (width > MAX_WIDTH) { height *= MAX_WIDTH / width; width = MAX_WIDTH; }
          canvas.width = width; canvas.height = height;
          ctx?.drawImage(img, 0, 0, width, height);
          const dataUrl = canvas.toDataURL('image/jpeg', 0.6);

          setTimeout(() => {
            if (posicion === 1) { this.imagenPortada = dataUrl; this.cargando1 = false; }
            else { this.imagenSecundaria = dataUrl; this.cargando2 = false; }
            this.vibrar(ImpactStyle.Medium);
          }, 1000);
        };
      };
      reader.readAsDataURL(file);
    }
  }

  eliminarFoto(posicion: number) {
    this.vibrar(ImpactStyle.Light);
    if (posicion === 1) this.imagenPortada = null;
    else this.imagenSecundaria = null;
  }

  totalSeleccionadas() { return this.listaCualidades.filter(c => c.seleccionada).length; }

  irAjustes() {
    this.router.navigate(['/ajustes']);
  }

  async guardarPaso1() {
    this.vibrar(ImpactStyle.Heavy);
    const seleccionadas = this.listaCualidades.filter(c => c.seleccionada).map(c => c.nombre);

    if (!this.edad || seleccionadas.length < 3 || !this.imagenPortada) return;

    try {
      const user = this.auth.currentUser;
      if (user) {
        const userRef = doc(this.firestore, 'usuarios', user.uid);

        await updateDoc(userRef, {
          edad: this.edad,
          cualidades: seleccionadas,
          fumador: this.fumador,
          mascotas: this.mascotas,
          imagenPortada: this.imagenPortada,
          imagenSecundaria: this.imagenSecundaria,
          onboardingPaso1: true
        });

        this.router.navigateByUrl('/onboarding-step2');
      }
    } catch (error) {
      console.error("Error al guardar Paso 1:", error);
    }
  }
}
