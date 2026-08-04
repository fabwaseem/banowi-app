/**
 * Hand-written types for the slice of the Storefront API this app uses.
 *
 * These mirror the shapes selected in `queries.ts` — if you change a query,
 * change the matching type. Codegen would be the alternative, but the surface
 * here is small enough that a build step is not worth the friction.
 */

export type MoneyV2 = {
  amount: string;
  currencyCode: string;
};

export type ShopifyImage = {
  url: string;
  altText: string | null;
  width: number | null;
  height: number | null;
};

export type SelectedOption = {
  name: string;
  value: string;
};

export type ProductVariant = {
  id: string;
  title: string;
  availableForSale: boolean;
  quantityAvailable: number | null;
  price: MoneyV2;
  compareAtPrice: MoneyV2 | null;
  selectedOptions: SelectedOption[];
  image: ShopifyImage | null;
};

export type ProductOptionValue = {
  id: string;
  name: string;
};

export type ProductOption = {
  id: string;
  name: string;
  /** `ProductOption.values` is deprecated; the API returns objects now. */
  optionValues: ProductOptionValue[];
};

/** Trimmed shape used in grids and carousels — cheap to fetch, cheap to render. */
export type ProductCardData = {
  id: string;
  handle: string;
  title: string;
  vendor: string | null;
  availableForSale: boolean;
  featuredImage: ShopifyImage | null;
  priceRange: { minVariantPrice: MoneyV2; maxVariantPrice: MoneyV2 };
  compareAtPriceRange: { minVariantPrice: MoneyV2 } | null;
};

/** Full product detail. */
export type Product = ProductCardData & {
  description: string;
  descriptionHtml: string;
  images: ShopifyImage[];
  options: ProductOption[];
  variants: ProductVariant[];
  tags: string[];
  totalInventory: number | null;
};

export type Collection = {
  id: string;
  handle: string;
  title: string;
  description: string;
  image: ShopifyImage | null;
};

export type CollectionWithProducts = Collection & {
  products: ProductCardData[];
  pageInfo: PageInfo;
};

export type PageInfo = {
  hasNextPage: boolean;
  endCursor: string | null;
};

export type Paginated<T> = {
  items: T[];
  pageInfo: PageInfo;
};

export type CartLine = {
  id: string;
  quantity: number;
  cost: { totalAmount: MoneyV2; amountPerQuantity: MoneyV2; compareAtAmountPerQuantity: MoneyV2 | null };
  merchandise: {
    id: string;
    title: string;
    image: ShopifyImage | null;
    price: MoneyV2;
    compareAtPrice: MoneyV2 | null;
    availableForSale: boolean;
    quantityAvailable: number | null;
    selectedOptions: SelectedOption[];
    product: { id: string; handle: string; title: string; vendor: string | null };
  };
};

export type CartDiscountCode = {
  code: string;
  applicable: boolean;
};

export type CartDiscountAllocation = {
  discountedAmount: MoneyV2;
};

export type Cart = {
  id: string;
  /** The URL handed to Checkout Kit. Never open this in a plain WebView. */
  checkoutUrl: string;
  totalQuantity: number;
  lines: CartLine[];
  discountCodes: CartDiscountCode[];
  discountAllocations: CartDiscountAllocation[];
  /**
   * Tax and duty are intentionally absent: Shopify deprecated
   * `CartCost.totalTaxAmount`/`totalDutyAmount`. Final totals are settled in
   * checkout, which is exactly where Checkout Kit shows them.
   */
  cost: {
    subtotalAmount: MoneyV2;
    totalAmount: MoneyV2;
  };
};

export type ShopifyUserError = {
  field: string[] | null;
  message: string;
  code?: string | null;
};

/**
 * Product sort options exposed in the UI.
 *
 * Shopify uses two different enums for the same intent — `ProductCollectionSortKeys`
 * (inside a collection) and `ProductSortKeys` (search/all products) — and they
 * disagree on the "newest" member: `CREATED` vs `CREATED_AT`. The UI picks a
 * `SortId`; the query layer maps it to whichever enum that call site needs.
 */
export type SortId = 'featured' | 'newest' | 'price_asc' | 'price_desc' | 'title_asc';

export type SortOption = {
  id: SortId;
  label: string;
  /** ProductCollectionSortKeys member. */
  collectionSortKey: 'BEST_SELLING' | 'CREATED' | 'PRICE' | 'TITLE' | 'RELEVANCE';
  /** ProductSortKeys member. */
  searchSortKey: 'BEST_SELLING' | 'CREATED_AT' | 'PRICE' | 'TITLE' | 'RELEVANCE';
  reverse: boolean;
};

export const SORT_OPTIONS: SortOption[] = [
  {
    id: 'featured',
    label: 'Featured',
    collectionSortKey: 'BEST_SELLING',
    searchSortKey: 'BEST_SELLING',
    reverse: false,
  },
  {
    id: 'newest',
    label: 'Newest',
    collectionSortKey: 'CREATED',
    searchSortKey: 'CREATED_AT',
    reverse: true,
  },
  {
    id: 'price_asc',
    label: 'Price: low to high',
    collectionSortKey: 'PRICE',
    searchSortKey: 'PRICE',
    reverse: false,
  },
  {
    id: 'price_desc',
    label: 'Price: high to low',
    collectionSortKey: 'PRICE',
    searchSortKey: 'PRICE',
    reverse: true,
  },
  {
    id: 'title_asc',
    label: 'Name: A–Z',
    collectionSortKey: 'TITLE',
    searchSortKey: 'TITLE',
    reverse: false,
  },
];

export const DEFAULT_SORT = SORT_OPTIONS[0]!;
