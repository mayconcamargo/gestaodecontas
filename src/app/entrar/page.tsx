import { FormularioAuth } from "@/components/auth/FormularioAuth";
import { Moldura } from "@/components/auth/Moldura";

export default function Entrar() {
  return (
    <Moldura titulo="Entrar" subtitulo="Use seu e-mail e senha para entrar.">
      <FormularioAuth modo="entrar" />
    </Moldura>
  );
}
