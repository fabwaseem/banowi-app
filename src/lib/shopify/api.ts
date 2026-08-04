/**
 * Typed functions over the Storefront documents.
 *
 * Everything the UI touches goes through here, so screens never see a raw
 * GraphQL connection shape (`{ nodes, pageInfo }`) or an untyped response.
 */

import { storefront, throwOnUserErrors, ShopifyError } from './client';
import * as Q from './queries';
import type {
  Cart,
  Collection,
  CollectionWithProducts,
  Paginated,
  Product,
  ProductCardData,
  ShopFilters,
  ShopifyUserError,
  SortOption,
} from './types';

type Connection<T> = { nodes: T[]; pageInfo?: { hasNextPage: boolean; endCursor: string | null } };

const EMPTY_PAGE = { hasNextPage: false, endCursor: null };

/* ----------------------------------------------------------------- catalog */

/**
 * Collections that exist to group products for business logic, not to be
 * browsed.
 *
 * `frontpage`/`all` are auto-created by Shopify and rarely curated.
 * `bulk-buy-deals` backs the bulk-discount rule — a product is in it to become
 * *eligible* for a deal, so surfacing it as a category advertises a shelf that
 * was never meant to be a shelf.
 *
 * Filtered here rather than at each call site so one edit covers the home
 * tiles, the search browse chips and the shop category chips at once.
 */
const HIDDEN_COLLECTION_HANDLES = new Set(['frontpage', 'all', 'bulk-buy-deals']);

export async function fetchCollections(first = 24): Promise<Collection[]> {
  const data = await storefront<{ collections: Connection<Collection> }>(Q.GET_COLLECTIONS, {
    first,
  });
  return data.collections.nodes.filter((c) => !HIDDEN_COLLECTION_HANDLES.has(c.handle));
}

/* --------------------------------------------------------------- filtering */

/** Structured filters, for the collection-scoped path. */
type ProductFilterInput =
  | { available: boolean }
  | { price: { min?: number; max?: number } };

function toProductFilters(f: ShopFilters): ProductFilterInput[] {
  const filters: ProductFilterInput[] = [];
  if (f.inStockOnly) filters.push({ available: true });
  if (f.minPrice != null || f.maxPrice != null) {
    filters.push({
      price: {
        ...(f.minPrice != null ? { min: f.minPrice } : {}),
        ...(f.maxPrice != null ? { max: f.maxPrice } : {}),
      },
    });
  }
  return filters;
}

/**
 * The same intent as `toProductFilters`, encoded for `products(query:)`.
 *
 * The top-level products connection takes no `filters` argument, so the
 * all-products path has to say it in Shopify's search syntax instead. Price is
 * matched on `variants.price` because a product's price lives on its variants,
 * not on the product.
 *
 * `searchTerm` is folded in so the same builder serves both the shop grid and
 * a text search that wants to respect the active filters.
 */
export function buildProductQuery(f: ShopFilters, searchTerm?: string): string {
  const clauses: string[] = [];

  const term = searchTerm?.trim();
  // Parenthesised: without it, Shopify's parser binds the trailing ANDs to the
  // last word of a multi-word term and quietly widens the result set.
  if (term) clauses.push(`(${term})`);

  if (f.inStockOnly) clauses.push('available_for_sale:true');
  if (f.minPrice != null) clauses.push(`variants.price:>=${f.minPrice}`);
  if (f.maxPrice != null) clauses.push(`variants.price:<=${f.maxPrice}`);

  return clauses.join(' AND ');
}

export async function fetchCollectionPreview(
  handle: string,
  first = 8,
): Promise<{ collection: Collection; products: ProductCardData[] } | null> {
  const data = await storefront<{
    collection: (Collection & { products: Connection<ProductCardData> }) | null;
  }>(Q.GET_COLLECTION_PREVIEW, { handle, first });

  if (!data.collection) return null;
  const { products, ...collection } = data.collection;
  return { collection, products: products.nodes };
}

export async function fetchCollection(args: {
  handle: string;
  first?: number;
  after?: string | null;
  sort: SortOption;
  filters?: ShopFilters;
}): Promise<CollectionWithProducts> {
  const { handle, first = 20, after = null, sort, filters } = args;

  const data = await storefront<{
    collection: (Collection & { products: Connection<ProductCardData> }) | null;
  }>(Q.GET_COLLECTION, {
    handle,
    first,
    after,
    sortKey: sort.collectionSortKey,
    reverse: sort.reverse,
    // An empty list is a no-op to Shopify — verified against the live store,
    // `filters: []` and `filters: null` both return the full collection — so
    // there is no need to special-case "no filters selected".
    filters: filters ? toProductFilters(filters) : [],
  });

  if (!data.collection) {
    throw new ShopifyError(`Collection "${handle}" was not found.`, { status: 404 });
  }

  const { products, ...collection } = data.collection;
  return {
    ...collection,
    products: products.nodes,
    pageInfo: products.pageInfo ?? EMPTY_PAGE,
  };
}

