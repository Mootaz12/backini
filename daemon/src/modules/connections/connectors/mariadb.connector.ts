import { Injectable } from '@nestjs/common';
import { DatabaseEngine } from '@backini/shared';
import { MysqlFamilyConnector } from '@connections/connectors/mysql-family.connector';
import { ImageToolsService } from '@connections/services/image-tools.service';

@Injectable()
export class MariadbConnector extends MysqlFamilyConnector {
  constructor(tools: ImageToolsService) {
    super(DatabaseEngine.Mariadb, tools);
  }
}
