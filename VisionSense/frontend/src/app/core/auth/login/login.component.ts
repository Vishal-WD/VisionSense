import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Auth, signInWithEmailAndPassword, signInAnonymously } from '@angular/fire/auth';
import { TileBackgroundComponent } from '../../../shared/tile-background/tile-background.component';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, TileBackgroundComponent],
  templateUrl: './login.component.html',
})
export class LoginComponent {
  email = '';
  password = '';
  errorMessage = '';
  isLoading = false;

  private auth = inject(Auth);
  private router = inject(Router);

  async login() {
    if (!this.email || !this.password) {
      this.errorMessage = 'Please enter both email and password.';
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';

    try {
      await signInWithEmailAndPassword(this.auth, this.email, this.password);
      this.router.navigate(['/dashboard']);
    } catch (error: any) {
      this.errorMessage = 'Invalid credentials. Please verify your Orientbell manager account.';
    } finally {
      this.isLoading = false;
    }
  }

  async guestLogin() {
    this.isLoading = true;
    try {
      await signInAnonymously(this.auth);
      this.router.navigate(['/dashboard']);
    } catch (error: any) {
      this.errorMessage = 'Guest login failed. Check Firebase console settings for Anonymous Auth.';
    } finally {
      this.isLoading = false;
    }
  }
}
