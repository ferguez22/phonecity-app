import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, tap, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { ConexionService } from '../services/conexion.service';
import { AvisoService } from '../services/aviso.service';

const RUTA_LOGIN = '/auth/login';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const conexion = inject(ConexionService);
  const aviso = inject(AvisoService);
  const token = auth.getToken();

  if (token) {
    req = req.clone({
      setHeaders: { Authorization: `Bearer ${token}` },
    });
  }

  return next(req).pipe(
    tap((ev) => {
      if ((ev as { type?: number }).type === 4) conexion.marcarOk();
    }),
    catchError((err) => {
      const esLogin = req.url.includes(RUTA_LOGIN);
      if (err?.status === 401 && !esLogin) {
        auth.logout();
        router.navigate(['/login'], { queryParams: { expirado: 1 } });
      }
      if (err?.status === 403) {
        aviso.mostrar(err?.error?.error?.message ?? 'No tienes permiso para esta acción');
      }
      if (err?.status === 0) {
        conexion.marcarCaida();
      } else {
        conexion.marcarOk();
      }
      return throwError(() => err);
    }),
  );
};