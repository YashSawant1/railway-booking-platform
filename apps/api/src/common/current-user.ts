import { createParamDecorator, ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';

export type SessionUser = { sub: string; email: string; role: 'USER'|'ADMIN' };

export const CurrentUser = createParamDecorator(async (_: unknown, ctx: ExecutionContext) => {
  const req = ctx.switchToHttp().getRequest();
  const header = req.headers.authorization as string | undefined;
  if (!header?.startsWith('Bearer ')) throw new UnauthorizedException('Bearer access token required.');
  const jwt = req.app.get(JwtService);
  const config = req.app.get(ConfigService);
  try {
    return await jwt.verifyAsync(header.slice(7), { secret: config.get('JWT_ACCESS_SECRET') }) as SessionUser;
  } catch {
    throw new UnauthorizedException('Access token invalid or expired.');
  }
});
