import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { authInterceptor } from '../api/auth-interceptor';
import { AuthGateway } from '../auth/auth-gateway';
import { FakeAuthGateway } from '../auth/testing/fake-auth-gateway';
import { RUNTIME_CONFIG } from '../config/runtime-config';
import { TEST_RUNTIME_CONFIG } from '../config/testing/test-runtime-config';
import { UploadsApi } from './uploads-api';

const KEY = 'media/me/0b9e7d4c-3f1a-4c55-9b7e-2d6f1a8c9e01.jpg';

describe('UploadsApi', () => {
  it('gets a signed slot, then posts the photo straight to S3 without the access token', async () => {
    const gateway = new FakeAuthGateway();
    gateway.user = { userId: 'me', username: 'sarah' };
    TestBed.configureTestingModule({
      providers: [
        { provide: AuthGateway, useValue: gateway },
        { provide: RUNTIME_CONFIG, useValue: TEST_RUNTIME_CONFIG },
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    const backend = TestBed.inject(HttpTestingController);

    const key = TestBed.inject(UploadsApi).upload(new Blob(['photo']), 'image/jpeg');
    await Promise.resolve();

    const slotRequest = backend.expectOne('https://api.example.com/uploads');
    expect(slotRequest.request.body).toEqual({ contentType: 'image/jpeg' });
    slotRequest.flush({
      url: 'https://media.s3.amazonaws.com/',
      fields: { key: KEY, Policy: 'policy' },
      key: KEY,
    });
    await new Promise((resolve) => setTimeout(resolve));

    const upload = backend.expectOne('https://media.s3.amazonaws.com/');
    const form = upload.request.body as FormData;
    expect(upload.request.headers.has('Authorization')).toBe(false);
    expect(form.get('key')).toBe(KEY);
    expect([...form.keys()].at(-1)).toBe('file');
    upload.flush(null, { status: 204, statusText: 'No Content' });

    await expect(key).resolves.toBe(KEY);
    backend.verify();
  });
});
