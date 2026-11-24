import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class UpdateCurrencyDto {
  @ApiProperty({ required: true, name: 'id' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  id?: string;

  @ApiProperty({ required: false, name: '_id' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  _id?: string;

  @ApiProperty()
  @IsBoolean()
  activo!: boolean;

  resolvedId(): string | undefined { return this.id || this._id; }
}

export class CreateCurrencyDto {
  @ApiProperty({ required: true })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  id?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  _id?: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  descripcion!: string;

  resolvedId(): string | undefined { return this.id || this._id; }
}
