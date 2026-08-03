import { FormularioEsqueciSenha } from "@/components/auth/FormularioEsqueciSenha";
import { Moldura } from "@/components/auth/Moldura";

export default function EsqueciSenha() {
  return (
    <Moldura titulo="Esqueci minha senha" subtitulo="Vamos te mandar um código por e-mail.">
      <FormularioEsqueciSenha />
    </Moldura>
  );
}
