import { ForbiddenException, InternalServerErrorException, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { HttpCustomException } from '@gs/errors';
import { HttpExceptionFilter } from '../src/common/http-exception.filter';

function hostFor(exception: unknown) {
  const response = {
    setHeader: vi.fn(),
    status: vi.fn().mockReturnThis(),
    json: vi.fn()
  };
  const request = { header: vi.fn().mockReturnValue('synthetic-correlation') };
  const host = {
    switchToHttp: () => ({
      getResponse: () => response,
      getRequest: () => request
    })
  };

  new HttpExceptionFilter().catch(exception, host as never);
  return response;
}

describe('Portal-Divisas exception boundary', () => {
  it.each([
    [new UnauthorizedException(), 401, '401.Portal-Divisas.401'],
    [new ForbiddenException(), 403, '403.Portal-Divisas.403'],
    [new NotFoundException(), 404, '404.Portal-Divisas.404']
  ])('preserves HTTP %s and the corresponding contract code', (exception, status, code) => {
    const response = hostFor(exception);

    expect(response.status).toHaveBeenCalledWith(status);
    expect(response.json).toHaveBeenCalledWith(expect.objectContaining({ codigo: code }));
  });

  it('keeps translated validation details while exposing the public message', () => {
    const exception = new HttpCustomException(
      'Petición no válida.',
      '400',
      400,
      undefined,
      undefined,
      ['activo: must be a boolean', 'unexpected: property unexpected should not exist']
    );
    const response = hostFor(exception);

    expect(response.json).toHaveBeenCalledWith(expect.objectContaining({
      codigo: '400.Portal-Divisas.400',
      mensaje: 'Petición no válida.',
      detalles: ['activo: must be a boolean', 'unexpected: property unexpected should not exist']
    }));
  });

  it('sanitizes unhandled errors and does not expose implementation or secret details', () => {
    const response = hostFor(new InternalServerErrorException('database token secret'));

    expect(response.status).toHaveBeenCalledWith(500);
    expect(response.json).toHaveBeenCalledWith(expect.objectContaining({
      codigo: '500.Portal-Divisas.500',
      detalles: ['Error no controlado.']
    }));
  });
});
