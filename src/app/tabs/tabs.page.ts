import { Component, inject, OnInit, OnDestroy, EnvironmentInjector, runInInjectionContext } from '@angular/core';
import { IonTabs, IonTabBar, IonTabButton, IonIcon, IonLabel, IonBadge } from '@ionic/angular/standalone';
import { CommonModule } from '@angular/common';
import { addIcons } from 'ionicons';
import {
  heartOutline, chatbubblesOutline, businessOutline,
  clipboardOutline, optionsOutline, personOutline
} from 'ionicons/icons';
import { Auth, onAuthStateChanged } from '@angular/fire/auth';
import { Firestore, doc, onSnapshot, collection, query, where, getDocs, orderBy } from '@angular/fire/firestore';

@Component({
  selector: 'app-tabs',
  templateUrl: 'tabs.page.html',
  styleUrls: ['tabs.page.scss'],
  standalone: true,
  imports: [CommonModule, IonTabs, IonTabBar, IonTabButton, IonIcon, IonLabel, IonBadge],
})
export class TabsPage implements OnInit, OnDestroy {
  paso1Finalizado = false;
  paso2Finalizado = false;
  totalNoLeidos = 0;
  totalNotificaciones = 0;

  private unsubFirestore: any;
  private unsubNotifs: any;
  private auth = inject(Auth);
  private firestore = inject(Firestore);
  private injector = inject(EnvironmentInjector);

  constructor() {
    addIcons({
      heartOutline, chatbubblesOutline, businessOutline,
      clipboardOutline, optionsOutline, personOutline
    });
  }

  ngOnInit() {
    runInInjectionContext(this.injector, () => {
      onAuthStateChanged(this.auth, (user) => {
        if (this.unsubFirestore) { this.unsubFirestore(); this.unsubFirestore = null; }
        if (this.unsubNotifs) { this.unsubNotifs(); this.unsubNotifs = null; }

        if (user) {
          this.paso1Finalizado = false;
          this.paso2Finalizado = false;

          const userRef = doc(this.firestore, 'usuarios', user.uid);
          this.unsubFirestore = onSnapshot(userRef, (snapshot) => {
            if (snapshot.exists()) {
              const data = snapshot.data();
              this.paso1Finalizado = data?.['onboardingPaso1'] === true;
              this.paso2Finalizado = data?.['onboardingPaso2'] === true;
            }
          });

          const notifsRef = collection(this.firestore, `notificaciones/${user.uid}/items`);
          const qNotifs = query(notifsRef, where('leida', '==', false));
          this.unsubNotifs = onSnapshot(qNotifs, (snap) => {
            this.totalNotificaciones = snap.size;
          });

        } else {
          this.paso1Finalizado = false;
          this.paso2Finalizado = false;
          this.totalNotificaciones = 0;
        }
      });
    });

  }

  ngOnDestroy() {
    if (this.unsubFirestore) this.unsubFirestore();
    if (this.unsubNotifs) this.unsubNotifs();
  }
}
