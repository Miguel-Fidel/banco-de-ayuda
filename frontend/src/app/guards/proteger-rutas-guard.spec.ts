import { TestBed } from '@angular/core/testing';
import { CanActivateFn } from '@angular/router';
import { protegerRutasGuard } from './proteger-rutas-guard';

describe('protegerRutasGuard', () => {
  const executeGuard: CanActivateFn = (...guardParameters) =>
    TestBed.runInInjectionContext(() => protegerRutasGuard(...guardParameters));

  beforeEach(() => {
    TestBed.configureTestingModule({});
  });

  it('should be created', () => {
    expect(executeGuard).toBeTruthy();
  });
});
