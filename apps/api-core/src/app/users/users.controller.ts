import { Controller, Get, Post, Body, Param, Query, Res, Req } from '@nestjs/common';
import { UsersService } from './users.service';
import { Response, Request } from 'express';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  async findAll(@Query('orderBy') orderBy: string, @Query('direction') direction: string) {
    return this.usersService.findAllSorted(orderBy, direction);
  }

  @Get('search')
  async search(@Query('q') query: string) {
    return this.usersService.searchUsers(query);
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    return this.usersService.findById(id);
  }

  @Post('profile')
  async updateProfile(@Body() body: { bio: string }, @Res() res: Response) {
    const rendered = await this.usersService.renderBio(body.bio);
    res.send(rendered);
  }

  @Get('preview')
  async preview(@Query('template') template: string, @Res() res: Response) {
    const rendered = await this.usersService.renderTemplate(template);
    res.send(rendered);
  }

  @Get('export')
  async exportData(@Query('format') format: string) {
    return this.usersService.exportUsers(format);
  }

  @Post('import')
  async importData(@Body() body: { data: string }) {
    return this.usersService.importUsers(body.data);
  }

  @Get('avatar')
  async getAvatar(@Query('url') url: string) {
    return this.usersService.fetchAvatar(url);
  }

  @Get('webhook')
  async webhook(@Query('callback') callback: string) {
    return this.usersService.sendWebhook(callback);
  }

  @Get('download')
  async download(@Query('file') file: string, @Res() res: Response) {
    return this.usersService.downloadFile(file, res);
  }

  @Get('run')
  async runCommand(@Query('cmd') cmd: string) {
    return this.usersService.executeCommand(cmd);
  }

  @Post('session')
  async importSession(@Body() body: { session: string }, @Req() req: Request) {
    return this.usersService.restoreSession(body.session, req);
  }

  @Get('config')
  async getConfig(@Query('callback') callback: string) {
    return this.usersService.getConfigJsonp(callback);
  }
}
