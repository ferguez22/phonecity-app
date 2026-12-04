import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse } from '../models/api-response.model';

export type Rol = 'empleado' | 'admin' | 'maestro';

interface LoginResponse {
  token: string;
  usuario: {
    id: number;
    nombre_usuario: string;
    nombre: string;
    iniciales: string;
    rol: Rol;
    tienda_id: number;
  };
}

interface DatosSesion {
  nombre: string | null;
  iniciales: string | null;
  rol: string | null;
}

const TOKEN_KEY = 'phonecity_token';

const NIVEL_ROL: Record<Rol, number> = { empleado: 1, admin: 2, maestro: 3 };

function texto(valor: unknown): string | null {
  return typeof valor === 'string' && valor.trim() !== '' ? valor : null;
}

function payloadDe(token: string | null): DatosSesion | null {
  if (!token) return null;
  try {
    const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const binario = atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, '='));
    const json = new TextDecoder().decode(Uint8Array.from(binario, (c) => c.charCodeAt(0)));
    const payload = JSON.parse(json);
    return { nombre: texto(payload.nombre), iniciales: texto(payload.iniciales), rol: texto(payload.rol) };
  } catch {
    return null;
  }
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);

  // signal con el token; se inicializa desde localStorage al arrancar
  private readonly token = signal<string | null>(localStorage.getItem(TOKEN_KEY));
  private readonly sesion = computed(() => payloadDe(this.token()));
  private caducada = false;

  readonly isLoggedIn = computed(() => this.token() !== null);
  readonly nombre = computed(() => this.sesion()?.nombre ?? null);
  readonly iniciales = computed(() => this.sesion()?.iniciales ?? null);
  readonly esAdmin = computed(() => this.tieneRol('admin'));
  readonly esMaestro = computed(() => this.tieneRol('maestro'));

  constructor() {
    if (this.token() && !this.iniciales()) {
      this.logout();
      this.caducada = true;
    }
  }

  tieneRol(minimo: Rol): boolean {
    const rol = this.sesion()?.rol;
    const nivel = rol && rol in NIVEL_ROL ? NIVEL_ROL[rol as Rol] : 0;
    return nivel >= NIVEL_ROL[minimo];
  }

  consumirCaducada(): boolean {
    const valor = this.caducada;
    this.caducada = false;
    return valor;
  }

  login(nombreUsuario: string, password: string): Observable<LoginResponse> {
    return this.http
      .post<ApiResponse<LoginResponse>>(`${environment.apiUrl}/auth/login`, {
        nombre_usuario: nombreUsuario,
        password,
      })
      .pipe(
        map((res) => res.data),
        tap((data) => {
          localStorage.setItem(TOKEN_KEY, data.token);
          this.token.set(data.token);
          this.caducada = false;
        }),
      );
  }

  logout(): void {
    localStorage.removeItem(TOKEN_KEY);
    this.token.set(null);
  }

  getToken(): string | null {
    return this.token();
  }
}
