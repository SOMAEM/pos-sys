import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api from '../../api/axios.js';
import ErrorModal from '../../components/ErrorModal.jsx';
import ProductImage from '../../components/ProductImage.jsx';
import { formatDateTime, formatMoney } from '../../utils/format.js';
import { getErrorMessage } from '../../utils/errors.js';

const paymentStatusClass = {
  paid: 'badge-success',
  partial: 'badge-warning',
  unpaid: 'badge-error',
};

export default function SaleDetail() {
  const { id } = useParams();
  const [sale, setSale] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    const loadSale = async () => {
      setLoading(true);
      setError('');

      try {
        const response = await api.get(`/sales/${id}`);
        if (active) setSale(response.data.data.sale);
      } catch (err) {
        if (active) {
          setError(getErrorMessage(err, 'Could not load this sale.'));
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    loadSale();
    return () => {
      active = false;
    };
  }, [id]);

  return (
    <div>
      <div className="mb-6">
        <Link to="/sales" className="link link-primary text-sm">
          Back to sales
        </Link>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold">
            {sale ? `Sale ${sale.invoiceNumber}` : 'Sale details'}
          </h1>
          {sale && (
            <span
              className={`badge ${paymentStatusClass[sale.paymentStatus] || 'badge-ghost'}`}
            >
              {sale.paymentStatus}
            </span>
          )}
        </div>
      </div>

      <ErrorModal
        open={Boolean(error)}
        title="Could not load sale"
        message={error}
        onClose={() => setError('')}
      />

      {loading ? (
        <div className="flex justify-center py-12">
          <span className="loading loading-spinner loading-lg"></span>
        </div>
      ) : sale ? (
        <div className="space-y-6">
          <section className="grid gap-4 rounded-lg border border-base-300 bg-base-100 p-5 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <p className="text-sm text-base-content/60">Date</p>
              <p className="mt-1 font-medium">{formatDateTime(sale.createdAt)}</p>
            </div>
            <div>
              <p className="text-sm text-base-content/60">Cashier</p>
              <p className="mt-1 font-medium">{sale.user?.username || '-'}</p>
              {sale.user?.email && (
                <p className="text-sm text-base-content/60">{sale.user.email}</p>
              )}
            </div>
            <div>
              <p className="text-sm text-base-content/60">Customer</p>
              <p className="mt-1 font-medium">{sale.customer?.name || 'Walk-in'}</p>
            </div>
            <div>
              <p className="text-sm text-base-content/60">Phone</p>
              <p className="mt-1 font-medium">{sale.customer?.phone || '-'}</p>
            </div>
          </section>

          <section>
            <h2 className="mb-3 text-lg font-semibold">Items sold</h2>
            <div className="overflow-x-auto rounded-lg border border-base-300 bg-base-100">
              <table className="table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Code</th>
                    <th>Unit price</th>
                    <th>Quantity</th>
                    <th className="text-right">Subtotal</th>
                  </tr>
                </thead>
                <tbody>
                  {sale.items.map((item, index) => (
                    <tr key={`${item.product?._id || 'removed'}-${index}`}>
                      <td>
                        <div className="flex items-center gap-3">
                          {item.product && (
                            <ProductImage
                              src={item.product.imageUrl}
                              alt={item.product.name}
                              className="h-10 w-10 rounded-lg border border-base-300 object-cover"
                            />
                          )}
                          <span className="font-medium">
                            {item.product?.name || 'Product no longer available'}
                          </span>
                        </div>
                      </td>
                      <td className="text-base-content/70">{item.product?.code || '-'}</td>
                      <td>{formatMoney(item.unitPrice)}</td>
                      <td>{item.quantity}</td>
                      <td className="text-right">{formatMoney(item.totalPrice)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="ml-auto max-w-md rounded-lg border border-base-300 bg-base-100 p-5">
            <h2 className="mb-3 text-lg font-semibold">Payment summary</h2>
            <dl className="space-y-2">
              <div className="flex justify-between gap-4">
                <dt className="text-base-content/60">Total</dt>
                <dd className="font-semibold">{formatMoney(sale.totalCost)}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-base-content/60">Paid</dt>
                <dd>{formatMoney(sale.paidAmount)}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-base-content/60">Balance due</dt>
                <dd>{formatMoney(sale.dueAmount)}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-base-content/60">Change</dt>
                <dd>{formatMoney(sale.changeAmount)}</dd>
              </div>
            </dl>
          </section>
        </div>
      ) : (
        <div className="rounded-lg border border-dashed border-base-300 bg-base-100 p-8 text-center text-base-content/60">
          Sale details are unavailable.
        </div>
      )}
    </div>
  );
}