type RawProduct = Omit<Product, 'images' | 'variants'> & {
  images: Connection<Product['images'][number]>;
  variants: Connection<Product['variants'][number]>;
};

export async function fetchProduct(handle: string): Promise<Product> {
  const data = await storefront<{ product: RawProduct | null }>(Q.GET_PRODUCT, { handle });

  if (!data.product) {
    throw new ShopifyError('This product is no longer available.', { status: 404 });
  }

  const { images, variants, ...rest } = data.product;
  return { ...rest, images: images.nodes, variants: variants.nodes };
}

export async function fetchRecommendations(productId: string): Promise<ProductCardData[]> {
  const data = await storefront<{ productRecommendations: ProductCardData[] | null }>(
    Q.GET_RECOMMENDATIONS,
    { productId },
  );
  return data.productRecommendations ?? [];
}

export async function searchProducts(args: {
  query: string;
  first?: number;
  after?: string | null;
  sort: SortOption;
}): Promise<Paginated<ProductCardData>> {
  const { query, first = 20, after = null, sort } = args;

  const data = await storefront<{ products: Connection<ProductCardData> }>(Q.SEARCH_PRODUCTS, {
    query,
    first,
    after,
    sortKey: sort.searchSortKey,
    reverse: sort.reverse,
  });

  return { items: data.products.nodes, pageInfo: data.products.pageInfo ?? EMPTY_PAGE };
}

/* -------------------------------------------------------------------- cart */

type RawCart = Omit<Cart, 'lines'> & { lines: Connection<Cart['lines'][number]> };
type CartMutationResult = { cart: RawCart | null; userErrors: ShopifyUserError[] };

function normalizeCart(raw: RawCart): Cart {
  return { ...raw, lines: raw.lines.nodes };
}

function unwrap(result: CartMutationResult | undefined, context: string): Cart {
  throwOnUserErrors(result?.userErrors, context);
  if (!result?.cart) throw new ShopifyError(`${context} failed.`);
  return normalizeCart(result.cart);
}

export async function fetchCart(id: string): Promise<Cart | null> {
  const data = await storefront<{ cart: RawCart | null }>(Q.GET_CART, { id });
  // Shopify expires carts after ~10 days of inactivity and then returns null.
  return data.cart ? normalizeCart(data.cart) : null;
}

export async function createCart(args: {
  variantId: string;
  quantity: number;
  discountCodes?: string[];
  attributes?: { key: string; value: string }[];
}): Promise<Cart> {
  const data = await storefront<{ cartCreate: CartMutationResult }>(Q.CART_CREATE, {
    input: {
      lines: [{ merchandiseId: args.variantId, quantity: args.quantity }],
      ...(args.discountCodes?.length ? { discountCodes: args.discountCodes } : {}),
      ...(args.attributes?.length ? { attributes: args.attributes } : {}),
    },
  });
  return unwrap(data.cartCreate, 'Adding to bag');
}

export async function addCartLine(args: {
  cartId: string;
  variantId: string;
  quantity: number;
}): Promise<Cart> {
  const data = await storefront<{ cartLinesAdd: CartMutationResult }>(Q.CART_LINES_ADD, {
    cartId: args.cartId,
    lines: [{ merchandiseId: args.variantId, quantity: args.quantity }],
  });
  return unwrap(data.cartLinesAdd, 'Adding to bag');
}

export async function updateCartLine(args: {
  cartId: string;
  lineId: string;
  quantity: number;
}): Promise<Cart> {
  const data = await storefront<{ cartLinesUpdate: CartMutationResult }>(Q.CART_LINES_UPDATE, {
    cartId: args.cartId,
    lines: [{ id: args.lineId, quantity: args.quantity }],
  });
  return unwrap(data.cartLinesUpdate, 'Updating your bag');
}

export async function removeCartLine(args: { cartId: string; lineId: string }): Promise<Cart> {
  const data = await storefront<{ cartLinesRemove: CartMutationResult }>(Q.CART_LINES_REMOVE, {
    cartId: args.cartId,
    lineIds: [args.lineId],
  });
  return unwrap(data.cartLinesRemove, 'Removing the item');
}

export async function updateCartAttributes(args: {
  cartId: string;
  attributes: { key: string; value: string }[];
}): Promise<Cart> {
  const data = await storefront<{ cartAttributesUpdate: CartMutationResult }>(
    Q.CART_ATTRIBUTES_UPDATE,
    { cartId: args.cartId, attributes: args.attributes },
  );
  return unwrap(data.cartAttributesUpdate, 'Updating your bag');
}

export async function applyDiscountCodes(args: {
  cartId: string;
  codes: string[];
}): Promise<Cart> {
  const data = await storefront<{ cartDiscountCodesUpdate: CartMutationResult }>(
    Q.CART_DISCOUNT_CODES_UPDATE,
    { cartId: args.cartId, discountCodes: args.codes },
  );
  return unwrap(data.cartDiscountCodesUpdate, 'Applying the discount');
}
