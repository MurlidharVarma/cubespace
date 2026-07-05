import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  output,
  viewChild,
} from '@angular/core';

/**
 * Native <dialog>-based sheet: bottom sheet on small screens, centered modal
 * on larger ones. Open imperatively via a template ref: `sheet.open()`.
 */
@Component({
  selector: 'cs-bottom-sheet',
  template: `
    <!-- Backdrop click-to-close is a pointer-only enhancement; keyboard users
         close the native dialog with Escape. -->
    <!-- eslint-disable-next-line @angular-eslint/template/click-events-have-key-events, @angular-eslint/template/interactive-supports-focus -->
    <dialog #dialog (close)="closed.emit()" (click)="onBackdropClick($event)">
      <div class="sheet">
        <div class="handle" aria-hidden="true"></div>
        <ng-content />
      </div>
    </dialog>
  `,
  styles: `
    dialog {
      border: none;
      padding: 0;
      background: transparent;
      max-width: 100vw;
      max-height: 100dvh;
      width: 100%;
      margin: auto auto 0;
    }

    dialog::backdrop {
      background: var(--cs-backdrop, rgb(4 6 14 / 65%));
      backdrop-filter: blur(3px);
    }

    .sheet {
      background: var(--cs-bg-elevated);
      border: 1px solid var(--cs-border);
      border-radius: var(--radius-lg) var(--radius-lg) 0 0;
      padding: var(--sp-4) var(--sp-5) calc(var(--sp-5) + env(safe-area-inset-bottom));
      box-shadow: var(--shadow-lg);
    }

    .handle {
      width: 44px;
      height: 4px;
      border-radius: var(--radius-full);
      background: var(--cs-border);
      margin: 0 auto var(--sp-4);
    }

    @media (min-width: 720px) {
      dialog {
        width: min(480px, 92vw);
        margin: auto;
      }

      .sheet {
        border-radius: var(--radius-lg);
      }

      .handle {
        display: none;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BottomSheet {
  readonly closed = output<void>();

  private readonly dialogRef = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  open(): void {
    this.dialogRef().nativeElement.showModal();
  }

  close(): void {
    this.dialogRef().nativeElement.close();
  }

  protected onBackdropClick(event: MouseEvent): void {
    // Clicks on the dialog element itself (not .sheet children) hit the backdrop.
    if (event.target === this.dialogRef().nativeElement) {
      this.close();
    }
  }
}
