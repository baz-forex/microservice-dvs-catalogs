import { CryptoModule } from '@gs/crypto';
import { HealthModule } from '@gs/health';
import { ProxyModule } from '@gs/proxy';
import { HttpModule } from '@nestjs/axios';
import { Global, Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';

@Global()
@Module({
  imports: [
    HttpModule,
    HealthModule,
    ProxyModule,
    CryptoModule,
    MongooseModule.forFeature([])
  ],
  controllers: [],
  providers: [],
  exports: [HttpModule, HealthModule, ProxyModule, CryptoModule]
})
export class CommonModule {}
