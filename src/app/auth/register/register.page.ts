import { Component, inject } from '@angular/core';
import { IonicModule, AlertController } from '@ionic/angular';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {Router, RouterModule} from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { Firestore, doc, setDoc } from '@angular/fire/firestore';
import {TranslateModule} from "@ngx-translate/core";

@Component({
  selector: 'app-register',
  templateUrl: './register.page.html',
  styleUrls: ['./register.page.scss'],
  standalone: true,
  imports: [IonicModule, CommonModule, FormsModule, RouterModule, TranslateModule]
})
export class RegisterPage {

  nombre: string = "";
  email: string = "";
  pass: string = "";


  private authService = inject(AuthService);
  private firestore = inject(Firestore);
  private router = inject(Router);
  private alertCtrl = inject(AlertController);


  async mostrarAlerta(titulo: string, mensaje: string) {
    const alert = await this.alertCtrl.create({
      header: titulo,
      message: mensaje,
      buttons: ['ENTENDIDO'],
      mode: 'ios'
    });
    await alert.present();
  }


  async registrar() {
    const nombreReal = this.nombre.trim();

    if (nombreReal == "" || this.email.trim() == "" || this.pass.trim() == "") {
      await this.mostrarAlerta('Faltan datos', 'Por favor, dinos tu nombre.');
      return;
    }

    try {
      const credenciales = await this.authService.register(this.email, this.pass);
      const uid = credenciales.user.uid;


      await setDoc(doc(this.firestore, 'usuarios', uid), {
        nombre: nombreReal,
        email: this.email,
        rol: 'estudiante',
        onboardingPaso1: false,
        onboardingPaso2: false
      } as any);

      await this.mostrarAlerta('¡Éxito!', 'Cuenta creada.');
      this.router.navigateByUrl('/login');
    } catch (error: any) {
      await this.mostrarAlerta('Error', error.message);
    }
  }
}
