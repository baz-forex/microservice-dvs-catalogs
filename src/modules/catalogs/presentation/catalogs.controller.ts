import {
  Body,
  Controller,
  Get,
  Inject,
  Put,
  Post,
  UseGuards,
  Headers,
  HttpCode,
  HttpStatus,
} from "@nestjs/common";
import {
  ApiHeader,
  ApiOperation,
  ApiResponse as ApiResponseDoc,
  ApiSecurity,
  ApiTags,
} from "@nestjs/swagger";
import { ListCatalogUseCase } from "../application/use-cases/list-catalog.use-case";
import { RegisterCurrencyUseCase } from "../application/use-cases/register-currency.use-case";
import { UpdateCurrencyUseCase } from "../application/use-cases/update-currency.use-case";
import { CorporateProxyGuard } from "../infrastructure/proxy.guard";
import type { CatalogKind } from "../domain/ports";
import { CreateCurrencyDto, UpdateCurrencyDto } from "./catalog.dto";
import {
  CatalogRequestEncryption,
  CatalogResponseEncryption,
} from "./catalog-crypto.dto";
import { UseCatalogEncryption } from "./catalog-encryption.decorator";
import { response, type ApiResponse } from "../../../common/response";
import { noResults } from "../../../common/errors";

@ApiTags("Catalogos")
@ApiHeader({
  name: "token",
  required: true,
  description: "Verified by the corporate proxy; never log its value",
})
@ApiHeader({
  name: "x-id-acceso",
  required: true,
  description: "Verified by the corporate proxy; never log its value",
})
@UseGuards(CorporateProxyGuard)
@Controller("api/catalogos")
export class CatalogsController {
  constructor(
    @Inject(ListCatalogUseCase)
    private readonly listCatalog: ListCatalogUseCase,
    @Inject(RegisterCurrencyUseCase)
    private readonly registerCurrency: RegisterCurrencyUseCase,
    @Inject(UpdateCurrencyUseCase)
    private readonly updateCurrency: UpdateCurrencyUseCase,
  ) {}

  private async list(kind: CatalogKind): Promise<ApiResponse> {
    const result = await this.listCatalog.execute(kind);
    if (result.empty) throw noResults();
    return response("OK", result.value);
  }

  @Get("paises")
  @UseCatalogEncryption(CatalogRequestEncryption, CatalogResponseEncryption)
  @ApiOperation({ summary: "Devuelve catalogo de Paises y Nacionalidades" })
  @ApiResponseDoc({ status: 200 })
  paises(): Promise<ApiResponse> {
    return this.list("paises");
  }
  @Get("estados")
  @UseCatalogEncryption(CatalogRequestEncryption, CatalogResponseEncryption)
  @ApiOperation({ summary: "Devuelve catalogo de Estados" })
  estados(): Promise<ApiResponse> {
    return this.list("estados");
  }
  @Get("divisas")
  @UseCatalogEncryption(CatalogRequestEncryption, CatalogResponseEncryption)
  @ApiOperation({ summary: "Devuelve catalogo de Divisas" })
  divisas(): Promise<ApiResponse> {
    return this.list("divisas");
  }
  @Get("identificaciones")
  @UseCatalogEncryption(CatalogRequestEncryption, CatalogResponseEncryption)
  @ApiOperation({ summary: "Devuelve catalogo de identificaciones" })
  identificaciones(): Promise<ApiResponse> {
    return this.list("identificaciones");
  }
  @Get("estatus-cotizacion")
  @UseCatalogEncryption(CatalogRequestEncryption, CatalogResponseEncryption)
  @ApiOperation({ summary: "Devuelve catalogo de estatus de cotizacion" })
  estatusCotizacion(): Promise<ApiResponse> {
    return this.list("estatusCotizacion");
  }
  @Get("TipoOperacion")
  @UseCatalogEncryption(CatalogRequestEncryption, CatalogResponseEncryption)
  @ApiOperation({ summary: "Devuelve catalogo de tipo de operacion" })
  tipoOperacion(): Promise<ApiResponse> {
    return this.list("tipoOperacion");
  }
  @Get("TipoCliente")
  @UseCatalogEncryption(CatalogRequestEncryption, CatalogResponseEncryption)
  @ApiOperation({ summary: "Devuelve catalogo de tipo cliente" })
  tipoCliente(): Promise<ApiResponse> {
    return this.list("tipoCliente");
  }
  @Get("campanias/PerfilCliente")
  @UseCatalogEncryption(CatalogRequestEncryption, CatalogResponseEncryption)
  @ApiOperation({ summary: "Devuelve perfil del cliente de campanias" })
  perfilCliente(): Promise<ApiResponse> {
    return this.list("perfilClienteCampanias");
  }
  @Get("campanias/TipoLimite")
  @UseCatalogEncryption(CatalogRequestEncryption, CatalogResponseEncryption)
  @ApiOperation({ summary: "Devuelve tipo limite de campanias" })
  tipoLimite(): Promise<ApiResponse> {
    return this.list("tipoLimiteCampanias");
  }
  @Get("campanias/TipoAcumulado")
  @UseCatalogEncryption(CatalogRequestEncryption, CatalogResponseEncryption)
  @ApiOperation({ summary: "Devuelve tipo acumulado de campanias" })
  tipoAcumulado(): Promise<ApiResponse> {
    return this.list("tipoAcumuladoCampanias");
  }
  @Get("campanias/Estatus")
  @UseCatalogEncryption(CatalogRequestEncryption, CatalogResponseEncryption)
  @ApiOperation({ summary: "Devuelve estatus de campanias" })
  estatusCampanias(): Promise<ApiResponse> {
    return this.list("estatusCampanias");
  }
  @Get("campanias/RangoEdades")
  @UseCatalogEncryption(CatalogRequestEncryption, CatalogResponseEncryption)
  @ApiOperation({ summary: "Devuelve rango de edades de campanias" })
  rangoEdades(): Promise<ApiResponse> {
    return this.list("rangoEdadesCampanias");
  }

  @Put("divisas")
  @UseCatalogEncryption(CatalogRequestEncryption, CatalogResponseEncryption)
  @ApiOperation({ summary: "Actualizar estatus de una Divisa" })
  async update(@Body() body: UpdateCurrencyDto): Promise<ApiResponse> {
    const result = await this.updateCurrency.execute(
      body.resolvedId(),
      body.activo,
    );
    if (result.empty) throw noResults();
    return response("OK");
  }

  @Post("divisas/registrar")
  @ApiOperation({ summary: "Registro de una Divisa" })
  @HttpCode(HttpStatus.CREATED)
  @ApiSecurity("x-id-acceso")
  @UseCatalogEncryption(CatalogRequestEncryption, CatalogResponseEncryption)
  async register(
    @Body() body: CreateCurrencyDto,
    @Headers("x-correlation-id") correlationId?: string,
  ): Promise<ApiResponse> {
    await this.registerCurrency.execute(
      body.resolvedId(),
      body.descripcion,
      correlationId ? { correlationId } : {},
      body.activo,
    );
    return response("OK");
  }
}
