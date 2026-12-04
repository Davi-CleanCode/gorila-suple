/**
 * Página de retorno do Mercado Pago (/pedido?status=...).
 * Mostra o resultado e limpa o carrinho quando o pagamento foi aprovado ou ficou pendente (ex.: Pix gerado).
 */
import { clearCart } from '../shared/cart';

interface StatusCopy {
  readonly title: string;
  readonly body: string;
  readonly clear: boolean;
}

const COPY: Record<string, StatusCopy> = {
  aprovado: {
    title: 'Pedido confirmado.',
    body: 'Recebemos o seu pagamento. Vamos separar os produtos, conferir lote e validade e te chamar no WhatsApp para combinar a entrega.',
    clear: true,
  },
  pendente: {
    title: 'Pagamento em análise.',
    body: 'Se você escolheu Pix, conclua o pagamento no app do seu banco. Assim que o Mercado Pago confirmar, a gente te chama no WhatsApp.',
    clear: true,
  },
  recusado: {
    title: 'Pagamento não aprovado.',
    body: 'Nada foi cobrado. Seu carrinho continua salvo: você pode tentar de novo com outro cartão ou pagar no Pix.',
    clear: false,
  },
};

const status = new URLSearchParams(window.location.search).get('status') ?? '';
const copy = COPY[status] ?? COPY.recusado;
if (copy) {
  const title = document.getElementById('pedido-title');
  const body = document.getElementById('pedido-body');
  const back = document.getElementById('pedido-cta');
  if (title) title.textContent = copy.title;
  if (body) body.textContent = copy.body;
  if (back && !copy.clear) {
    back.textContent = 'Voltar ao carrinho';
    back.setAttribute('href', 'carrinho.html');
  }
  if (copy.clear) clearCart();
}
