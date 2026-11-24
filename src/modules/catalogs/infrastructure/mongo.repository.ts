import { Inject, Injectable, OnModuleDestroy } from '@nestjs/common';
import { MongoClient, type Collection, type Document } from 'mongodb';
import type { AppConfig } from '../../../config/config';
import type { CatalogItem, CountryNationality, AgeRange, Currency, OperationContext } from '../domain/models';
import type { CatalogKind, CatalogRepository } from '../domain/ports';
import { mapCatalogDocument } from './catalog.mapper';
import { APP_CONFIG } from '../tokens';

const keyMap: Record<CatalogKind, string> = {
  paises: 'CATALOG_NATIONALITIES_COLLECTION', estados: 'CATALOG_STATES_COLLECTION', divisas: 'CATALOG_CURRENCIES_COLLECTION',
  identificaciones: 'CATALOG_IDENTIFICATIONS_COLLECTION', estatusCotizacion: 'CATALOG_QUOTE_STATUS_COLLECTION',
  tipoOperacion: 'CATALOG_OPERATION_TYPES_COLLECTION', tipoCliente: 'CATALOG_CLIENT_TYPES_COLLECTION',
  perfilClienteCampanias: 'CATALOG_CAMPAIGN_PROFILE_COLLECTION', tipoLimiteCampanias: 'CATALOG_CAMPAIGN_LIMIT_TYPE_COLLECTION',
  tipoAcumuladoCampanias: 'CATALOG_CAMPAIGN_ACCUMULATED_TYPE_COLLECTION', estatusCampanias: 'CATALOG_CAMPAIGN_STATUS_COLLECTION',
  rangoEdadesCampanias: 'CATALOG_CAMPAIGN_AGE_RANGE_COLLECTION'
};

@Injectable()
export class MongoCatalogRepository implements CatalogRepository, OnModuleDestroy {
  private readonly client: MongoClient;
  private readonly database;
  constructor(@Inject(APP_CONFIG) private readonly config: AppConfig) {
    if (!config.mongoUri || !config.catalogsDb) throw new Error('Mongo configuration is required for MongoCatalogRepository');
    this.client = new MongoClient(config.mongoUri);
    this.database = this.client.db(config.catalogsDb);
  }
  private collection(kind: CatalogKind): Collection<any> { return this.database.collection(this.config.collections[keyMap[kind]] as string); }
  async find(kind: CatalogKind): Promise<readonly (CatalogItem | CountryNationality | AgeRange)[]> {
    const collection = this.collection(kind);
    const filter: any = kind === 'divisas' ? { _id: { $ne: 'OLP' } } : kind === 'identificaciones' ? { id_cliente_amigo: { $exists: true } } : {};
    const sort: any = kind === 'paises' || kind === 'estados' ? { descripcion: 1 } : { _id: 1 };
    if (kind === 'identificaciones') return (await collection.aggregate([{ $match: filter }, { $project: { _id: '$id_cliente_amigo', descripcion: 1, activo: 1 } }, { $sort: { _id: -1 } }]).toArray()).map(document => mapCatalogDocument(document, kind));
    if (kind === 'estatusCotizacion') return (await collection.aggregate([{ $project: { _id: 0, descripcion: '$compra.estatus_banca', activo: { $literal: true } } }]).toArray()).map(document => mapCatalogDocument(document, kind));
    return (await collection.find(filter).sort(sort).toArray()).map(document => mapCatalogDocument(document, kind));
  }
  async findCurrency(id: string): Promise<Currency | undefined> {
    const document = await this.collection('divisas').findOne({ _id: id });
    return document ? { id, descripcion: String(document.descripcion), activo: Boolean(document.activo), limites: (document.limites || []) as Currency['limites'] } : undefined;
  }
  async updateCurrencyStatus(id: string, activo: boolean): Promise<boolean> {
    const result = await this.collection('divisas').updateOne({ _id: id }, { $set: { activo } });
    return result.matchedCount > 0;
  }
  async createCurrency(currency: Currency, _context: OperationContext): Promise<boolean> {
    try { await this.collection('divisas').insertOne({ _id: currency.id, descripcion: currency.descripcion, activo: false, limites: currency.limites }); return true; }
    catch (error) { if (error instanceof Error && 'code' in error && error.code === 11000) return false; throw error; }
  }
  async compensateCurrency(id: string, _context: OperationContext): Promise<boolean> { return (await this.collection('divisas').deleteOne({ _id: id })).deletedCount > 0; }
  async onModuleDestroy(): Promise<void> { await this.client.close(); }
}
