import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { AuthGateway } from '../auth/auth-gateway';
import { FakeAuthGateway } from '../auth/testing/fake-auth-gateway';
import { RUNTIME_CONFIG, type RuntimeConfig } from '../config/runtime-config';
import { authInterceptor } from './auth-interceptor';

const config: RuntimeConfig = {
  region: 'us-east-2',
  userPoolId: 'pool',
  userPoolClientId: 'client',
  apiUrl: 'https://api.example.com/',
};

describe('authInterceptor', () => {
  let gateway: FakeAuthGateway;
  let http: HttpClient;
  let backend: HttpTestingController;

  beforeEach(() => {
    gateway = new FakeAuthGateway();
    TestBed.configureTestingModule({
      providers: [
        { provide: AuthGateway, useValue: gateway },
        { provide: RUNTIME_CONFIG, useValue: config },
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpClient);
    backend = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    backend.verify();
  });

  async function send(url: string): Promise<string | null> {
    const response = firstValueFrom(http.get(url));
    await Promise.resolve();
    const request = backend.expectOne(url);
    const header = request.request.headers.get('Authorization');
    request.flush({});
    await response;
    return header;
  }

  it('sends the access token to the API', async () => {
    gateway.user = { userId: 'user-1', username: 'sarah' };

    expect(await send('https://api.example.com/users')).toBe('Bearer test-token');
  });

  it('never sends the token to another origin', async () => {
    gateway.user = { userId: 'user-1', username: 'sarah' };

    expect(await send('https://elsewhere.example.com/data')).toBeNull();
  });

  it('sends no token when signed out', async () => {
    expect(await send('https://api.example.com/users')).toBeNull();
  });
});
