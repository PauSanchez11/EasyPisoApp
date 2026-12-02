import { Component, inject } from '@angular/core';
import { IonicModule, AlertController, NavController } from '@ionic/angular';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Firestore, doc, updateDoc } from '@angular/fire/firestore';
import { Auth } from '@angular/fire/auth';
import { addIcons } from 'ionicons';
import { walletOutline, chevronBackOutline, chevronDownOutline } from 'ionicons/icons';
@Component({
  selector: 'app-tab2',
  templateUrl: 'tab2.page.html',
  styleUrls: ['tab2.page.scss'],
  standalone: true,
  imports: [IonicModule, CommonModule, FormsModule],
})
export class Tab2Page {
  presupuesto: number | null = null;
  hobbies: string = "";
  zona: string = "";

  private auth = inject(Auth);
  private firestore = inject(Firestore);
  private router = inject(Router);
  private alertCtrl = inject(AlertController);
  private navCtrl = inject(NavController);

  constructor() {
    addIcons({ walletOutline, chevronBackOutline, chevronDownOutline });
  }

  volver() {
    this.router.navigateByUrl('/tabs/tab1');
  }

  async finalizarOnboarding() {
    if (!this.presupuesto || !this.hobbies || !this.zona) {
      const alert = await this.alertCtrl.create({
        header: 'Casi listo',
        message: 'Por favor, indica tu presupuesto, zona preferida y hobbies.',
        buttons: ['ENTENDIDO'],
        mode: 'ios'
      });
      await alert.present();
      return;

    }

    try {
      const user = this.auth.currentUser;
      if (user) {
        const userRef = doc(this.firestore, 'usuarios', user.uid);
        await updateDoc(userRef, {
          presupuesto: this.presupuesto,
          hobbies: this.hobbies,
          zonaPreferida: this.zona,
          onboardingPaso2: true // Campo clave
        });

        setTimeout(() => {
          this.navCtrl.navigateForward('/tabs/tab3');
        }, 200);
      }
    } catch (error) {
      console.error("Error al guardar perfil:", error);
    }
  }
}
