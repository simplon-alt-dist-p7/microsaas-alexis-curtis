import { Body, Controller, Post } from '@nestjs/common';
import { AuthService } from './auth.service.js';
import { RegisterDto } from './register.dto.js';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  // 201 sans corps, que l'adresse soit nouvelle ou déjà inscrite
  @Post('register')
  register(@Body() registration: RegisterDto): Promise<void> {
    return this.authService.register(registration);
  }
}
