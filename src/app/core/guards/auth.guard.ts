import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

// Protege rutas: sin token -> redirige a /login
export const authGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (auth.isLoggedIn()) return true;

  if (auth.consumirCaducada()) {
    router.navigate(['/login'], { queryParams: { expirado: 1 } });
    return false;
  }

  router.navigate(['/login']);
  return false;
};
