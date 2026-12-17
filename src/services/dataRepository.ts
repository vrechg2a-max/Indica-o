import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  orderBy,
  query,
  setDoc,
} from 'firebase/firestore';
import {
  deleteObject,
  getDownloadURL,
  ref,
  uploadBytes,
} from 'firebase/storage';
import { INITIAL_INDICACOES, INITIAL_VEREADORES } from '../data/mockData';
import type {
  CategoriaFoto,
  EvidenciaFoto,
  Indicacao,
  PersistenceDriver,
  Vereador,
} from '../types/indicacao';
import { getFirebaseClients, isFirebaseConfigured } from './firebaseConfig';

const STORAGE_KEY_INDICACOES = 'sgi_legislativo_indicacoes_v1';
const STORAGE_KEY_VEREADORES = 'sgi_legislativo_vereadores_v1';

export interface IndicacoesRepository {
  readonly driver: PersistenceDriver;
  listIndicacoes(): Promise<Indicacao[]>;
  saveIndicacao(indicacao: Indicacao): Promise<Indicacao>;
  deleteIndicacao(id: string): Promise<void>;
  listVereadores(): Promise<Vereador[]>;
  saveVereador(vereador: Vereador): Promise<Vereador>;
  deleteVereador(id: string): Promise<void>;
  uploadEvidencia(
    file: File,
    indicacaoId: string,
    categoria: CategoriaFoto,
    legenda?: string
  ): Promise<EvidenciaFoto>;
  deleteEvidencia(foto: EvidenciaFoto): Promise<void>;
  resetDemoData?(): Promise<{ indicacoes: Indicacao[]; vereadores: Vereador[] }>;
}

/**
 * Redimensiona e comprime imagens no navegador para evitar estouro de cota no LocalStorage
 * e otimizar uploads antes de enviar para o Firebase Storage.
 */
