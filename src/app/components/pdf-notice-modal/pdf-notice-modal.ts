import { Component, inject } from '@angular/core';
import { I18nService } from '../../services/i18n.service';

@Component({
  selector: 'app-pdf-notice-modal',
  templateUrl: './pdf-notice-modal.html',
  styleUrl: './pdf-notice-modal.scss',
})
export class PdfNoticeModalComponent {
  protected readonly i18n = inject(I18nService);

  protected printPage(): void {
    this.i18n.closePdfModal();
    window.setTimeout(() => window.print(), 120);
  }
}
