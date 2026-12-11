/**
 * Implementaciones en memoria de los repositorios (test doubles tipo "Fake").
 * Existen gracias al patrón Repository: los casos de uso no saben si hablan con Supabase o con esto.
 */
import type { ErrorEntrega, MiembroEquipo } from '@/modules/entregas/domain/entrega';
import type { EntregaRepository } from '@/modules/entregas/domain/entrega-repository';
import type { Evento } from '@/modules/eventos/domain/evento';
import type { DatosEvento } from '@/modules/eventos/domain/datos-evento';
import type { EventoRepository } from '@/modules/eventos/domain/evento-repository';
import type { NombreFase } from '@/modules/eventos/domain/fase';
import type {
  EntradaHistorial,
  HistorialRepository,
} from '@/modules/historial/domain/historial-repository';
import type { Carnet } from '@/modules/participantes/domain/carnet';
import type {
  ErrorVinculacionRepo,
  FilaImportable,
  ParticipanteRepository,
  VistaPreviaParticipante,
} from '@/modules/participantes/domain/participante-repository';
import type {
  Administrador,
  AdministradorRepository,
} from '@/modules/administradores/domain/administrador';
import type {
  ErrorGuardarRepo,
  GestionParticipantesRepository,
  ParticipanteAdmin,
} from '@/modules/participantes/domain/gestion-participantes';
import { err, ok, type Result } from '@/shared/domain/result';

/** Fábrica de eventos para tests: valores por defecto razonables + lo que el test quiera cambiar. */
export function eventoDePrueba(cambios: Partial<Evento> = {}): Evento {
  return {
    id: 'e1',
    nombre: 'Enero 2027',
    descripcion: null,
    fase: 'registro',
    fechaLimite: null,
    fechaLimitePdf: null,
    cerradoEn: null,
    ...cambios,
  };
}

export class EventoRepositoryEnMemoria implements EventoRepository {
  private siguienteId = 1;
  constructor(public eventos: Evento[] = []) {}

  async listar() {
    return [...this.eventos];
  }
  async obtener(id: string) {
    return this.eventos.find((e) => e.id === id) ?? null;
  }
  async listarAbiertosParaVincular() {
    return this.eventos.filter((e) => e.fase === 'registro' || e.fase === 'evaluacion');
  }
  async crear(datos: DatosEvento) {
    const evento: Evento = {
      id: `e${this.siguienteId++}`,
      fase: 'borrador',
      cerradoEn: null,
      ...datos,
    };
    this.eventos.push(evento);
    return evento;
  }
  async actualizarDatos(id: string, datos: DatosEvento) {
    this.eventos = this.eventos.map((e) => (e.id === id ? { ...e, ...datos } : e));
  }
  async actualizarFase(id: string, fase: NombreFase) {
    this.eventos = this.eventos.map((e) => (e.id === id ? { ...e, fase } : e));
  }
  async eliminar(id: string) {
    this.eventos = this.eventos.filter((e) => e.id !== id);
  }
}

export class HistorialEnMemoria implements HistorialRepository {
  entradas: EntradaHistorial[] = [];
  async registrar(entrada: EntradaHistorial) {
    this.entradas.push(entrada);
  }
}

interface ParticipanteFake {
  eventoId: string;
  carnet: string;
  nombre: string;
  grupo: number;
  userId: string | null;
}

export class ParticipanteRepositoryEnMemoria implements ParticipanteRepository {
  importados: { eventoId: string; filas: FilaImportable[] }[] = [];
  constructor(
    public participantes: ParticipanteFake[] = [],
    /** Usuario "logueado" en el fake, como haría auth.uid() en Supabase. */
    public usuarioActual = 'u-actual',
  ) {}

  async vistaPrevia(eventoId: string, carnet: Carnet): Promise<VistaPreviaParticipante | null> {
    const p = this.participantes.find((x) => x.eventoId === eventoId && x.carnet === carnet.valor);
    return p ? { nombre: p.nombre, grupo: p.grupo, yaVinculado: p.userId !== null } : null;
  }

  async vincular(eventoId: string, carnet: Carnet): Promise<Result<void, ErrorVinculacionRepo>> {
    const p = this.participantes.find((x) => x.eventoId === eventoId && x.carnet === carnet.valor);
    if (!p) return err('CARNET_NO_ENCONTRADO');
    if (p.userId === this.usuarioActual) return ok(undefined);
    if (p.userId !== null) return err('CARNET_YA_VINCULADO');
    const cuentaUsada = this.participantes.some(
      (x) => x.eventoId === eventoId && x.userId === this.usuarioActual,
    );
    if (cuentaUsada) return err('CUENTA_YA_VINCULADA');
    p.userId = this.usuarioActual;
    return ok(undefined);
  }

