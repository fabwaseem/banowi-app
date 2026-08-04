/**
 * Storefront GraphQL documents.
 *
 * Image URLs are requested at explicit sizes via the `transform` arguments so
 * the CDN does the resizing — pulling a 2000px original into a 180px grid cell
 * was the single biggest scroll-jank source before this.
 */

export const MONEY_FRAGMENT = /* GraphQL */ `
  fragment Money on MoneyV2 {
    amount
    currencyCode
  }
`;

export const PRODUCT_CARD_FRAGMENT = /* GraphQL */ `
  fragment ProductCard on Product {
    id
    handle
    title
    vendor
    availableForSale
    featuredImage {
      url(transform: { maxWidth: 600, maxHeight: 600, preferredContentType: WEBP })
      altText
      width
      height
    }
    priceRange {
      minVariantPrice {
        ...Money
      }
      maxVariantPrice {
        ...Money
      }
    }
    compareAtPriceRange {
      minVariantPrice {
        ...Money
      }
    }
  }
  ${MONEY_FRAGMENT}
`;

export const CART_FRAGMENT = /* GraphQL */ `
  fragment CartParts on Cart {
    id
    checkoutUrl
    totalQuantity
    # Read back so syncPushToken can tell whether the device is already
    # tagged, and can preserve any other attributes when it rewrites the list.
    # (No backticks in here — this is inside a template literal.)
    attributes {
      key
      value
    }
    discountCodes {
      code
      applicable
    }
    # What Shopify actually took off. This is the number to show the buyer —
    # the app's configured label is only marketing copy and can drift.
    discountAllocations {
      discountedAmount {
        ...Money
      }
    }
    cost {
      subtotalAmount {
        ...Money
      }
      totalAmount {
        ...Money
      }
    }
    lines(first: 100) {
      nodes {
        id
        quantity
        cost {
          totalAmount {
            ...Money
          }
          amountPerQuantity {
            ...Money
          }
          compareAtAmountPerQuantity {
            ...Money
          }
        }
        merchandise {
          ... on ProductVariant {
            id
            title
            availableForSale
            quantityAvailable
            price {
              ...Money
            }
            compareAtPrice {
              ...Money
            }
            selectedOptions {
              name
              value
            }
            image {
              url(transform: { maxWidth: 300, maxHeight: 300, preferredContentType: WEBP })
              altText
              width
              height
            }
            product {
              id
              handle
              title
              vendor
            }
          }
        }
      }
    }
  }
  ${MONEY_FRAGMENT}
`;

/* ------------------------------------------------------------------ queries */

export const GET_COLLECTIONS = /* GraphQL */ `
  query GetCollections($first: Int!) {
    collections(first: $first, sortKey: UPDATED_AT, reverse: true) {
      nodes {
        id
        handle
        title
        description
        image {
          url(transform: { maxWidth: 800, maxHeight: 500, preferredContentType: WEBP })
          altText
          width
          height
        }
      }
    }
  }
`;

/** Home rail: one collection's first N products, by handle. */
export const GET_COLLECTION_PREVIEW = /* GraphQL */ `
  query GetCollectionPreview($handle: String!, $first: Int!) {
    collection(handle: $handle) {
      id
      handle
      title
      description
      products(first: $first, sortKey: BEST_SELLING) {
        nodes {
          ...ProductCard
        }
      }
    }
  }
  ${PRODUCT_CARD_FRAGMENT}
`;

export const GET_COLLECTION = /* GraphQL */ `
  query GetCollection(
    $handle: String!
    $first: Int!
    $after: String
    $sortKey: ProductCollectionSortKeys!
    $reverse: Boolean!
    # Availability and price. Collection-scoped products take structured
    # ProductFilter objects; the all-products path has no such argument and has
    # to express the same intent as a query string instead.
    $filters: [ProductFilter!]
  ) {
    collection(handle: $handle) {
      id
      handle
      title
      description
      image {
        url(transform: { maxWidth: 1200, maxHeight: 600, preferredContentType: WEBP })
        altText
        width
        height
      }
      products(
        first: $first
        after: $after
        sortKey: $sortKey
        reverse: $reverse
        filters: $filters
      ) {
        nodes {
          ...ProductCard
        }
        pageInfo {
          hasNextPage
          endCursor
        }
      }
    }
  }
  ${PRODUCT_CARD_FRAGMENT}
`;

