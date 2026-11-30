ALTER TABLE "Folder" ADD COLUMN "isPublic" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "shareCode" TEXT;

CREATE UNIQUE INDEX "Folder_shareCode_key" ON "Folder"("shareCode");
