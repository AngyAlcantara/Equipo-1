import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { IonContent, IonText, IonButton, IonHeader, IonToolbar, IonButtons, IonInput, IonBackButton, IonTitle } from '@ionic/angular';

@Component({
  selector: 'app-bienvenida',
  templateUrl: './bienvenida.page.html',
  styleUrls: ['./bienvenida.page.scss'],
  standalone: true,
  imports: [IonTitle, IonBackButton, IonInput, IonButtons, IonToolbar, IonHeader, CommonModule, RouterLink, IonContent, IonText, IonButton]
})
export class BienvenidaPage {}