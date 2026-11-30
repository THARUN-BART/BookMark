import { prisma } from "../../config/db";
import type { CreateFolderDto, UpdateFolderDto } from "./folder.dto";

class FolderRepository {
  async createFolder(userId: string, data: CreateFolderDto) {
    return prisma.folder.create({
      data: {
        name: data.name,
        userId,
      },
      include: {
        _count: {
          select: { bookmarks: true },
        },
      },
    });
  }

  async findByUserId(userId: string) {
    return prisma.folder.findMany({
      where: { userId },
      include: {
        _count: {
          select: { bookmarks: true },
        },
      },
      orderBy: { name: "asc" },
    });
  }

  async findById(id: string, userId: string) {
    return prisma.folder.findFirst({
      where: { id, userId },
      include: {
        _count: {
          select: { bookmarks: true },
        },
      },
    });
  }

  async findByName(userId: string, name: string) {
    return prisma.folder.findUnique({
      where: {
        userId_name: { userId, name },
      },
    });
  }

  async updateFolder(id: string, userId: string, data: UpdateFolderDto) {
    return prisma.folder.updateMany({
      where: { id, userId },
      data: { name: data.name },
    });
  }

  async deleteFolder(id: string, userId: string) {
    return prisma.folder.deleteMany({
      where: { id, userId },
    });
  }

  // 🌐 SHARE ENTIRE FOLDER
  async shareFolder(id: string, userId: string, shareCode: string) {
    return prisma.folder.updateMany({
      where: { id, userId },
      data: { isPublic: true, shareCode },
    });
  }

  async unshareFolder(id: string, userId: string) {
    return prisma.folder.updateMany({
      where: { id, userId },
      data: { isPublic: false, shareCode: null },
    });
  }

  async findPublicByShareCode(shareCode: string) {
    return prisma.folder.findFirst({
      where: { shareCode, isPublic: true },
      select: {
        id: true,
        name: true,
        shareCode: true,
        createdAt: true,
        user: { select: { name: true } },
        bookmarks: {
          where: { deletedAt: null },
          select: {
            id: true,
            url: true,
            title: true,
            description: true,
            favicon: true,
            previewImage: true,
            createdAt: true,
            tags: { select: { id: true, name: true } },
          },
          orderBy: { createdAt: "desc" },
        },
      },
    });
  }
}

export const folderRepo = new FolderRepository();
