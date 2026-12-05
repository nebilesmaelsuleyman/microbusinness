import {
  Controller,
  Get,
  Patch,
  Body,
  Param,
  UseGuards,
  Post,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { UsersService } from './users.service';
import { UpdateUserDto } from './dto/update-user.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { CurrentUser, JwtPayload } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { uploadBuffer } from '../common/cloudinary';


@Controller('users')
@UseGuards(JwtAuthGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('me')
  getMe(@CurrentUser() payload: JwtPayload) {
    return this.usersService.findById(payload.sub);
  }

  @Patch('me')
  updateMe(@CurrentUser() payload: JwtPayload, @Body() updateUserDto: UpdateUserDto) {
    return this.usersService.update(payload.sub, updateUserDto);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.usersService.findById(id);
  }

  // Upload a profile photo from the device and set it on the user's profile.
  @Post('me/photo')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: 2 * 1024 * 1024 },
      fileFilter: (_req, file, cb) => {
        const ok = /^(image\/(png|jpe?g|webp|gif))$/.test(file.mimetype);
        cb(ok ? null : new BadRequestException('Only image files are allowed'), ok);
      },
    }),
  )
  async uploadProfilePhoto(@CurrentUser('sub') userId: string, @UploadedFile() file: Express.Multer.File) {
    if (!file) throw new BadRequestException('No file uploaded');
    const uploaded = await uploadBuffer(file.buffer, {
      folder: 'microbusiness/users',
      resource_type: 'image',
    });
    const photoUrl = uploaded.secure_url;
    return this.usersService.update(userId, { profilePhoto: photoUrl });
  }
}
