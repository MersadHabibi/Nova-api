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
import { CardsService } from './cards.service';
import { CreateCardDto } from './dto/create-card.dto';
import { UpdateCardDto } from './dto/update-card.dto';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

@ApiTags('cards')
@ApiBearerAuth('JWT')
@Controller()
export class CardsController {
  constructor(private readonly cardsService: CardsService) {}

  @Post('columns/:columnId/cards')
  create(
    @CurrentUser() user: User,
    @Param('columnId', ParseIntPipe) columnId: number,
    @Body() dto: CreateCardDto,
  ) {
    return this.cardsService.create(user, columnId, dto);
  }

  @Get('cards/:id')
  findOne(@CurrentUser() user: User, @Param('id', ParseIntPipe) id: number) {
    return this.cardsService.findOne(user, id);
  }

  @Patch('cards/:id')
  update(
    @CurrentUser() user: User,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateCardDto,
  ) {
    return this.cardsService.update(user, id, dto);
  }

  @Delete('cards/:id')
  remove(@CurrentUser() user: User, @Param('id', ParseIntPipe) id: number) {
    return this.cardsService.remove(user, id);
  }
}
