import Link from "next/link";
import { LegalPage, legalInfo } from "@/components/LegalPage";

export const metadata = { title: "Termos de Uso · Amser" };
export const dynamic = "force-dynamic";

export default function TermsPage() {
  const l = legalInfo();
  return (
    <LegalPage title="Termos de Uso" updated="16/11/2026">
      <p>
        Estes termos regulam o uso do Amser, plataforma de agendamento online que é um produto da{" "}
        <strong>{l.name}</strong>{l.cnpj && <> (CNPJ {l.cnpj})</>}. Nestes termos, &quot;Amser&quot; e &quot;nós&quot; se
        referem também a essa empresa. Ao criar uma conta, você declara que leu e concorda com estes termos e com a{" "}
        <Link href="/privacidade" className="underline">Política de Privacidade</Link>.
      </p>

      <h2>1. O serviço</h2>
      <p>
        O Amser oferece página de agendamento com a identidade da marca, agenda da equipe, cobrança de sinal via Pix,
        mensagens automáticas pelo WhatsApp e relatórios. Funcionalidades podem mudar para melhorar o serviço.
      </p>

      <h2>2. Conta</h2>
      <ul>
        <li>Você é responsável pelas informações cadastradas, pela sua senha e pelos acessos que conceder à sua equipe.</li>
        <li>Os serviços, preços e textos publicados na sua página são de sua responsabilidade. A página gerada por inteligência artificial só é publicada após a sua aprovação.</li>
        <li>Imagens enviadas devem ser suas ou ter autorização de uso.</li>
      </ul>

      <h2>3. Planos e pagamento</h2>
      <p>
        O Amser é cobrado por assinatura, sem comissão sobre os atendimentos. Faturas em atraso podem levar à suspensão da
        página de agendamento até a regularização. Você pode cancelar a qualquer momento; o acesso segue até o fim do período
        pago.
      </p>

      <h2>4. WhatsApp</h2>
      <ul>
        <li>As mensagens são enviadas pela API oficial do WhatsApp (Meta), a partir da conta do WhatsApp Business conectada pelo próprio negócio.</li>
        <li>A Meta cobra as mensagens diretamente do negócio, conforme a tabela dela, na forma de pagamento cadastrada na conta da Meta.</li>
        <li>O negócio deve cumprir a <a className="underline" href="https://business.whatsapp.com/policy" target="_blank" rel="noreferrer">Política Comercial do WhatsApp</a> e só enviar mensagens a clientes que autorizaram o contato. O Amser respeita pedidos de descadastro (&quot;SAIR&quot;).</li>
        <li>O Amser não se responsabiliza por indisponibilidade, bloqueios ou mudanças de preço feitas pela Meta.</li>
      </ul>

      <h2>5. Sinal via Pix</h2>
      <p>
        Quando ativado, o cliente final paga um sinal para confirmar o horário. As regras de reembolso, crédito e no-show são
        definidas pelo negócio e mostradas ao cliente antes do pagamento.
      </p>

      <h2>6. Suporte e acesso da equipe Amser</h2>
      <p>
        Para configurar a conta e prestar suporte, a equipe Amser pode acessar o painel do negócio. Todo acesso fica registrado
        e aparece para o dono em Configurações → Acessos da equipe Amser.
      </p>

      <h2>7. Uso proibido</h2>
      <p>
        É proibido usar o Amser para spam, conteúdo ilegal, fraude, tentativa de acesso a dados de outros negócios ou qualquer
        uso que viole a lei ou as políticas da Meta. Contas nessa situação podem ser suspensas.
      </p>

      <h2>8. Seus dados</h2>
      <p>
        Os dados dos seus clientes são seus. Você pode exportá-los a qualquer momento. Ao encerrar a conta, os dados são
        anonimizados ou excluídos conforme a <Link href="/privacidade#exclusao" className="underline">Política de Privacidade</Link>.
      </p>

      <h2>9. Responsabilidade</h2>
      <p>
        Trabalhamos para manter o serviço disponível e seguro, mas ele é fornecido como está. Na máxima extensão permitida
        por lei, a responsabilidade do Amser fica limitada ao valor pago nos últimos 12 meses.
      </p>

      <h2>10. Alterações e foro</h2>
      <p>
        Podemos atualizar estes termos, avisando no painel com antecedência razoável. Fica eleito o foro da sede da{" "}
        {l.name}, ressalvados os direitos do consumidor. Contato: <a className="underline" href={`mailto:${l.email}`}>{l.email}</a>.
      </p>
    </LegalPage>
  );
}
