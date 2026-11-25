import {
  Injectable,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class BookingsService {
  constructor(private prisma: PrismaService) {}

  async create(
    userId: string,
    spaceId: string,
    startAt: string,
    endAt: string,
  ) {
    const start = new Date(startAt);
    const end = new Date(endAt);

    if (
      Number.isNaN(start.getTime()) ||
      Number.isNaN(end.getTime()) ||
      end <= start
    ) {
      throw new BadRequestException('Invalid booking date or time');
    }

    const space = await this.prisma.space.findUnique({
      where: { id: spaceId },
    });

    if (!space) {
      throw new BadRequestException('Space not found');
    }

    const conflict = await this.prisma.booking.findFirst({
      where: {
        spaceId,
        status: { not: 'CANCELLED' },
        startAt: { lt: end },
        endAt: { gt: start },
      },
    });

    if (conflict) {
      throw new ConflictException(
        'This space is already booked for the selected time',
      );
    }

    return this.prisma.booking.create({
      data: {
        userId,
        spaceId,
        startAt: start,
        endAt: end,
      },
      include: {
        space: true,
      },
    });
  }

  async findAll() {
    return this.prisma.booking.findMany({
      include: {
        user: {
          select: { id: true, name: true, email: true },
        },
        space: true,
      },
      orderBy: { startAt: 'asc' },
    });
  }
}