async function compressImageToDataUrl(file: File, maxDimension = 1280, quality = 0.78): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Falha ao ler o arquivo de imagem.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => resolve(String(reader.result));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          const ratio = Math.min(maxDimension / width, maxDimension / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

class LocalStorageRepository implements IndicacoesRepository {
  readonly driver: PersistenceDriver = 'local';

  private readStorage<T>(key: string, fallback: T): T {
    try {
      const raw = window.localStorage.getItem(key);
      if (!raw) {
        window.localStorage.setItem(key, JSON.stringify(fallback));
        return fallback;
      }
      return JSON.parse(raw) as T;
    } catch {
      return fallback;
    }
  }

  private writeStorage<T>(key: string, value: T): void {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch (err) {
      throw new Error(
        'Limite de armazenamento local atingido. Remova algumas imagens antigas ou conecte o Firebase Storage.'
      );
    }
  }

  async listIndicacoes(): Promise<Indicacao[]> {
    const items = this.readStorage<Indicacao[]>(STORAGE_KEY_INDICACOES, INITIAL_INDICACOES);
    return [...items].sort((a, b) => b.dataRecebimento.localeCompare(a.dataRecebimento));
  }

  async saveIndicacao(indicacao: Indicacao): Promise<Indicacao> {
    const items = await this.listIndicacoes();
    const index = items.findIndex((item) => item.id === indicacao.id);
    const updated: Indicacao = {
      ...indicacao,
      atualizadoEm: new Date().toISOString(),
    };
    if (index >= 0) {
      items[index] = updated;
    } else {
      items.unshift(updated);
    }
    this.writeStorage(STORAGE_KEY_INDICACOES, items);
    return updated;
  }

  async deleteIndicacao(id: string): Promise<void> {
    const items = await this.listIndicacoes();
    const filtered = items.filter((item) => item.id !== id);
    this.writeStorage(STORAGE_KEY_INDICACOES, filtered);
  }

  async listVereadores(): Promise<Vereador[]> {
    const items = this.readStorage<Vereador[]>(STORAGE_KEY_VEREADORES, INITIAL_VEREADORES);
    return [...items].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  }

  async saveVereador(vereador: Vereador): Promise<Vereador> {
    const items = await this.listVereadores();
    const index = items.findIndex((item) => item.id === vereador.id);
    if (index >= 0) {
      items[index] = vereador;
    } else {
      items.push(vereador);
    }
    this.writeStorage(STORAGE_KEY_VEREADORES, items);
    return vereador;
  }

  async deleteVereador(id: string): Promise<void> {
    const items = await this.listVereadores();
    const filtered = items.filter((item) => item.id !== id);
    this.writeStorage(STORAGE_KEY_VEREADORES, filtered);
  }

  async uploadEvidencia(
    file: File,
    _indicacaoId: string,
    categoria: CategoriaFoto,
    legenda?: string
  ): Promise<EvidenciaFoto> {
    const dataUrl = await compressImageToDataUrl(file);
    return {
      id: `foto-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      url: dataUrl,
      nomeArquivo: file.name,
      legenda: legenda?.trim() || file.name.replace(/\.[^/.]+$/, ''),
      categoria,
      adicionadaEm: new Date().toISOString(),
    };
  }

  async deleteEvidencia(_foto: EvidenciaFoto): Promise<void> {
    // Em modo LocalStorage a imagem é removida ao salvar o registro atualizado.
  }

  async resetDemoData(): Promise<{ indicacoes: Indicacao[]; vereadores: Vereador[] }> {
    this.writeStorage(STORAGE_KEY_INDICACOES, INITIAL_INDICACOES);
    this.writeStorage(STORAGE_KEY_VEREADORES, INITIAL_VEREADORES);
    return {
      indicacoes: [...INITIAL_INDICACOES],
      vereadores: [...INITIAL_VEREADORES],
    };
  }
}

class FirebaseRepository implements IndicacoesRepository {
  readonly driver: PersistenceDriver = 'firebase';

  async listIndicacoes(): Promise<Indicacao[]> {
    const { db } = getFirebaseClients();
    const q = query(collection(db, 'indicacoes'), orderBy('dataRecebimento', 'desc'));
    const snapshot = await getDocs(q);
    return snapshot.docs.map((docSnap) => ({
      ...(docSnap.data() as Indicacao),
      id: docSnap.id,
    }));
  }

  async saveIndicacao(indicacao: Indicacao): Promise<Indicacao> {
    const { db } = getFirebaseClients();
    const payload: Indicacao = {
      ...indicacao,
      atualizadoEm: new Date().toISOString(),
    };
    await setDoc(doc(db, 'indicacoes', payload.id), payload, { merge: true });
    return payload;
  }

  async deleteIndicacao(id: string): Promise<void> {
    const { db } = getFirebaseClients();
    await deleteDoc(doc(db, 'indicacoes', id));
  }

  async listVereadores(): Promise<Vereador[]> {
    const { db } = getFirebaseClients();
    const q = query(collection(db, 'vereadores'), orderBy('nome', 'asc'));
    const snapshot = await getDocs(q);
    return snapshot.docs.map((docSnap) => ({
      ...(docSnap.data() as Vereador),
      id: docSnap.id,
    }));
  }

  async saveVereador(vereador: Vereador): Promise<Vereador> {
    const { db } = getFirebaseClients();
    await setDoc(doc(db, 'vereadores', vereador.id), vereador, { merge: true });
    return vereador;
  }

  async deleteVereador(id: string): Promise<void> {
    const { db } = getFirebaseClients();
    await deleteDoc(doc(db, 'vereadores', id));
  }

  async uploadEvidencia(
    file: File,
    indicacaoId: string,
    categoria: CategoriaFoto,
    legenda?: string
  ): Promise<EvidenciaFoto> {
    const { storage } = getFirebaseClients();
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const storagePath = `evidencias/${indicacaoId}/${categoria}/${Date.now()}_${safeName}`;
    const storageRef = ref(storage, storagePath);
    await uploadBytes(storageRef, file, { contentType: file.type });
    const downloadUrl = await getDownloadURL(storageRef);

    return {
      id: `foto-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      url: downloadUrl,
      nomeArquivo: file.name,
      legenda: legenda?.trim() || file.name.replace(/\.[^/.]+$/, ''),
      categoria,
      adicionadaEm: new Date().toISOString(),
      storagePath,
    };
  }

  async deleteEvidencia(foto: EvidenciaFoto): Promise<void> {
    if (!foto.storagePath) return;
    const { storage } = getFirebaseClients();
    try {
      await deleteObject(ref(storage, foto.storagePath));
    } catch {
      // Ignora caso o objeto já tenha sido removido manualmente no bucket.
    }
  }
}

export const dataRepository: IndicacoesRepository = isFirebaseConfigured()
  ? new FirebaseRepository()
  : new LocalStorageRepository();
