import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { IonContent } from '@ionic/angular/standalone';
import { jsPDF } from 'jspdf';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, IonContent],
  templateUrl: 'home.page.html',
  styleUrls: ['home.page.scss'],
})
export class HomePage implements OnInit {
  private fb = inject(FormBuilder);
  private sanitizer = inject(DomSanitizer);

  
  misionForm = this.fb.nonNullable.group({
    codigo: ['', [Validators.required, Validators.pattern('^[a-zA-Z0-9]{5}$')]],
    rango: ['Rango S - Confidencial', [Validators.required]],
    encargado: ['', [Validators.required, Validators.minLength(3)]],
    objetivo: ['', [Validators.required, Validators.minLength(20)]]
  });

  previewUrl = signal<SafeResourceUrl | null>(null);
  private selloRojoBase64 = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

  ngOnInit() {
    this.generarPDF();
    this.misionForm.valueChanges.subscribe(() => this.generarPDF());
  }


  getErrorMessage(controlName: string): string {
    const control = this.misionForm.get(controlName);

    if (control?.hasError('required')) return 'Este campo es obligatorio';
    if (control?.hasError('pattern')) return 'Formato incorrecto (5 caracteres alfanuméricos)';
    if (control?.hasError('minlength')) {
      const requiredLength = control.errors?.['minlength'].requiredLength;
      return `Mínimo ${requiredLength} caracteres`;
    }

    return '';
  }

  generarPDF(descargar: boolean = false) {
    const doc = new jsPDF({ orientation: 'p', unit: 'mm', format: 'a4' });
    
    
    const datos = this.misionForm.getRawValue();

  
    doc.setDrawColor(50, 50, 50);
    doc.setLineWidth(1);
    doc.rect(10, 10, 190, 277); 

    doc.setFont('times', 'bold');
    doc.setFontSize(24);
    doc.text('ORDEN DE MISIÓN OFICIAL', 105, 30, { align: 'center' }); 
    
    doc.setLineWidth(0.5);
    doc.line(20, 35, 190, 35);

    doc.setFontSize(12);
    doc.setFont('times', 'normal');
    doc.text(`Código de Registro: ${datos.codigo || 'N/A'}`, 20, 45);
    doc.text(`Nivel de Amenaza: ${datos.rango}`, 20, 55);
    doc.text(`Oficial Asignado: ${datos.encargado || 'Sin asignar'}`, 20, 65);

    doc.setFont('times', 'bold');
    doc.text('Instrucciones Detalladas de la Misión:', 20, 80);
    doc.setFont('times', 'normal');

    const textoObjetivo = datos.objetivo || 'Escriba los detalles...';
    const lineas = doc.splitTextToSize(textoObjetivo, 170); 

    let yPos = 90;
    lineas.forEach((linea: string) => {
      if (yPos > 270) {
        doc.addPage();
        doc.rect(10, 10, 190, 277);
        yPos = 25; 
      }
      doc.text(linea, 20, yPos);
      yPos += 7; 
    });

    if (datos.rango.includes('S')) {
      doc.addImage(this.selloRojoBase64, 'PNG', 155, 245, 30, 30);
    }

    if (descargar) {
      const nombreArchivo = datos.codigo ? `mision-${datos.codigo}.pdf` : 'nueva-mision.pdf';
      doc.save(nombreArchivo); 
    } else {
      const dataUri = doc.output('datauristring'); 
      this.previewUrl.set(this.sanitizer.bypassSecurityTrustResourceUrl(dataUri)); 
    }
  }

  descargarDocumento() {
    if (this.misionForm.valid) {
      this.generarPDF(true);
    } else {
      this.misionForm.markAllAsTouched();
    }
  }
}