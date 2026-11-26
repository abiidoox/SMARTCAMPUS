import { HttpErrorResponse } from '@angular/common/http';

import { ApiError } from './api-error';

describe('ApiError', () => {
  it('returns an existing ApiError unchanged', () => {
    const error = new ApiError(409, 'protected', 'Protected object');
    expect(ApiError.from(error)).toBe(error);
  });

  it('parses the API error envelope', () => {
    const error = ApiError.from(
      new HttpErrorResponse({
        status: 400,
        error: {
          error: {
            code: 'validation_error',
            message: 'Please correct the highlighted fields.',
            details: { code: ['This field is required.'], name: ['Too long.'] },
          },
        },
      }),
    );

    expect(error.status).toBe(400);
    expect(error.code).toBe('validation_error');
    expect(error.message).toBe('Please correct the highlighted fields.');
    expect(error.fieldMessages).toEqual({
      code: 'This field is required.',
      name: 'Too long.',
    });
  });

  it('uses a friendly default when no envelope is present', () => {
    const error = ApiError.from(new HttpErrorResponse({ status: 403 }));
    expect(error.code).toBe('http_error');
    expect(error.message).toBe('You do not have permission to perform this action.');
  });

  it('maps network failures', () => {
    const error = ApiError.from(new HttpErrorResponse({ status: 0 }));
    expect(error.code).toBe('network_error');
    expect(error.message).toContain('Unable to reach the server');
  });

  it('extracts non-field errors without treating them as field errors', () => {
    const error = new ApiError(400, 'validation_error', 'Invalid request.', {
      non_field_errors: ['Rule overlaps an existing rule.'],
      name: ['Required.'],
    });

    expect(error.fieldMessages).toEqual({ name: 'Required.' });
    expect(error.nonFieldMessage).toBe('Rule overlaps an existing rule.');
  });
});
