import {Component} from '@angular/core';
import {UserService} from "../../services/user.service";

// In place of the pages while the player is logged in, but the game server hasn't told who they are. Looks and reads
// like a battle without an answer. The way out is for a login that the server keeps failing on.
@Component({
  selector: 'app-no-answer',
  templateUrl: './no-answer.component.html',
  styleUrls: ['./no-answer.component.scss'],
  standalone: false,
})
export class NoAnswerComponent {
  constructor(public userService: UserService) {}
}
