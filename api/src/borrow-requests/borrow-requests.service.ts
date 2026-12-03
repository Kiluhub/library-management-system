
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
      uniqueBookIds.map((bookId) => {
        const book = books.find((item) => item.id === bookId)!;

        return this.prisma.borrowRequest.create({
          data: {
            userId,
            bookId,
            bookTitle: book.title,
            bookAuthor: book.author,
            dueDate: new Date(
              Date.now() + 14 * 24 * 60 * 60 * 1000,
            ),
          },
          include: { book: true },
        });
      }),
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

  async updateStatus(
    id: string,
    status: BorrowStatus,
    dueDate?: string,
  ) {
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
      returnDate?: Date;
      fineAmount?: number;
    } = { status };

    if (dueDate) {
      const parsedDueDate = new Date(dueDate);

      if (Number.isNaN(parsedDueDate.getTime())) {
        throw new BadRequestException('Invalid due date');
      }

      data.dueDate = parsedDueDate;
    }

    if (status === BorrowStatus.RETURNED) {
      const returnDate = new Date();

      data.returnDate = returnDate;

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
      include: {
        book: true,
        user: true,
      },
    });
  }
}
