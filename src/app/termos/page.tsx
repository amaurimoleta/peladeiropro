import type { Metadata } from 'next'
import { LegalPage } from '@/components/shared/legal-page'

export const metadata: Metadata = { title: 'Termos de uso · PeladeiroPro' }

export default function TermosPage() {
  return (
    <LegalPage title="Termos de uso" updated="22 de dezembro de 2026">
      <p>Estes termos valem para quem cria conta e administra grupos no PeladeiroPro, o app de tesouraria de pelada. Ao criar a conta, você concorda com eles.</p>

      <h2>1. O serviço</h2>
      <p>O PeladeiroPro organiza mensalidades, avulsos, despesas, placar e prestação de contas de grupos de futebol amador. O app <b>não movimenta dinheiro</b>: os pagamentos entre jogadores e o grupo acontecem fora dele (por exemplo, por PIX), e o app só registra o que o administrador lança.</p>

      <h2>2. Conta e responsabilidade do administrador</h2>
      <ul>
        <li>Você é responsável pelo acesso à sua conta e pela senha.</li>
        <li>Você é responsável pelos dados que lança: nomes, telefones e valores dos jogadores. Só cadastre pessoas do seu grupo e com a ciência delas.</li>
        <li>Os links públicos (prestação de contas, placar e link do jogador) mostram o que estiver lançado. Você decide quando e com quem compartilhá-los.</li>
      </ul>

      <h2>3. Assinatura e teste grátis</h2>
      <ul>
        <li>Cada grupo novo começa com um período de teste grátis, sem cartão.</li>
        <li>Depois do teste, o uso de cada grupo depende de assinatura mensal ou anual, com os preços publicados na página inicial no momento da contratação.</li>
        <li>O pagamento pode ser automático, por <b>PIX Automático ou cartão</b>, processado pela Stripe: a assinatura renova sozinha a cada período até ser cancelada, e o cancelamento vale a partir da renovação seguinte. Também é possível pagar por PIX avulso; nesse caso a liberação acontece após a confirmação.</li>
        <li>Se a assinatura não for renovada, há alguns dias de carência; depois, o grupo fica <b>só para consulta</b>. Nenhum dado é apagado por falta de pagamento.</li>
        <li>Na contratação pela internet, você pode desistir em até 7 dias e receber o valor de volta (art. 49 do Código de Defesa do Consumidor). Depois disso, os valores pagos não são devolvidos de forma proporcional, salvo exigência legal.</li>
        <li>Preços podem mudar; a mudança vale a partir da renovação seguinte e é avisada com antecedência no app.</li>
      </ul>

      <h2>4. Uso proibido</h2>
      <ul>
        <li>Usar o app para cobrar de forma abusiva, constranger ou expor pessoas.</li>
        <li>Tentar acessar dados de grupos que não são seus ou burlar as regras de acesso.</li>
        <li>Cadastrar conteúdo ilegal ou dados de terceiros sem autorização.</li>
      </ul>
      <p>O descumprimento pode levar à suspensão da conta.</p>

      <h2>5. Disponibilidade</h2>
      <p>Trabalhamos para manter o app no ar e os dados com cópias de segurança, mas podem ocorrer interrupções para manutenção ou por falhas de fornecedores. O app não substitui a guarda dos comprovantes de pagamento pelo grupo.</p>

      <h2>6. Encerramento</h2>
      <p>Você pode parar de usar o app a qualquer momento. Para excluir sua conta e os dados de um grupo que você administra, peça pelo suporte informado na tela Assinatura.</p>

      <h2>7. Alterações e lei aplicável</h2>
      <p>Estes termos podem ser atualizados; a data no topo indica a versão vigente. Vale a lei brasileira.</p>
    </LegalPage>
  )
}
