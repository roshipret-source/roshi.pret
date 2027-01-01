import React from 'react';
import { useStore } from '../../context/StoreContext';
import { Heart, ShoppingBag, Trash2, ArrowLeft } from 'lucide-react';

export const WishlistView: React.FC = () => {
  const { wishlist, products, toggleWishlist, addToCart, navigate } = useStore();

  const savedProducts = products.filter((p) => wishlist.includes(p.id));

  return (
    <div className="bg-[#FCFAF7] min-h-screen py-12 sm:py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="flex items-center justify-between pb-6 border-b border-[#211C1D]/10 mb-8">
          <div>
            <h1 className="font-serif text-3xl sm:text-4xl text-[#211C1D] font-medium tracking-tight">
              My Wishlist ({savedProducts.length})
            </h1>
            <p className="text-xs text-stone-500 mt-1 font-sans">
              Keep track of your favorite ready-made pieces.
            </p>
          </div>
          <button
            onClick={() => navigate('shop')}
            className="inline-flex items-center gap-1.5 text-xs text-[#B91C1C] hover:underline font-medium uppercase tracking-wider"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Continue Shopping</span>
          </button>
        </div>

        {savedProducts.length === 0 ? (
          <div className="text-center py-24 bg-white border border-[#211C1D]/10 p-8 max-w-lg mx-auto">
            <div className="w-14 h-14 rounded-full bg-[#F5EFE6] border border-[#C9AA72] flex items-center justify-center mx-auto mb-4 text-[#B91C1C]">
              <Heart className="w-6 h-6" />
            </div>
            <h2 className="font-serif text-2xl text-[#211C1D] font-medium mb-2">
              Your wishlist is empty
            </h2>
            <p className="text-xs text-stone-500 mb-6">
              Save garments you love as you browse and easily revisit them anytime.
            </p>
            <button
              onClick={() => navigate('shop')}
              className="px-8 py-3 bg-[#B91C1C] hover:bg-[#7F1D1D] text-white text-xs uppercase tracking-[0.16em] font-semibold transition-colors"
            >
              Explore Catalog
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6 sm:gap-8">
            {savedProducts.map((product) => {
              const hasSale = product.salePrice && product.salePrice < product.price;
              const currentPrice = hasSale ? product.salePrice! : product.price;

              return (
                <div
                  key={product.id}
                  className="bg-white border border-[#211C1D]/10 p-4 flex flex-col justify-between group shadow-2xs"
                >
                  <div>
                    {/* Image */}
                    <div
                      onClick={() => navigate('product-detail', product.id)}
                      className="relative aspect-[3/4] w-full overflow-hidden bg-[#F5EFE6] cursor-pointer mb-3"
                    >
                      <img
                        src={product.images[0]}
                        alt={product.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover object-top group-hover:scale-104 transition-transform duration-500"
                      />
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleWishlist(product.id);
                        }}
                        className="absolute top-2 right-2 w-8 h-8 bg-white/95 hover:bg-white text-[#B91C1C] rounded-full flex items-center justify-center shadow-md transition-all active:scale-90 hover:scale-105 cursor-pointer ring-1 ring-black/5"
                        title="Remove from wishlist"
                        aria-label="Remove from wishlist"
                      >
                        <Heart className="w-4 h-4 fill-[#B91C1C] text-[#B91C1C]" />
                      </button>
                    </div>

                    {/* Metadata */}
                    <span className="text-[10px] text-stone-400 uppercase tracking-wider block mb-1">
                      {product.category} · {product.collection}
                    </span>
                    <h3
                      onClick={() => navigate('product-detail', product.id)}
                      className="text-xs sm:text-sm font-medium text-[#211C1D] line-clamp-1 hover:text-[#B91C1C] cursor-pointer transition-colors"
                    >
                      {product.name}
                    </h3>

                    <div className="mt-2 flex items-baseline gap-2">
                      <span className="font-mono text-xs sm:text-sm font-semibold text-[#211C1D] tabular-nums">
                        PKR {currentPrice.toLocaleString()}
                      </span>
                      {hasSale && (
                        <span className="font-mono text-[11px] text-stone-400 line-through tabular-nums">
                          PKR {product.price.toLocaleString()}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="mt-4 pt-3 border-t border-stone-100 flex gap-2">
                    <button
                      onClick={() => {
                        const isHairCare = product.category === 'herbal-oil';
                        if (isHairCare && (product.sizes || []).length > 1) {
                          navigate('product-detail', product.id);
                          return;
                        }
                        addToCart(product, product.sizes[0] || 'Standard', product.colors[0]?.name || 'Standard', 1);
                      }}
                      className="flex-1 py-2 px-2 bg-[#B91C1C] hover:bg-[#7F1D1D] text-white text-[11px] uppercase tracking-wider font-semibold flex items-center justify-center gap-1 transition-colors"
                    >
                      <ShoppingBag className="w-3.5 h-3.5 text-[#C9AA72]" />
                      <span>{product.category === 'herbal-oil' && (product.sizes || []).length > 1 ? 'Select Size' : 'Move to Bag'}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

      </div>
    </div>
  );
};
