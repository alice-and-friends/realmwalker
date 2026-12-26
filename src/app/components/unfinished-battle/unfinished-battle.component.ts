import {AfterViewInit, Component, ViewChild} from '@angular/core';
import {Router} from "@angular/router";
import {ActiveBattle} from "../../models/user";
import {AbandonedBattle} from "../../services/api.service";
import {opponentWithArticle} from "../../services/battle-title";
import {UserService} from "../../services/user.service";
import {EndingComponent} from "../ending/ending.component";
import {PlayerStatus} from "../ending/player-status/player-status.component";

// In place of the pages when the app starts, or the player logs in, during a battle. Also the way out of a broken battle,
// so it doesn't load the battle: everything here comes from GET /users/me.
@Component({
  selector: 'app-unfinished-battle',
  templateUrl: './unfinished-battle.component.html',
  styleUrls: ['./unfinished-battle.component.scss'],
  standalone: false,
})
export class UnfinishedBattleComponent implements AfterViewInit {
  @ViewChild(EndingComponent) private ending?: EndingComponent;
  readonly battle: ActiveBattle;
  readonly opponent: string | null;
  readonly icon: string;
  readonly status: PlayerStatus | undefined;
  abandoning = false;
  leaving = false;

  constructor(private userService: UserService, private router: Router) {
    this.battle = userService.unfinishedBattle!;
    this.opponent = opponentWithArticle(this.battle);
    this.icon = this.battle.opponentIcon ? `/assets/icon/monster/${this.battle.opponentIcon}.svg` : '/assets/icon/light-sabers.svg';
    const user = userService.activeUser;
    this.status = user?.hp && {
      hp: user.hp,
      anchoredAt: userService.hpAnchoredAt,
      conditions: user.conditions ?? [],
      receivedAt: userService.activeUserReceivedAt,
    };
  }

  ngAfterViewInit() {
    this.ending?.focusHeading();
  }

  goOn() {
    void this.leaveTo(['/battle', this.battle.id]);
  }

  // Won or lost before the player abandoned it: the battle page tells how
  onOver({endReason, notFound}: AbandonedBattle) {
    this.userService.battleEnded(this.battle.id, notFound);
    this.userService.refresh(); // The map shows HP and conditions, or the player turns out to be dead
    void this.leaveTo(endReason === 'won' || endReason === 'lost' ? ['/battle', this.battle.id] : ['/home']);
  }

  // The pages come back once the address is right, or the battle would open first
  private async leaveTo(commands: (string | number)[]) {
    this.leaving = true;
    try {
      await this.router.navigate(commands, {replaceUrl: true});
    } finally {
      this.userService.unfinishedBattle = null;
    }
  }
}
