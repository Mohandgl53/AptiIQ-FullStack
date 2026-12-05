import { prisma } from '../config/database.js';
import { Prisma, User } from '@prisma/client';

export class UserRepository {
  async findById(id: string): Promise<User | null> {
    return prisma.user.findUnique({ where: { id } });
  }

  async findByEmail(email: string): Promise<User | null> {
    return prisma.user.findUnique({ where: { email } });
  }

  async create(data: Prisma.UserCreateInput): Promise<User> {
    return prisma.user.create({ data });
  }

  async update(id: string, data: Prisma.UserUpdateInput): Promise<User> {
    return prisma.user.update({ where: { id }, data });
  }

  async updateWithVersion(
    id: string,
    version: number,
    data: Prisma.UserUpdateInput
  ): Promise<User> {
    return prisma.user.update({
      where: { id, version },
      data: { ...data, version: version + 1 },
    });
  }

  async incrementStreak(id: string): Promise<User> {
    const user = await this.findById(id);
    if (!user) throw new Error('User not found');

    return this.updateWithVersion(user.id, user.version, {
      currentStreak: user.currentStreak + 1,
      longestStreak: Math.max(user.longestStreak, user.currentStreak + 1),
      lastActiveDate: new Date(),
    });
  }

  async recordFailedLogin(email: string): Promise<void> {
    await prisma.user.update({
      where: { email },
      data: {
        failedLoginAttempts: { increment: 1 },
      },
    });
  }

  async lockAccount(email: string, durationMinutes: number): Promise<void> {
    const lockedUntil = new Date(Date.now() + durationMinutes * 60000);
    await prisma.user.update({
      where: { email },
      data: { lockedUntil },
    });
  }

  async resetFailedAttempts(id: string): Promise<void> {
    await prisma.user.update({
      where: { id },
      data: {
        failedLoginAttempts: 0,
        lockedUntil: null,
      },
    });
  }
}

export const userRepository = new UserRepository();
