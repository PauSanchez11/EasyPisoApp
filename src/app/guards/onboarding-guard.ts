import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Firestore, doc, getDoc } from '@angular/fire/firestore';
import { Auth, onAuthStateChanged } from '@angular/fire/auth';

export const onboardingGuard: CanActivateFn = async (route, state) => {
  const auth = inject(Auth);
  const firestore = inject(Firestore);
  const router = inject(Router);

  console.log('onboardingGuard: Activado para la ruta:', state.url);

  const user = await new Promise<any>((resolve) => {
    const unsub = onAuthStateChanged(auth, (u) => { unsub(); resolve(u); });
  });

  if (!user) {
    console.log('onboardingGuard: Usuario no autenticado. Redirigiendo a /login');
    return router.parseUrl('/login');
  }

  console.log('onboardingGuard: Usuario autenticado:', user.uid);

  const userSnap = await getDoc(doc(firestore, 'usuarios', user.uid));
  const data = userSnap.data();

  const paso1 = data?.['onboardingPaso1'] === true;
  const paso2 = data?.['onboardingPaso2'] === true;

  console.log('onboardingGuard: Datos de usuario - paso1:', paso1, 'paso2:', paso2);

  if (!paso1) {
    console.log('onboardingGuard: Paso 1 no completado. Redirigiendo a /onboarding-step1');
    return router.parseUrl('/onboarding-step1');

  }

  if (!paso2) {
    console.log('onboardingGuard: Paso 2 no completado. Redirigiendo a /onboarding-step2');
    return router.parseUrl('/onboarding-step2');
  }

  console.log('onboardingGuard: Ambos pasos completados. Permitiendo acceso.');
  return true;
};
