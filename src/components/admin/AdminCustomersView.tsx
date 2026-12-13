import React, { useState } from 'react';
import {
  Users,
  Mail,
  Phone,
  MapPin,
  Copy,
  Check,
  Search,
} from 'lucide-react';
import { Order, Subscriber } from '../../types';

interface AdminCustomersViewProps {
  orders: Order[];
  subscribers: (Subscriber | string)[];
}

export const AdminCustomersView: React.FC<AdminCustomersViewProps> = ({
  orders,
  subscribers,
}) => {
  const [activeTab, setActiveTab] = useState<'customers' | 'subscribers'>('customers');
  const [search, setSearch] = useState('');
  const [copied, setCopied] = useState(false);

  const subscriberEmails = subscribers.map((s) => (typeof s === 'string' ? s : s.email));

  // Group unique customers from orders by phone or email
  const customersMap = new Map<
    string,
    {
      name: string;
      email: string;
      phone: string;
      city: string;
      orderCount: number;
      totalSpent: number;
      lastOrderDate: string;
    }
  >();

  orders.forEach((o) => {
    const key = o.customer.phone || o.customer.email;
    if (!key) return;

    const existing = customersMap.get(key);
    if (existing) {
      existing.orderCount += 1;
      existing.totalSpent += o.total;
      if (new Date(o.createdAt) > new Date(existing.lastOrderDate)) {
        existing.lastOrderDate = o.createdAt;
      }
    } else {
      customersMap.set(key, {
        name: o.customer.fullName,
        email: o.customer.email,
        phone: o.customer.phone,
        city: o.customer.city,
        orderCount: 1,
        totalSpent: o.total,
        lastOrderDate: o.createdAt,
      });
    }
  });

  const customersList = Array.from(customersMap.values());

  const filteredCustomers = customersList.filter((c) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      c.name.toLowerCase().includes(q) ||
      c.phone.toLowerCase().includes(q) ||
      c.email.toLowerCase().includes(q) ||
      c.city.toLowerCase().includes(q)
    );
  });

  const handleCopySubscribers = () => {
    if (subscriberEmails.length === 0) return;
    navigator.clipboard.writeText(subscriberEmails.join(', '));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-150">
      {/* Header */}
      <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl font-bold text-stone-900">
            Customers & Subscribers
          </h2>
          <p className="text-xs sm:text-sm text-stone-500 font-sans">
            {customersList.length} unique customers · {subscribers.length} newsletter subscribers
          </p>
        </div>

        {/* Tab Toggle */}
        <div className="flex items-center gap-1.5 bg-stone-100 p-1 rounded-xl">
          <button
            onClick={() => setActiveTab('customers')}
            className={`py-2 px-4 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'customers'
                ? 'bg-[#B91C1C] text-white shadow-xs'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            Customers ({customersList.length})
          </button>
          <button
            onClick={() => setActiveTab('subscribers')}
            className={`py-2 px-4 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'subscribers'
                ? 'bg-[#B91C1C] text-white shadow-xs'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            Newsletter ({subscribers.length})
          </button>
        </div>
      </div>

      {activeTab === 'customers' ? (
        <div className="space-y-4">
          {/* Search */}
          <div className="bg-white p-3.5 rounded-xl border border-stone-200">
            <input
              type="text"
              placeholder="Search customer by name, phone, or city..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full px-3.5 py-2 bg-stone-50 border border-stone-200 rounded-lg text-xs sm:text-sm focus:outline-none focus:border-[#B91C1C]"
            />
          </div>

          {/* Customer Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredCustomers.length === 0 ? (
              <div className="col-span-full bg-white p-12 rounded-2xl border border-stone-200 text-center text-stone-500">
                <Users className="w-12 h-12 text-stone-300 mx-auto mb-2" />
                <p className="text-sm font-medium">No customers found.</p>
              </div>
            ) : (
              filteredCustomers.map((cust, idx) => (
                <div
                  key={idx}
                  className="bg-white rounded-2xl border border-stone-200 p-5 shadow-2xs hover:shadow-md transition-all space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="font-serif font-bold text-base text-stone-900 truncate">
                      {cust.name}
                    </h3>
                    <span className="text-[11px] font-bold px-2 py-0.5 bg-stone-100 text-stone-700 rounded-full font-mono">
                      {cust.orderCount} {cust.orderCount === 1 ? 'order' : 'orders'}
                    </span>
                  </div>

                  <div className="space-y-1.5 text-xs text-stone-600 font-sans">
                    <div className="flex items-center gap-2">
                      <Phone className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                      <span className="font-mono">{cust.phone}</span>
                    </div>

                    {cust.email && (
                      <div className="flex items-center gap-2 truncate">
                        <Mail className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                        <span className="truncate">{cust.email}</span>
                      </div>
                    )}

                    <div className="flex items-center gap-2">
                      <MapPin className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                      <span>{cust.city}</span>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-stone-100 flex items-center justify-between text-xs">
                    <div>
                      <span className="text-stone-500 block">Total Spent:</span>
                      <span className="font-mono font-bold text-[#B91C1C] text-sm">
                        PKR {cust.totalSpent.toLocaleString()}
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="text-stone-500 block">Loyalty Points:</span>
                      <span className="font-mono font-bold text-amber-700 text-xs bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded">
                        ★ {Math.floor(cust.totalSpent / 100)} pts
                      </span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      ) : (
        /* Subscribers List */
        <div className="bg-white rounded-2xl border border-stone-200 p-6 shadow-2xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-serif font-bold text-lg text-stone-900">
                Newsletter Subscribers
              </h3>
              <p className="text-xs text-stone-500">
                Customer emails collected from the website newsletter form
              </p>
            </div>

            <button
              onClick={handleCopySubscribers}
              disabled={subscribers.length === 0}
              className="py-2.5 px-4 bg-stone-900 hover:bg-[#B91C1C] text-white rounded-xl text-xs font-semibold flex items-center gap-2 transition-colors disabled:opacity-50"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? 'Copied to Clipboard!' : 'Copy All Emails'}</span>
            </button>
          </div>

          <div className="bg-stone-50 rounded-xl p-4 border border-stone-200 max-h-96 overflow-y-auto divide-y divide-stone-200/60">
            {subscriberEmails.length === 0 ? (
              <p className="text-xs text-stone-500 text-center py-4">
                No newsletter subscribers yet.
              </p>
            ) : (
              subscriberEmails.map((email, idx) => (
                <div key={idx} className="py-2 flex items-center justify-between text-xs font-mono text-stone-800">
                  <span>{email}</span>
                  <span className="text-[10px] text-stone-400 font-sans">Subscriber #{idx + 1}</span>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};