export const GET_PRODUCT = /* GraphQL */ `
  query GetProduct($handle: String!) {
    product(handle: $handle) {
      ...ProductCard
      description
      descriptionHtml
      tags
      totalInventory
      images(first: 10) {
        nodes {
          url(transform: { maxWidth: 1200, maxHeight: 1200, preferredContentType: WEBP })
          altText
          width
          height
        }
      }
      options {
        id
        name
        optionValues {
          id
          name
        }
      }
      variants(first: 100) {
        nodes {
          id
          title
          availableForSale
          quantityAvailable
          price {
            ...Money
          }
          compareAtPrice {
            ...Money
          }
          selectedOptions {
            name
            value
          }
          image {
            url(transform: { maxWidth: 1200, maxHeight: 1200, preferredContentType: WEBP })
            altText
            width
            height
          }
        }
      }
    }
  }
  ${PRODUCT_CARD_FRAGMENT}
`;

export const GET_RECOMMENDATIONS = /* GraphQL */ `
  query GetRecommendations($productId: ID!) {
    productRecommendations(productId: $productId, intent: RELATED) {
      ...ProductCard
    }
  }
  ${PRODUCT_CARD_FRAGMENT}
`;

export const SEARCH_PRODUCTS = /* GraphQL */ `
  query SearchProducts(
    $query: String!
    $first: Int!
    $after: String
    $sortKey: ProductSortKeys!
    $reverse: Boolean!
  ) {
    products(query: $query, first: $first, after: $after, sortKey: $sortKey, reverse: $reverse) {
      nodes {
        ...ProductCard
      }
      pageInfo {
        hasNextPage
        endCursor
      }
    }
  }
  ${PRODUCT_CARD_FRAGMENT}
`;

export const GET_CART = /* GraphQL */ `
  query GetCart($id: ID!) {
    cart(id: $id) {
      ...CartParts
    }
  }
  ${CART_FRAGMENT}
`;

/* ---------------------------------------------------------------- mutations */

export const CART_CREATE = /* GraphQL */ `
  mutation CartCreate($input: CartInput!) {
    cartCreate(input: $input) {
      cart {
        ...CartParts
      }
      userErrors {
        field
        message
        code
      }
    }
  }
  ${CART_FRAGMENT}
`;

export const CART_LINES_ADD = /* GraphQL */ `
  mutation CartLinesAdd($cartId: ID!, $lines: [CartLineInput!]!) {
    cartLinesAdd(cartId: $cartId, lines: $lines) {
      cart {
        ...CartParts
      }
      userErrors {
        field
        message
        code
      }
    }
  }
  ${CART_FRAGMENT}
`;

export const CART_LINES_UPDATE = /* GraphQL */ `
  mutation CartLinesUpdate($cartId: ID!, $lines: [CartLineUpdateInput!]!) {
    cartLinesUpdate(cartId: $cartId, lines: $lines) {
      cart {
        ...CartParts
      }
      userErrors {
        field
        message
        code
      }
    }
  }
  ${CART_FRAGMENT}
`;

export const CART_LINES_REMOVE = /* GraphQL */ `
  mutation CartLinesRemove($cartId: ID!, $lineIds: [ID!]!) {
    cartLinesRemove(cartId: $cartId, lineIds: $lineIds) {
      cart {
        ...CartParts
      }
      userErrors {
        field
        message
        code
      }
    }
  }
  ${CART_FRAGMENT}
`;

export const CART_DISCOUNT_CODES_UPDATE = /* GraphQL */ `
  # discountCodes is [String!]! — non-null list. A nullable [String!] here is
  # rejected by the schema at request time, not at build time.
  mutation CartDiscountCodesUpdate($cartId: ID!, $discountCodes: [String!]!) {
    cartDiscountCodesUpdate(cartId: $cartId, discountCodes: $discountCodes) {
      cart {
        ...CartParts
      }
      userErrors {
        field
        message
        code
      }
    }
  }
  ${CART_FRAGMENT}
`;

export const CART_ATTRIBUTES_UPDATE = /* GraphQL */ `
  mutation CartAttributesUpdate($cartId: ID!, $attributes: [AttributeInput!]!) {
    cartAttributesUpdate(cartId: $cartId, attributes: $attributes) {
      cart {
        ...CartParts
      }
      userErrors {
        field
        message
        code
      }
    }
  }
  ${CART_FRAGMENT}
`;
