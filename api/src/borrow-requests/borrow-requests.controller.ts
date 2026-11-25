import {
  Controller,
  Post,
  Patch,
  Get,
  Body,
  Param,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Request } from 'express';
import { BorrowRequestsService } from './borrow-requests.service';
import { CreateBorrowRequestDto } from './dto/create-borrow-request.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { BorrowStatus } from '@prisma/client';
import { IsEnum, IsOptional, IsDateString } from 'class-validator';

class UpdateBorrowStatusDto {
  @IsEnum(BorrowStatus)
  status: BorrowStatus;

  @IsOptional()
  @IsDateString()
  dueDate?: string;
}

@Controller('borrow-requests')
@UseGuards(JwtAuthGuard)
export class BorrowRequestsController {
  constructor(private service: BorrowRequestsService) {}

  @Post()
  create(@Req() req: Request & { user: { userId: string } },
    @Body() dto: CreateBorrowRequestDto) {
    return this.service.create(req.user.userId, dto.bookIds);
  }

  @Get()
  @UseGuards(RolesGuard)
  @Roles('LIBRARIAN')
  findAll() {
    return this.service.findAll();
  }

  @Patch(':id/status')
  @UseGuards(RolesGuard)
  @Roles('LIBRARIAN')
  updateStatus(
    @Param('id') id: string,
    @Body() dto: UpdateBorrowStatusDto,
  ) {
    return this.service.updateStatus(id, dto.status, dto.dueDate);
  }
}