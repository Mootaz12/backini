import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DatabasesController } from '@databases/controllers/databases.controller';
import { DatabaseEntry } from '@databases/entities/database-entry.entity';
import { DatabasesService } from '@databases/services/databases.service';

@Module({
  imports: [TypeOrmModule.forFeature([DatabaseEntry])],
  controllers: [DatabasesController],
  providers: [DatabasesService],
  exports: [DatabasesService],
})
export class DatabasesModule {}
