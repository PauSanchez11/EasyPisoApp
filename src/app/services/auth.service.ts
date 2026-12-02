import { Injectable, inject } from '@angular/core';
import {
  Auth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  updateProfile as firebaseUpdateProfile,
  updateEmail,
  updatePassword,
  reauthenticateWithCredential,
  EmailAuthProvider,
  deleteUser
} from '@angular/fire/auth';
import { Firestore, doc, updateDoc, deleteDoc } from '@angular/fire/firestore';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private auth = inject(Auth);
  private firestore = inject(Firestore);

  constructor() { }


  register(email: string, pass: string) {
    return createUserWithEmailAndPassword(this.auth, email, pass);

  }


  login(email: string, pass: string) {
    return signInWithEmailAndPassword(this.auth, email, pass);
  }

  logout() {
    return signOut(this.auth);

  }

  async updateProfile(nombre: string, email: string) {
    const user = this.auth.currentUser;
    if (!user) throw new Error('No hay usuario logueado');

    await firebaseUpdateProfile(user, { displayName: nombre });

    const userRef = doc(this.firestore, `usuarios/${user.uid}`);
    await updateDoc(userRef, { nombre: nombre });

    if (email !== user.email) {
      await updateEmail(user, email);
    }

  }

  async changePassword(contrasenaActual: string, nuevaContrasena: string) {
    const user = this.auth.currentUser;
    if (!user || !user.email) throw new Error('No hay usuario logueado');

    const credential = EmailAuthProvider.credential(user.email, contrasenaActual);
    await reauthenticateWithCredential(user, credential);
    await updatePassword(user, nuevaContrasena);
  }

  async deleteAccount() {
    const user = this.auth.currentUser;
    if (!user) throw new Error('No hay usuario logueado');


    const userRef = doc(this.firestore, `usuarios/${user.uid}`);
    await deleteDoc(userRef);
    await deleteUser(user);

  }
}
