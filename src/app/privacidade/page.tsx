import { LegalPage, legalInfo } from "@/components/LegalPage";

export const metadata = { title: "Política de Privacidade · Amser" };
export const dynamic = "force-dynamic";

export default function PrivacyPage() {
  const l = legalInfo();
  return (
    <LegalPage title="Política de Privacidade" updated="16/11/2026">
      <p>
        O Amser é uma plataforma de agendamento online para negócios de beleza (salões, barbearias, estúdios de unhas e
        sobrancelhas). Esta política explica quais dados pessoais tratamos, por que e quais são os seus direitos, conforme a
        Lei Geral de Proteção de Dados (Lei 13.709/2018, LGPD). O Amser é um produto da{" "}
        <strong>{l.name}</strong>{l.cnpj && <> (CNPJ {l.cnpj})</>}, responsável pela plataforma. Nesta
        política, &quot;Amser&quot; e &quot;nós&quot; se referem a ela.
      </p>

      <h2>1. Quem é responsável pelos dados</h2>
      <ul>
        <li>
          <strong>Dados dos negócios que assinam o Amser</strong> (donos e equipe): o Amser é o <strong>controlador</strong>.
        </li>
        <li>
          <strong>Dados dos clientes finais</strong> que agendam num negócio: o <strong>negócio</strong> é o controlador, e o Amser é o{" "}
          <strong>operador</strong>, tratando os dados apenas para prestar o serviço ao negócio. Pedidos sobre esses dados podem ser
          feitos ao negócio ou a nós, que encaminharemos.
        </li>
      </ul>

      <h2>2. Dados que tratamos</h2>
      <ul>
        <li><strong>Conta do negócio:</strong> nome, e-mail, telefone, senha (guardada com hash), dados da empresa e da unidade, plano e faturas.</li>
        <li><strong>Clientes finais:</strong> nome, telefone (WhatsApp), e-mail opcional, histórico de agendamentos, pagamentos de sinal, observações feitas pelo negócio e as autorizações de contato.</li>
        <li><strong>Marca e página:</strong> logo, fotos e textos enviados pelo negócio para gerar a página de agendamento.</li>
        <li><strong>WhatsApp:</strong> identificadores da conta do WhatsApp Business do negócio (ID do número, ID da conta, nome verificado), status de entrega das mensagens enviadas e respostas a botões e palavras de descadastro (como &quot;SAIR&quot;).</li>
        <li><strong>Dados técnicos:</strong> endereço IP, registros de acesso e de auditoria, cookie de sessão.</li>
      </ul>

      <h2>3. Para que usamos</h2>
      <ul>
        <li>Agendar, confirmar, lembrar, remarcar e cancelar atendimentos.</li>
        <li>Cobrar e conciliar o sinal via Pix, quando o negócio usa esse recurso.</li>
        <li>Enviar mensagens transacionais pelo WhatsApp em nome do negócio (confirmação, lembrete, aviso de pagamento, lista de espera), somente para clientes que autorizaram o contato.</li>
        <li>Gerar a página da marca com auxílio de inteligência artificial, a partir do material enviado pelo negócio. Nada é publicado sem aprovação do negócio.</li>
        <li>Segurança, prevenção a fraudes, suporte e cumprimento de obrigações legais.</li>
      </ul>
      <p>
        Bases legais (art. 7º da LGPD): execução de contrato, consentimento (mensagens de WhatsApp), legítimo interesse
        (segurança e melhoria do serviço) e cumprimento de obrigação legal.
      </p>

      <h2>4. Dados da plataforma Meta (WhatsApp)</h2>
      <p>
        Quando o negócio conecta o WhatsApp pelo cadastro integrado da Meta, recebemos um token de acesso e os identificadores
        da conta. O token fica <strong>criptografado</strong> no servidor e nunca é enviado ao navegador. Usamos esses dados
        apenas para enviar as mensagens do Amser, criar os modelos de mensagem e receber o status de entrega.
      </p>
      <p>
        Se o número continua no app WhatsApp Business (coexistência), a Meta pode enviar cópias de conversas e contatos do
        app. O Amser <strong>descarta</strong> esse conteúdo: não armazenamos as conversas do app nem a agenda de contatos.
        Não vendemos dados recebidos da Meta, não os usamos para publicidade e não os compartilhamos com terceiros além dos
        operadores listados abaixo.
      </p>

      <h2>5. Com quem compartilhamos</h2>
      <ul>
        <li><strong>Meta Platforms</strong> (WhatsApp Business Platform), para enviar mensagens em nome do negócio.</li>
        <li><strong>Provedor de pagamentos Pix</strong>, para gerar e confirmar cobranças de sinal.</li>
        <li><strong>Provedor de inteligência artificial</strong>, para gerar a página da marca, somente com o material do negócio (sem dados de clientes finais).</li>
        <li><strong>Hospedagem e armazenamento</strong> (servidores e backups).</li>
        <li>Autoridades, quando exigido por lei ou ordem judicial.</li>
      </ul>

      <h2>6. Por quanto tempo guardamos</h2>
      <p>
        Enquanto a conta do negócio estiver ativa e pelo prazo de retenção configurado por ele. Após o pedido de exclusão da
        conta, os dados são mantidos por até 30 dias (para permitir o cancelamento do pedido) e depois anonimizados ou
        excluídos, exceto o que a lei obrigar a guardar (por exemplo, registros fiscais e de acesso).
      </p>

      <h2>7. Segurança</h2>
      <p>
        Conexões criptografadas (HTTPS), credenciais de integração criptografadas, senhas com hash, isolamento de dados entre
        negócios, registro de auditoria de acessos (inclusive da equipe Amser) e backups diários.
      </p>

      <h2>8. Seus direitos</h2>
      <p>
        Você pode pedir confirmação de tratamento, acesso, correção, anonimização, portabilidade, exclusão, informação sobre
        compartilhamentos e revogação do consentimento (art. 18 da LGPD). Para parar de receber mensagens de WhatsApp de um
        negócio, responda <strong>SAIR</strong> a qualquer mensagem.
      </p>

      <h2 id="exclusao">9. Como pedir a exclusão dos seus dados</h2>
      <ul>
        <li><strong>Negócio (dono da conta):</strong> escreva do e-mail cadastrado na conta para <a className="underline" href={`mailto:${l.email}`}>{l.email}</a>.</li>
        <li><strong>Cliente final:</strong> peça ao negócio onde você agendou, ou escreva para <a className="underline" href={`mailto:${l.email}`}>{l.email}</a> informando o nome do negócio e o seu telefone. Os seus dados pessoais serão anonimizados em até 15 dias.</li>
        <li><strong>Quem conectou o WhatsApp pelo Facebook:</strong> remova o Amser em Facebook → Configurações → Integrações comerciais e escreva para o e-mail acima para apagarmos os identificadores e o token guardados.</li>
      </ul>

      <h2>10. Cookies</h2>
      <p>Usamos apenas o cookie necessário para manter a sessão de login. Não usamos cookies de publicidade.</p>

      <h2>11. Contato e alterações</h2>
      <p>
        Dúvidas e pedidos: <a className="underline" href={`mailto:${l.email}`}>{l.email}</a>. Podemos atualizar esta política;
        mudanças relevantes serão avisadas no painel.
      </p>
    </LegalPage>
  );
}
