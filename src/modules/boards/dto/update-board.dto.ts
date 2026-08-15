import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class UpdateBoardDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  title: string;
}
