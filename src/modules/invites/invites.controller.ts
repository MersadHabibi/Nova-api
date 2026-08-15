import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
} from '@nestjs/common';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';
import type { User } from '../../database/schema';
import {
  CreateBoardEmailInviteDto,
  CreateWorkspaceEmailInviteDto,
} from './dto/create-email-invite.dto';
import { CreateInviteLinkDto } from './dto/create-invite-link.dto';
import { InvitesService } from './invites.service';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('invites')
@ApiBearerAuth('JWT')
@Controller()
export class InvitesController {
  constructor(private readonly invitesService: InvitesService) {}

  @Post('workspaces/:workspaceId/invites/email')
  createWorkspaceEmailInvite(
    @CurrentUser() user: User,
    @Param('workspaceId', ParseIntPipe) workspaceId: number,
    @Body() dto: CreateWorkspaceEmailInviteDto,
  ) {
    return this.invitesService.createWorkspaceEmailInvite(
      user,
      workspaceId,
      dto,
    );
  }

  @Post('workspaces/:workspaceId/invites/link')
  createWorkspaceLink(
    @CurrentUser() user: User,
    @Param('workspaceId', ParseIntPipe) workspaceId: number,
    @Body() dto: CreateInviteLinkDto,
  ) {
    return this.invitesService.createWorkspaceLink(user, workspaceId, dto);
  }

  @Delete('workspaces/:workspaceId/invites/link')
  revokeWorkspaceLink(
    @CurrentUser() user: User,
    @Param('workspaceId', ParseIntPipe) workspaceId: number,
  ) {
    return this.invitesService.revokeWorkspaceLink(user, workspaceId);
  }

  @Post('boards/:boardId/invites/email')
  createBoardEmailInvite(
    @CurrentUser() user: User,
    @Param('boardId', ParseIntPipe) boardId: number,
    @Body() dto: CreateBoardEmailInviteDto,
  ) {
    return this.invitesService.createBoardEmailInvite(user, boardId, dto);
  }

  @Post('boards/:boardId/invites/link')
  createBoardLink(
    @CurrentUser() user: User,
    @Param('boardId', ParseIntPipe) boardId: number,
    @Body() dto: CreateInviteLinkDto,
  ) {
    return this.invitesService.createBoardLink(user, boardId, dto);
  }

  @Delete('boards/:boardId/invites/link')
  revokeBoardLink(
    @CurrentUser() user: User,
    @Param('boardId', ParseIntPipe) boardId: number,
  ) {
    return this.invitesService.revokeBoardLink(user, boardId);
  }

  @Public()
  @ApiOperation({ security: [] })
  @Get('invites/:token')
  preview(@Param('token') token: string) {
    return this.invitesService.preview(token);
  }

  @Post('invites/:token/accept')
  accept(@CurrentUser() user: User, @Param('token') token: string) {
    return this.invitesService.accept(user, token);
  }
}
