import { Body, Controller, Post, Req, Res, UseGuards } from '@nestjs/common';
import { Request, Response } from 'express';
import { AuthService } from './auth.service';
import { LoginDto, OtpRequestDto, OtpVerifyDto, RegisterDto } from './auth.dto';
import { OtpPurpose } from '@prisma/client';
import { ConfigService } from '@nestjs/config';

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService, private readonly config: ConfigService) {}

  private cookie(res: Response, token: string) {
    res.cookie('railway_refresh', token, {
      httpOnly: true, secure: this.config.get('NODE_ENV') === 'production',
      sameSite: 'lax', path: '/api/auth', maxAge: 30 * 86400_000,
    });
  }

  @Post('register')
  register(@Body() dto: RegisterDto) { return this.auth.register(dto); }

  @Post('login')
  async login(@Body() dto: LoginDto, @Res({ passthrough: true }) res: Response) {
    const result = await this.auth.login(dto.identifier, dto.password);
    this.cookie(res, result.refreshToken);
    return result;
  }

  @Post('otp/request')
  requestOtp(@Body() dto: OtpRequestDto) {
    return this.auth.requestOtp(dto.destination, dto.purpose as OtpPurpose);
  }

  @Post('otp/verify')
  async verifyOtp(@Body() dto: OtpVerifyDto, @Res({ passthrough: true }) res: Response) {
    const result: any = await this.auth.verifyOtp(dto.destination, dto.purpose as OtpPurpose, dto.code, dto.newPassword);
    if (result.refreshToken) this.cookie(res, result.refreshToken);
    return result;
  }

  @Post('refresh')
  async refresh(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const token = req.cookies?.railway_refresh;
    if (!token) return { message: 'No refresh session.' };
    const result = await this.auth.refresh(token);
    this.cookie(res, result.refreshToken);
    return result;
  }

  @Post('logout')
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    await this.auth.logout(req.cookies?.railway_refresh);
    res.clearCookie('railway_refresh', { path: '/api/auth' });
    return { message: 'Logged out.' };
  }
}