  async importar(eventoId: string, filas: FilaImportable[]): Promise<number> {
    this.importados.push({ eventoId, filas });
    return filas.length;
  }
}

export class AdministradoresEnMemoria implements AdministradorRepository {
  private siguienteId = 1;
  constructor(public lista: Administrador[] = []) {}

  async listar() {
    return [...this.lista];
  }
  async obtener(id: string) {
    return this.lista.find((a) => a.id === id) ?? null;
  }
  async agregar(datos: { correo: string; carnet: string }) {
    // Imita los UNIQUE de la tabla administradores.
    if (this.lista.some((a) => a.correo === datos.correo)) return err('CORREO_DUPLICADO' as const);
    if (this.lista.some((a) => a.carnet === datos.carnet)) return err('CARNET_DUPLICADO' as const);
    const admin: Administrador = {
      id: `adm${this.siguienteId++}`,
      nombre: null,
      ...datos,
      esDueno: false,
      agregadoEn: new Date(),
      vinculado: false,
    };
    this.lista.push(admin);
    return ok(admin);
  }
  async quitar(id: string) {
    this.lista = this.lista.filter((a) => a.id !== id);
  }
  async cambiarRolDueno(id: string, esDueno: boolean) {
    // Imita la regla de la RPC: nunca cero dueños.
    if (!esDueno && this.lista.filter((a) => a.esDueno && a.id !== id).length === 0) {
      return err('ULTIMO_DUENO' as const);
    }
    this.lista = this.lista.map((a) => (a.id === id ? { ...a, esDueno } : a));
    return ok(undefined);
  }
}

export class GestionParticipantesEnMemoria implements GestionParticipantesRepository {
  private siguienteId = 1;
  constructor(public lista: ParticipanteAdmin[] = []) {}

  async listar() {
    return [...this.lista];
  }
  async guardar(
    _eventoId: string,
    id: string | null,
    datos: FilaImportable,
  ): Promise<Result<string, ErrorGuardarRepo>> {
    // Imita UNIQUE (evento, carnet) y el trigger bloquear_cambio_grupo_con_envios.
    if (this.lista.some((p) => p.carnet === datos.carnet && p.id !== id))
      return err('CARNET_DUPLICADO');
    if (id === null) {
      const nuevo = {
        id: `nuevo${this.siguienteId++}`,
        ...datos,
        vinculado: false,
        esLider: false,
        tieneEnvios: false,
      };
      this.lista.push(nuevo);
      return ok(nuevo.id);
    }
    const actual = this.lista.find((p) => p.id === id);
    if (!actual) return err('NO_ENCONTRADO');
    if (actual.tieneEnvios && actual.grupo !== datos.grupo)
      return err('GRUPO_BLOQUEADO_POR_ENVIOS');
    this.lista = this.lista.map((p) => (p.id === id ? { ...p, ...datos } : p));
    return ok(id);
  }
  async eliminar(id: string) {
    this.lista = this.lista.filter((p) => p.id !== id);
  }
  async asignarLider(id: string) {
    const grupo = this.lista.find((p) => p.id === id)?.grupo;
    this.lista = this.lista.map((p) => (p.grupo === grupo ? { ...p, esLider: p.id === id } : p));
  }
}

/** Entregas en memoria (NUEVO-09): bucket y base simulados con un Map. */
export class EntregaRepositoryEnMemoria implements EntregaRepository {
  equipoDePrueba: MiembroEquipo[] = [];
  archivos = new Map<string, Uint8Array>();
  borrados: string[] = [];
  vigente: string | null = null;
  errorAlRegistrar: ErrorEntrega | null = null;
  errorAlReclamar: ErrorEntrega | null = null;

  async equipo() {
    return this.equipoDePrueba;
  }
  async versiones() {
    return [];
  }
  async anterioresAdmin() {
    return [];
  }
  async listarAdmin() {
    return [];
  }
  async reclamarLiderazgo(): Promise<Result<void, ErrorEntrega>> {
    return this.errorAlReclamar ? err(this.errorAlReclamar) : ok(undefined);
  }
  async cederLiderazgo(): Promise<Result<void, ErrorEntrega>> {
    return ok(undefined);
  }
  async crearPermisoSubida(): Promise<Result<{ token: string }, ErrorEntrega>> {
    return ok({ token: 'token-de-prueba' });
  }
  async leerArchivo(ruta: string) {
    return this.archivos.get(ruta) ?? null;
  }
  async registrar(_eventoId: string, ruta: string): Promise<Result<string | null, ErrorEntrega>> {
    if (this.errorAlRegistrar) return err(this.errorAlRegistrar);
    const anterior = this.vigente;
    this.vigente = ruta;
    return ok(anterior);
  }
  async borrarArchivo(ruta: string) {
    this.borrados.push(ruta);
    this.archivos.delete(ruta);
  }
  async urlDescarga() {
    return null;
  }
}
