import type { Metadata } from 'next';
import OrderDesk from '@/components/OrderDesk';

export const metadata: Metadata = { title: 'Order desk', robots: { index: false, follow: false } };

/** VBamboo's own page: opened from the link in each request email. Not linked anywhere on the site. */
export default function OrderDeskPage() {
  return (
    <div className="page-enter">
      <section className="container desk">
        <OrderDesk />
      </section>
    </div>
  );
}
