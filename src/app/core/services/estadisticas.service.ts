import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse } from '../models/api-response.model';
import { Estadisticas, SeleccionPeriodo } from '../models/estadisticas.model';

@Injectable({ providedIn: 'root' })
export class EstadisticasService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/estadisticas`;

  obtener(seleccion: SeleccionPeriodo): Observable<Estadisticas> {
    const params: Record<string, string | number> =
      'mes' in seleccion ? { mes: seleccion.mes } : { meses: seleccion.meses };
    return this.http
      .get<ApiResponse<Estadisticas>>(this.base, { params })
      .pipe(map((r) => r.data));
  }
}
