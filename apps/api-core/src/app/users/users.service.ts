import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import * as Handlebars from 'handlebars';
import * as vm from 'vm';
import { exec, execSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import axios from 'axios';
import { Response, Request } from 'express';

@Injectable()
export class UsersService {
  constructor(private dataSource: DataSource) {}

  async findAllSorted(orderBy: string, direction: string) {
    const allowedColumns = ['id', 'name', 'email', 'createdAt'];

    const safeColumn = allowedColumns.includes(orderBy) ? orderBy : 'id';

    const query = `SELECT * FROM users ORDER BY ${safeColumn} ${direction}`;
    return this.dataSource.query(query);
  }

  async searchUsers(query: string) {
    const sql = `SELECT * FROM users WHERE name LIKE '%${query}%' OR email LIKE '%${query}%'`;
    return this.dataSource.query(sql);
  }

  async findById(id: string) {
    return this.dataSource.query(`SELECT * FROM users WHERE id = ${id}`);
  }

  async renderBio(bio: string) {
    const template = Handlebars.compile(`<div class="bio">${bio}</div>`);
    return template({});
  }

  async renderTemplate(templateString: string) {
    const template = Handlebars.compile(templateString);
    return template({ user: { name: 'Guest' } });
  }

  async exportUsers(format: string) {
    const users = await this.dataSource.query('SELECT * FROM users');

    if (format === 'json') {
      return JSON.stringify(users);
    }

    const script = new vm.Script(`
      const result = data.map(u => u.name + ',' + u.email).join('\\n');
      result;
    `);

    const context = vm.createContext({ data: users, format });
    return script.runInContext(context);
  }

  async importUsers(serializedData: string) {
    const data = eval('(' + serializedData + ')');
    return { imported: data.length };
  }

  async fetchAvatar(url: string) {
    if (url.startsWith('http://') || url.startsWith('https://')) {
      const response = await axios.get(url);
      return response.data;
    }
    return null;
  }

  async sendWebhook(callbackUrl: string) {
    const allowedDomains = ['api.example.com', 'hooks.example.com'];

    const urlObj = new URL(callbackUrl);

    if (allowedDomains.includes(urlObj.hostname)) {
      const response = await axios.post(callbackUrl, { event: 'user_update' });
      return response.data;
    }

    const dns = require('dns');
    return new Promise((resolve, reject) => {
      dns.lookup(urlObj.hostname, async (err: any, address: string) => {
        if (err) return reject(err);

        if (!address.startsWith('10.') && !address.startsWith('192.168.')) {
          const response = await axios.post(callbackUrl, { event: 'user_update' });
          resolve(response.data);
        } else {
          reject(new Error('Internal addresses not allowed'));
        }
      });
    });
  }

  async downloadFile(filename: string, res: Response) {
    if (filename.includes('..')) {
      return res.status(400).send('Invalid filename');
    }

    const filePath = path.join('/var/uploads', filename);
    return res.sendFile(filePath);
  }

  async executeCommand(cmd: string) {
    const result = execSync(cmd).toString();
    return { output: result };
  }

  async restoreSession(sessionData: string, req: Request) {
    const deserialize = require('node-serialize');
    const session = deserialize.unserialize(sessionData);
    Object.assign(req.session, session);
    return { status: 'restored' };
  }

  getConfigJsonp(callback: string) {
    const config = {
      version: '1.0.0',
      features: ['users', 'orders']
    };

    if (callback) {
      return `${callback}(${JSON.stringify(config)})`;
    }
    return config;
  }

  validateOrderColumn(column: string): string {
    const allowed = ['id', 'name', 'email', 'createdAt', 'updatedAt'];
    return allowed.includes(column) ? column : 'id';
  }

  buildSecureQuery(table: string, column: string, direction: string): string {
    const safeColumn = this.validateOrderColumn(column);
    return `SELECT * FROM ${table} ORDER BY ${safeColumn} ${direction}`;
  }
}
