import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { BorrowStatus } from '@prisma/client';
import { calculateFine } from './fine-calculator';

@Injectable()
export class BorrowRequestsService {
  private readonly ratePerDay = 50;

  constructor(private prisma: PrismaService) {}

  async create(userId: string, bookIds: string[]) {
    const uniqueBookIds = [...new Set(bookIds)];

    const books = await this.prisma.book.findMany({
      where: { id: { in: uniqueBookIds } },
    });

    if (books.length !== uniqueBookIds.length) {
      throw new NotFoundException('One or more books were not found');
    }

    return this.prisma.$transaction(
      uniqueBookIds.map((bookId) =>
        this.prisma.borrowRequest.create({
          data: { userId, bookId },
          include: { book: true },
        }),
      ),
    );
  }

  async findAll() {
    return this.prisma.borrowRequest.findMany({
      include: {
        user: { select: { id: true, name: true, email: true } },
        book: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async updateStatus(id: string, status: BorrowStatus, dueDate?: string) {
    const request = await this.prisma.borrowRequest.findUnique({
      where: { id },
    });

    if (!request) {
      throw new NotFoundException('Borrow request not found');
    }

    if (!Object.values(BorrowStatus).includes(status)) {
      throw new BadRequestException('Invalid borrow status');
    }

    const data: {
      status: BorrowStatus;
      dueDate?: Date;
      returnedAt?: Date;
      fineAmount?: number;
    } = { status };

    if (dueDate) {
      data.dueDate = new Date(dueDate);
    }

    if (status === BorrowStatus.RETURNED) {
      const returnDate = new Date();
      data.returnedAt = returnDate;

      if (request.dueDate) {
        data.fineAmount = calculateFine(
          request.dueDate,
          returnDate,
          this.ratePerDay,
        );
      }
    }

    return this.prisma.borrowRequest.update({
      where: { id },
      data,
      include: { book: true, user: true },
    });
  }
}