import { useAuth } from '@/auth/AuthContext';
import { PerfilTela } from '@/components/PerfilTela';
import { Carregando } from '@/components/ui';

export default function MeuPerfil() {
  const { usuario } = useAuth();
  return usuario ? <PerfilTela membroId={usuario.id} /> : <Carregando />;
}
