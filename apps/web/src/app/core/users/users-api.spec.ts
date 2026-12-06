import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ApplicationRef, Injector, runInInjectionContext } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { RUNTIME_CONFIG } from '../config/runtime-config';
import { UsersApi } from './users-api';

const sarah = { userId: 'user-1', username: 'sarah', createdAt: '2026-12-06T12:00:00.000Z' };

describe('UsersApi', () => {
  let api: UsersApi;
  let backend: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        {
          provide: RUNTIME_CONFIG,
          useValue: {
            region: 'us-east-2',
            userPoolId: 'pool',
            userPoolClientId: 'client',
            apiUrl: 'https://api.example.com/',
          },
        },
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    api = TestBed.inject(UsersApi);
    backend = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    backend.verify();
  });

  it('registers the profile with PUT /users/me', async () => {
    const profile = api.registerProfile();

    const request = backend.expectOne('https://api.example.com/users/me');
    expect(request.request.method).toBe('PUT');
    request.flush(sarah);

    await expect(profile).resolves.toEqual(sarah);
  });

  it('rejects a response that does not match the contract', async () => {
    const profile = api.registerProfile();

    backend.expectOne('https://api.example.com/users/me').flush({ userId: 42 });

    await expect(profile).rejects.toThrow();
  });

  it('loads the directory', async () => {
    const directory = runInInjectionContext(TestBed.inject(Injector), () => api.directory());
    TestBed.tick();

    backend.expectOne('https://api.example.com/users').flush([sarah]);
    await TestBed.inject(ApplicationRef).whenStable();

    expect(directory.value()).toEqual([sarah]);
  });
});
