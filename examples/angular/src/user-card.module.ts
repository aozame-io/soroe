import { CommonModule } from '@angular/common';
import { NgModule } from '@angular/core';

import { InitialsPipe } from './initials.pipe';
import { UserCardComponent } from './user-card.component';

@NgModule({
  imports: [CommonModule],
  declarations: [UserCardComponent, InitialsPipe],
  exports: [UserCardComponent, InitialsPipe],
})
export class UserCardModule {}
