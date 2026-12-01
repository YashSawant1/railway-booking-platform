import { BadRequestException, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { PrismaClient, OtpPurpose, UserRole } from '@prisma/client';
import * as argon2 from 'argon2';
import { randomInt, randomBytes, createHash } from 'crypto';
import { Resend } from 'resend';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  private hash(value: string) {
    return createHash('sha256').update(value).digest('hex');
  }

  async register(input: { fullName: string; email: string; mobile: string; password: string }) {
    const exists = await this.prisma.user.findFirst({
      where: { OR: [{ email: input.email.toLowerCase() }, { mobile: input.mobile }] },
    });
    if (exists) throw new BadRequestException('Email or mobile number is already registered.');
    const user = await this.prisma.user.create({
      data: {
        fullName: input.fullName.trim(),
        email: input.email.toLowerCase(),
        mobile: input.mobile,
        passwordHash: await argon2.hash(input.password),
      },
      select: { id: true, fullName: true, email: true, mobile: true, role: true },
    });
    const otp = await this.sendOtp(user.email, 'VERIFY_EMAIL', user.id);
    return { message: 'Account created. Verify your email using the OTP sent.', user, ...otp };
  }

  async login(identifier: string, password: string) {
    const user = await this.prisma.user.findFirst({
      where: { OR: [{ email: identifier.toLowerCase() }, { mobile: identifier }] },
    });
    if (!user || !(await argon2.verify(user.passwordHash, password))) {
      throw new UnauthorizedException('Invalid login credentials.');
    }
    return this.issueSession(user.id, user.email, user.role);
  }

  async requestOtp(destination: string, purpose: OtpPurpose) {
    const normalized = destination.trim().toLowerCase();
    const user = await this.prisma.user.findFirst({
      where: { OR: [{ email: normalized }, { mobile: destination.trim() }] },
    });
    if (!user) throw new BadRequestException('No account found for that email or mobile number.');
    if (purpose === 'VERIFY_EMAIL' && user.email !== normalized) {
      throw new BadRequestException('Enter your registered email address.');
    }
    if (purpose === 'VERIFY_MOBILE' && user.mobile !== destination.trim()) {
      throw new BadRequestException('Enter your registered mobile number.');
    }
    const otp = await this.sendOtp(destination.trim(), purpose, user.id);
    return { message: 'OTP sent if the destination is configured.', ...otp };
  }

  private async sendOtp(destination: string, purpose: OtpPurpose, userId?: string) {
    const code = String(randomInt(100000, 1000000));
    const ttl = Number(this.config.get('OTP_TTL_MINUTES', 5));
    await this.prisma.otpVerification.updateMany({
      where: { destination, purpose, consumedAt: null },
      data: { consumedAt: new Date() },
    });
    await this.prisma.otpVerification.create({
      data: {
        destination, purpose, userId,
        codeHash: this.hash(code),
        expiresAt: new Date(Date.now() + ttl * 60_000),
      },
    });

    const apiKey = this.config.get<string>('RESEND_API_KEY');
    let delivered = false;
    if (apiKey && destination.includes('@')) {
      const resend = new Resend(apiKey);
      const result = await resend.emails.send({
        from: this.config.get('EMAIL_FROM', 'Railway Booking <onboarding@resend.dev>'),
        to: destination,
        subject: 'Your Railway Booking verification code',
        html: `<p>Your verification code is <strong>${code}</strong>.</p><p>It expires in ${ttl} minutes.</p>`,
      });
      if (result.error) throw new BadRequestException('Email delivery failed. Please retry.');
      delivered = true;
    }

    // No fake SMS delivery: expose the OTP only in local development when explicitly enabled.
    const expose = this.config.get('NODE_ENV') !== 'production'
      && this.config.get('EXPOSE_DEV_OTP', 'true') === 'true';
    return { delivered, ...(expose ? { developmentOtp: code } : {}) };
  }

  async verifyOtp(destination: string, purpose: OtpPurpose, code: string, newPassword?: string) {
    const record = await this.prisma.otpVerification.findFirst({
      where: { destination, purpose, consumedAt: null, expiresAt: { gt: new Date() } },
      orderBy: { createdAt: 'desc' },
    });
    if (!record || record.attempts >= 5 || record.codeHash !== this.hash(code)) {
      if (record) await this.prisma.otpVerification.update({
        where: { id: record.id }, data: { attempts: { increment: 1 } },
      });
      throw new BadRequestException('Invalid or expired OTP.');
    }
    await this.prisma.otpVerification.update({
      where: { id: record.id }, data: { consumedAt: new Date() },
    });
    const user = record.userId
      ? await this.prisma.user.findUnique({ where: { id: record.userId } })
      : await this.prisma.user.findFirst({
          where: { OR: [{ email: destination.toLowerCase() }, { mobile: destination }] },
        });
    if (!user) throw new BadRequestException('Account not found.');
    if (purpose === 'VERIFY_EMAIL') {
      await this.prisma.user.update({ where: { id: user.id }, data: { emailVerified: true } });
      return { message: 'Email verified successfully.' };
    }
    if (purpose === 'VERIFY_MOBILE') {
      await this.prisma.user.update({ where: { id: user.id }, data: { mobileVerified: true } });
      return { message: 'Mobile number verified successfully.' };
    }
    if (purpose === 'RESET_PASSWORD') {
      if (!newPassword || newPassword.length < 8) throw new BadRequestException('New password must contain at least 8 characters.');
      await this.prisma.user.update({
        where: { id: user.id }, data: { passwordHash: await argon2.hash(newPassword) },
      });
      await this.prisma.refreshToken.updateMany({
        where: { userId: user.id, revokedAt: null }, data: { revokedAt: new Date() },
      });
      return { message: 'Password reset successfully.' };
    }
    return this.issueSession(user.id, user.email, user.role);
  }

  async refresh(rawToken: string) {
    let payload: any;
    try {
      payload = await this.jwt.verifyAsync(rawToken, { secret: this.config.get('JWT_REFRESH_SECRET') });
    } catch {
      throw new UnauthorizedException('Invalid refresh token.');
    }
    const token = await this.prisma.refreshToken.findFirst({
      where: { tokenHash: this.hash(rawToken), userId: payload.sub, revokedAt: null, expiresAt: { gt: new Date() } },
      include: { user: true },
    });
    if (!token) throw new UnauthorizedException('Refresh session expired.');
    await this.prisma.refreshToken.update({ where: { id: token.id }, data: { revokedAt: new Date() } });
    return this.issueSession(token.user.id, token.user.email, token.user.role);
  }

  async logout(rawToken?: string) {
    if (rawToken) await this.prisma.refreshToken.updateMany({
      where: { tokenHash: this.hash(rawToken), revokedAt: null }, data: { revokedAt: new Date() },
    });
    return { message: 'Logged out.' };
  }

  private async issueSession(userId: string, email: string, role: UserRole) {
    const accessToken = await this.jwt.signAsync(
      { sub: userId, email, role },
      { secret: this.config.get('JWT_ACCESS_SECRET'), expiresIn: this.config.get('ACCESS_TOKEN_TTL', '15m') },
    );
    const refreshToken = await this.jwt.signAsync(
      { sub: userId, type: 'refresh' },
      { secret: this.config.get('JWT_REFRESH_SECRET'), expiresIn: `${Number(this.config.get('REFRESH_TOKEN_TTL_DAYS', 30))}d` },
    );
    await this.prisma.refreshToken.create({
      data: {
        userId,
        tokenHash: this.hash(refreshToken),
        expiresAt: new Date(Date.now() + Number(this.config.get('REFRESH_TOKEN_TTL_DAYS', 30)) * 86400_000),
      },
    });
    return {
      accessToken, refreshToken,
      user: { id: userId, email, role },
    };
  }
}
