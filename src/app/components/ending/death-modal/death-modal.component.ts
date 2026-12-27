import {Component, ViewChild} from '@angular/core';
import {Death} from "../../../models/user";
import {UserService} from "../../../services/user.service";
import {EndingComponent} from "../ending.component";

// Opened and closed by DeathService only
@Component({
  selector: 'app-death-modal',
  templateUrl: './death-modal.component.html',
  styleUrls: ['./death-modal.component.scss'],
  standalone: false,
})
export class DeathModalComponent {
  death: Death | null | undefined;
  respawning = false;
  error = '';
  @ViewChild(EndingComponent) private ending?: EndingComponent;
  private entered = false;

  constructor(private userService: UserService) {}

  // A tap while the dialog appears was meant for what it covers
  ionViewDidEnter() {
    this.entered = true;
    this.ending?.focusHeading();
  }

  // DeathService closes the dialog once the player is alive
  respawn() {
    if (!this.entered || this.respawning) return;
    this.respawning = true;
    this.ending?.focusHeading(); // The button is off while waiting, and would lose the focus
    this.error = '';
    this.userService.respawn().subscribe({
      next: () => this.respawning = false,
      error: error => {
        console.error('Respawn failed', error);
        this.respawning = false;
        this.error = 'That didn\'t work. Try again.';
        if (error.status === 409) this.userService.refresh(); // In a battle, so not dead: this closes the dialog
      },
    });
  }
}
