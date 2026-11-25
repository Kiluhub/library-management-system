import { IsArray, IsUUID, ArrayMinSize } from 'class-validator'

export class CreateBorrowRequestDto {
  @IsArray()
  @ArrayMinSize(1)
  @IsUUID('4', { each: true })
  bookIds: string[]
}