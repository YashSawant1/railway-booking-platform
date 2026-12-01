import { IsEmail, IsIn, IsInt, IsOptional, IsString, MinLength, Matches, MaxLength } from 'class-validator';

export class RegisterDto {
  @IsString() @MinLength(2) @MaxLength(80) fullName!: string;
  @IsEmail() email!: string;
  @Matches(/^\\+[1-9]\\d{7,14}$/) mobile!: string;
  @MinLength(8) password!: string;
}
export class LoginDto {
  @IsString() identifier!: string;
  @IsString() password!: string;
}
export class OtpRequestDto {
  @IsString() destination!: string;
  @IsIn(['LOGIN', 'VERIFY_EMAIL', 'VERIFY_MOBILE', 'RESET_PASSWORD']) purpose!: 'LOGIN'|'VERIFY_EMAIL'|'VERIFY_MOBILE'|'RESET_PASSWORD';
}
export class OtpVerifyDto extends OtpRequestDto {
  @IsString() @MinLength(6) @MaxLength(6) code!: string;
  @IsOptional() @MinLength(8) newPassword?: string;
}
