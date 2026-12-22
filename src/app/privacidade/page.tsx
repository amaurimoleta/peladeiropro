import type { Metadata } from 'next'
import { LegalPage } from '@/components/shared/legal-page'

export const metadata: Metadata = { title: 'Política de privacidade · PeladeiroPro' }

export default function PrivacidadePage() {
  return (
    <LegalPage title="Privacidade" updated="22 de dezembro de 2026">
      <p>Esta política explica quais dados o PeladeiroPro trata, para quê e quais são os seus direitos, conforme a Lei Geral de Proteção de Dados (Lei 13.709/2018, LGPD).</p>

      <h2>1. Quais dados</h2>
      <ul>
        <li><b>Conta do administrador:</b> nome, e-mail, senha (guardada cifrada), telefone, apelido e foto, se você enviar.</li>
        <li><b>Dados do grupo:</b> nomes e telefones dos jogadores, foto ou avatar, mensalidades, avulsos, despesas, receitas e a chave PIX do grupo.</li>
        <li><b>Uso do app:</b> registros técnicos de acesso e o histórico de ações no grupo (por exemplo, quem lançou um pagamento).</li>
      </ul>

      <h2>2. Para quê</h2>
      <ul>
        <li>Prestar o serviço: organizar o caixa, gerar cobranças, placar, recibos e prestação de contas (execução de contrato).</li>
        <li>Cobrar a assinatura e dar suporte.</li>
        <li>Segurança e prevenção de fraude (legítimo interesse).</li>
      </ul>
      <p>Não vendemos dados nem usamos os dados dos grupos para publicidade.</p>

      <h2>3. O que fica público</h2>
      <p>Só o que o administrador decide compartilhar. Os links públicos mostram nomes dos jogadores, valores e situação de pagamento do grupo. <b>Telefones e fotos reais dos jogadores nunca aparecem nos links públicos</b>; no placar aparece só o avatar desenhado. O link de cada jogador mostra apenas a situação dele e o PIX do grupo.</p>

      <h2>4. Com quem compartilhamos</h2>
      <p>Com os fornecedores que mantêm o app funcionando, sob contrato e só para esse fim: <b>Supabase</b> (banco de dados, login e arquivos), <b>Vercel</b> (hospedagem do site) e <b>Stripe</b> (pagamento da assinatura). Os dados do cartão e da autorização do PIX Automático ficam só com a Stripe; o PeladeiroPro não os recebe nem guarda. Também atendemos ordens de autoridades quando a lei exigir.</p>

      <h2>5. Por quanto tempo</h2>
      <p>Enquanto a conta ou o grupo existir. Após pedido de exclusão, os dados são apagados, exceto o que a lei obrigar a guardar.</p>

      <h2>6. Segurança</h2>
      <p>Acesso por grupo com regras no próprio banco de dados, conexão cifrada (HTTPS), senhas cifradas e cópias de segurança. Cada administrador vê só os grupos em que está.</p>

      <h2>7. Seus direitos</h2>
      <p>Você e os jogadores cadastrados podem pedir confirmação do tratamento, acesso, correção, anonimização, portabilidade e exclusão dos dados, além de informações sobre compartilhamento (art. 18 da LGPD). Jogadores podem pedir ao administrador do grupo ou diretamente ao suporte.</p>

      <h2>8. Cookies</h2>
      <p>Usamos apenas os cookies necessários para manter você conectado e lembrar o tema escolhido. Não usamos cookies de publicidade.</p>

      <h2>9. Contato</h2>
      <p>Pedidos sobre seus dados podem ser feitos pelo canal de suporte informado na tela Assinatura do app.</p>
    </LegalPage>
  )
}
