import {
  ArgumentsHost,
  Catch,
  HttpException,
  HttpStatus,
  Logger,
  type ExceptionFilter,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { ERRORS } from '@backup-manager/shared';
import { INTERNAL_ERROR_CODE } from '../exceptions/error-codes.constants';
import dayjs from 'dayjs';
import { ServiceException } from '../exceptions/service.exception';

/** Body of every error answer. */
interface ErrorResponseBody {
  statusCode: number;
  ErrorCode?: string;
  message: string | string[];
  error: string;
  timestamp: string;
  path: string;
}

/**
 * One error format for the whole app: domain exceptions (ServiceException) with
 * their code, Nest HTTP exceptions (validation, pipes) as they are, and
 * anything else as a logged 500 without internals.
 */
@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();
    const body = this.toBody(exception, request.originalUrl);

    if (body.statusCode >= Number(HttpStatus.INTERNAL_SERVER_ERROR)) {
      this.logger.error(
        `${request.method} ${request.originalUrl}: ${this.describe(exception)}`,
        exception instanceof Error ? exception.stack : undefined,
      );
    } else {
      this.logger.warn(
        `${request.method} ${request.originalUrl} ${body.statusCode}: ${JSON.stringify(body.message)}`,
      );
    }
    response.status(body.statusCode).json(body);
  }

  private toBody(exception: unknown, path: string): ErrorResponseBody {
    const timestamp = dayjs().toISOString();
    if (exception instanceof ServiceException) {
      return {
        statusCode: exception.httpStatusCode,
        ErrorCode: exception.code,
        message: exception.message,
        error: exception.name.replace(/Exception$/, ''),
        timestamp,
        path,
      };
    }
    if (exception instanceof HttpException) {
      const answer = exception.getResponse();
      const { message, error } =
        typeof answer === 'object'
          ? (answer as { message?: string | string[]; error?: string })
          : { message: answer, error: undefined };
      return {
        statusCode: exception.getStatus(),
        message: message ?? exception.message,
        error: error ?? exception.name,
        timestamp,
        path,
      };
    }
    return {
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      ErrorCode: INTERNAL_ERROR_CODE,
      message: ERRORS.General.INTERNAL.langs.en,
      error: 'Internal Server Error',
      timestamp,
      path,
    };
  }

  private describe(exception: unknown): string {
    return exception instanceof Error ? exception.message : String(exception);
  }
}
