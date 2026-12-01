import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class AccessTokenGuard implements CanActivate {
  constructor(private jwt: JwtService, private config: ConfigService) {}
  async canActivate(context: ExecutionContext) {
    const req = context.switchToHttp().getRequest();
    const header = req.headers.authorization;
    if (!header?.startsWith('Bearer ')) throw new UnauthorizedException('Bearer access token required.');
    try {
      req.user = await this.jwt.verifyAsync(header.slice(7), { secret: this.config.get('JWT_ACCESS_SECRET') });
      return true;
    } catch { throw new UnauthorizedException('Access token invalid or expired.'); }
  }
}
