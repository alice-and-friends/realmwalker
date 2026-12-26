import {Directive, OnDestroy, OnInit} from '@angular/core';
import {HttpErrorResponse} from "@angular/common/http";
import {ApiService} from "../../../services/api.service";
import {NotificationService} from "../../../services/notification.service";
import {AnalyticsService} from "../../../services/analytics.service";
import {ModalService} from "../../../services/modal.service";
import {UserService} from "../../../services/user.service";
import {isPlayerDead} from "../../../services/http-context";
import {User} from "../../../models/user";
import {Router} from "@angular/router";

@Directive() // Using @Directive() since Angular doesn't allow @Component on abstract classes
export abstract class AbstractLocationModalComponent implements OnInit, OnDestroy {
  modal!: HTMLIonModalElement
  loading:boolean = true
  locationId!: string
  locationObject: any
  title!: string
  refreshMap!: Function
  user: User
  protected closed = false

  constructor(
    public analytics: AnalyticsService,
    protected modalService: ModalService,
    protected api: ApiService,
    public notifications: NotificationService,
    public userService: UserService,
    public router: Router,
  ) {
    this.user = userService.activeUser!
  }

  async ngOnInit() {
    this.loadData();
  }

  ngOnDestroy() {
    this.closed = true
  }

  returnToMap() {
    this.closed = true
    void this.modalService.dismiss()
  }

  // For requests whose caller handles the errors. Closes the window if the location has left the map meanwhile.
  protected onRequestError(error: HttpErrorResponse, messages: {gone: string, failed: string}) {
    this.loading = false
    const gone = error.status === 410 || error.status === 404
    if (gone) this.refreshMap()
    if (this.closed || isPlayerDead(error)) return // A late answer must not close another modal
    void this.notifications.presentToast(gone ? messages.gone : messages.failed, {error: true})
    if (gone) this.returnToMap()
  }

  abstract loadData(): void;
}
