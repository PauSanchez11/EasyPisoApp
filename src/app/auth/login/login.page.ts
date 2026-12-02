import { Component, inject } from '@angular/core';
import { IonicModule, AlertController } from '@ionic/angular';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import {TranslateModule} from "@ngx-translate/core";

@Component({
  selector: 'app-login',
  templateUrl: './login.page.html',
  styleUrls: ['./login.page.scss'],
  standalone: true,
  imports: [IonicModule, CommonModule, FormsModule, RouterModule, TranslateModule]
})
export class LoginPage {
  email: string = "";
  pass: string = "";

  private authService = inject(AuthService);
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

  async iniciarSesion() {
    console.log("¡He pulsado el botón!");

    if (this.email == "" || this.pass == "") {
      await this.mostrarAlerta('Campos vacíos', 'Escribe tu correo y contraseña.');
      return;
    }

    try {
      await this.authService.login(this.email, this.pass);
      console.log("Login OK, navegando a /tabs...");
      this.router.navigateByUrl('/tabs');
    } catch (error: any) {
      console.error("Error de Firebase:", error);
      await this.mostrarAlerta('Error', 'Datos incorrectos.');
    }
  }
}
