import { Injectable } from '@angular/core';

export interface UsuarioSesion {
  id_usuario?: number;
  id_cliente?: number;
  nombre: string;
  telefono: string;
  correo: string;
  email?: string;
  direccion?: string;
  rol?: string;
}

interface UsuarioRegistradoLocal extends UsuarioSesion {
  password: string;
}

export interface RespuestaAuth {
  ok: boolean;
  mensaje: string;
  usuario?: UsuarioSesion;
}

@Injectable({
  providedIn: 'root'
})
export class UsuarioService {
  private readonly STORAGE_SESION_KEY = 'pipas_juarez_usuario';
  private readonly STORAGE_USUARIOS_KEY = 'pipas_juarez_usuarios_db';
  private readonly emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

  constructor() {}

  async registrarUsuario(
    nombre: string,
    telefono: string,
    correo: string,
    password: string
  ): Promise<RespuestaAuth> {
    const nombreLimpio = (nombre || '').trim();
    const telefonoLimpio = (telefono || '').trim();
    const correoLimpio = (correo || '').trim().toLowerCase();
    const passwordLimpia = (password || '').trim();

    if (!this.emailRegex.test(correoLimpio)) {
      return {
        ok: false,
        mensaje: 'El formato del correo electrónico no es válido.'
      };
    }

    const usuarios = this.obtenerUsuariosLocales();

    const existe = usuarios.some(
      (u) =>
        (u.correo || u.email)?.toLowerCase() === correoLimpio ||
        (telefonoLimpio !== '' && (u.telefono || '').trim() === telefonoLimpio)
    );
    if (existe) {
      return {
        ok: false,
        mensaje: 'Ya existe una cuenta registrada con este correo o teléfono.'
      };
    }

    const nuevoId = Date.now();
    const nuevoUsuario: UsuarioRegistradoLocal = {
      id_usuario: nuevoId,
      id_cliente: nuevoId,
      nombre: nombreLimpio,
      telefono: telefonoLimpio,
      correo: correoLimpio,
      email: correoLimpio,
      direccion: '',
      rol: 'cliente',
      password: passwordLimpia
    };

    usuarios.push(nuevoUsuario);
    localStorage.setItem(this.STORAGE_USUARIOS_KEY, JSON.stringify(usuarios));

    const { password: _, ...sesion } = nuevoUsuario;
    this.guardarUsuario(sesion);

    return {
      ok: true,
      mensaje: 'Cuenta creada correctamente.',
      usuario: sesion
    };
  }

  async iniciarSesion(identificador: string, password: string): Promise<RespuestaAuth> {
    const idLimpio = (identificador || '').trim().toLowerCase();
    const passwordLimpia = (password || '').trim();

    const usuarios = this.obtenerUsuariosLocales();
    const encontrado = usuarios.find(
      (u) =>
        ((u.correo || u.email)?.toLowerCase() === idLimpio ||
          (u.telefono || '').trim() === idLimpio) &&
        u.password === passwordLimpia
    );

    if (!encontrado) {
      return {
        ok: false,
        mensaje: 'Correo/teléfono o contraseña incorrectos.'
      };
    }

    const { password: _, ...sesion } = encontrado;
    this.guardarUsuario(sesion);

    return {
      ok: true,
      mensaje: 'Inicio de sesión exitoso.',
      usuario: sesion
    };
  }

  async actualizarPassword(
    correo: string,
    passwordActual: string,
    passwordNueva: string
  ): Promise<RespuestaAuth> {
    const correoLimpio = (correo || '').trim().toLowerCase();
    const usuarios = this.obtenerUsuariosLocales();
    const index = usuarios.findIndex((u) => (u.correo || u.email)?.toLowerCase() === correoLimpio);

    if (index === -1) {
      return { ok: false, mensaje: 'Usuario no encontrado.' };
    }

    if (usuarios[index].password !== passwordActual.trim()) {
      return { ok: false, mensaje: 'La contraseña actual es incorrecta.' };
    }

    usuarios[index].password = passwordNueva.trim();
    localStorage.setItem(this.STORAGE_USUARIOS_KEY, JSON.stringify(usuarios));

    return { ok: true, mensaje: 'Contraseña actualizada correctamente.' };
  }

  obtenerUsuario(): UsuarioSesion {
    return this.obtenerUsuarioActual() ?? {
      nombre: '',
      telefono: '',
      correo: '',
      email: '',
      direccion: '',
      rol: 'cliente'
    };
  }

  obtenerUsuarioActual(): UsuarioSesion | null {
    const raw = localStorage.getItem(this.STORAGE_SESION_KEY);
    if (!raw) return null;
    try {
      const data = JSON.parse(raw) as UsuarioSesion;
      const correoUnificado = data.correo || data.email || '';
      return {
        ...data,
        correo: correoUnificado,
        email: correoUnificado
      };
    } catch {
      return null;
    }
  }

  guardarUsuario(usuario: UsuarioSesion): void {
    const correoUnificado = (usuario.correo || usuario.email || '').trim().toLowerCase();
    const normalizado: UsuarioSesion = {
      ...usuario,
      correo: correoUnificado,
      email: correoUnificado
    };

    localStorage.setItem(this.STORAGE_SESION_KEY, JSON.stringify(normalizado));

    const usuarios = this.obtenerUsuariosLocales();
    const idx = usuarios.findIndex(
      (u) =>
        (usuario.id_usuario && u.id_usuario === usuario.id_usuario) ||
        (u.correo || u.email)?.toLowerCase() === correoUnificado
    );

    if (idx !== -1) {
      usuarios[idx] = {
        ...usuarios[idx],
        ...normalizado
      };
      localStorage.setItem(this.STORAGE_USUARIOS_KEY, JSON.stringify(usuarios));
    }
  }

  cerrarSesion(): void {
    localStorage.removeItem(this.STORAGE_SESION_KEY);
  }

  private obtenerUsuariosLocales(): UsuarioRegistradoLocal[] {
    const raw = localStorage.getItem(this.STORAGE_USUARIOS_KEY);
    if (!raw) return [];
    try {
      return JSON.parse(raw) as UsuarioRegistradoLocal[];
    } catch {
      return [];
    }
  }
}