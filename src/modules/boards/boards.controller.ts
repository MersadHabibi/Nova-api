import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
} from '@nestjs/common';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { User } from '../../database/schema';
import { BoardsService } from './boards.service';
import { AddBoardMemberDto } from './dto/add-board-member.dto';
import { CreateBoardDto } from './dto/create-board.dto';
import { UpdateBoardDto } from './dto/update-board.dto';
import { UpdateBoardMemberRoleDto } from './dto/update-board-member-role.dto';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

@ApiTags('boards')
@ApiBearerAuth('JWT')
@Controller()
export class BoardsController {
  constructor(private readonly boardsService: BoardsService) {}

  @Post('workspaces/:workspaceId/boards')
  create(
    @CurrentUser() user: User,
    @Param('workspaceId', ParseIntPipe) workspaceId: number,
    @Body() dto: CreateBoardDto,
  ) {
    return this.boardsService.create(user, workspaceId, dto);
  }

  @Get('workspaces/:workspaceId/boards')
  findAll(
    @CurrentUser() user: User,
    @Param('workspaceId', ParseIntPipe) workspaceId: number,
  ) {
    return this.boardsService.findAll(user, workspaceId);
  }

  @Get('boards/:id')
  findOne(@CurrentUser() user: User, @Param('id', ParseIntPipe) id: number) {
    return this.boardsService.findOne(user, id);
  }

  @Patch('boards/:id')
  update(
    @CurrentUser() user: User,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateBoardDto,
  ) {
    return this.boardsService.update(user, id, dto);
  }

  @Delete('boards/:id')
  remove(@CurrentUser() user: User, @Param('id', ParseIntPipe) id: number) {
    return this.boardsService.remove(user, id);
  }

  @Get('boards/:id/members')
  listMembers(
    @CurrentUser() user: User,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.boardsService.listMembers(user, id);
  }

  @Post('boards/:id/members')
  addMember(
    @CurrentUser() user: User,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: AddBoardMemberDto,
  ) {
    return this.boardsService.addMember(user, id, dto);
  }

  @Patch('boards/:id/members/:userId')
  updateMemberRole(
    @CurrentUser() user: User,
    @Param('id', ParseIntPipe) id: number,
    @Param('userId', ParseIntPipe) userId: number,
    @Body() dto: UpdateBoardMemberRoleDto,
  ) {
    return this.boardsService.updateMemberRole(user, id, userId, dto);
  }

  @Delete('boards/:id/members/:userId')
  removeMember(
    @CurrentUser() user: User,
    @Param('id', ParseIntPipe) id: number,
    @Param('userId', ParseIntPipe) userId: number,
  ) {
    return this.boardsService.removeMember(user, id, userId);
  }
}
