import { FormularioAuth } from "@/components/auth/FormularioAuth";
import { Moldura } from "@/components/auth/Moldura";

export default function CriarConta() {
  return (
    <Moldura titulo="Criar conta" subtitulo="Suas categorias padrão já vêm prontas.">
      <FormularioAuth modo="criar" />
    </Moldura>
  );
}
