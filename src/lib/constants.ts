// Credit limits by subscription tier (max credits for display)
export const CREDIT_LIMITS = {
  FREE: 5,           // 15 first month, then 5/month - we show the recurring
  FREE_FIRST_MONTH: 15, // First month bonus for free users
  PRO: 100,
  LIFETIME_PRO: 100, // Same as Pro
  ENTERPRISE: Infinity, // Truly unlimited
} as const;

// Credits ADDED when subscribing/upgrading to each tier
export const CREDITS_ON_SUBSCRIBE = {
  FREE: 15,       // Initial credits for new accounts (first month bonus)
  PRO: 100,       // +100 on upgrade to Pro
  LIFETIME_PRO: 100, // +100 on lifetime purchase
  ENTERPRISE: 999999, // Unlimited for Enterprise
} as const;

// Video storage limits by subscription tier
export const VIDEO_LIMITS = {
  FREE: 5,
  PRO: 50,
  LIFETIME_PRO: 50, // Same as Pro
  ENTERPRISE: 150, // Still 150 for enterprise
} as const;

export const VIDEO_LIMIT_OVERRIDE_USER_IDS = [
  '4ff8eac4-b7fb-4f1c-982a-96f9a174fed3',
] as const;

// Product IDs for each tier (LIVE) - Updated with active products
export const PRODUCT_IDS = {
  PRO: "prod_Tta1SjbGOkMC9Y",          // New active Pro Plan
  PRO_FREE: "prod_UBR6V6RBbFuU8C",     // Free Pro Plan ($0/month)
  LIFETIME_PRO: "prod_TvijNGx6gZshVh",  // Lifetime Pro Plan (original)
  LIFETIME_PRO_SPRING: "prod_UEAQxZzRuMKlit", // Lifetime Pro $49.99 (Spring Break)
  LIFETIME_PRO_EASTER: "prod_UHKnnaVa4lTO3F", // Lifetime Pro $39.99 (Easter Break)
  ENTERPRISE: "prod_Tp5QE3xtAxkWBk",
} as const;

// Price IDs for each tier (for checkout - LIVE) - $9.99 Pro pricing
export const PRICE_IDS = {
  PRO: "price_1SvmrgBqaHXv2MOEuoATaxUB",       // $9.99/month - NEW active price
  LIFETIME_PRO: "price_1TIm7bBqaHXv2MOED0HLIbdx", // $39.99 one-time (Easter Break)
  ENTERPRISE: "price_1SrRFgBqaHXv2MOEqi7RF2s3", // $49.99/month
} as const;

// Annual Price IDs for each tier (for checkout - LIVE) - Updated
export const ANNUAL_PRICE_IDS = {
  PRO: "price_1TFi06BqaHXv2MOE5YFtXaDS",       // $119.88/year ($9.99/mo)
  LIFETIME_PRO: "price_1TIm7bBqaHXv2MOED0HLIbdx", // $39.99 one-time (Easter Break)
  ENTERPRISE: "price_1TFi07BqaHXv2MOEELhOBe9u",  // $599.88/year ($49.99/mo)
} as const;

// Annual Product IDs for each tier (LIVE) - Updated with active products
export const ANNUAL_PRODUCT_IDS = {
  PRO: "prod_UEAKd4kTfxFQ7v",          // Pro Plan (Annual) - $119.88/yr
  LIFETIME_PRO: "prod_UHKnnaVa4lTO3F",  // Lifetime Pro $39.99 (Easter Break)
  ENTERPRISE: "prod_UEAKZBKFT6QnJ8",    // Enterprise Plan (Annual) - $599.88/yr
} as const;

// Credit pack (one-time purchase)
export const CREDIT_PACK = {
  PRICE_ID: "price_1TIm1IBqaHXv2MOEPs8sqGAH",
  PRODUCT_ID: "prod_UHKg9xfFPvDsj6",
  CREDITS: 10,
  PRICE_CENTS: 99,
} as const;

// Tier names for display
export type SubscriptionTier = 'free' | 'pro' | 'lifetime_pro' | 'enterprise';

// Get tier name based on subscription product ID (works for both monthly and annual)
export const getTierName = (productId?: string | null): SubscriptionTier => {
  if (!productId) return 'free';
  
  switch (productId) {
    case PRODUCT_IDS.LIFETIME_PRO:
    case PRODUCT_IDS.LIFETIME_PRO_SPRING:
    case PRODUCT_IDS.LIFETIME_PRO_EASTER:
      return 'lifetime_pro';
    case PRODUCT_IDS.PRO:
    case PRODUCT_IDS.PRO_FREE:
    case ANNUAL_PRODUCT_IDS.PRO:
      return 'pro';
    case PRODUCT_IDS.ENTERPRISE:
    case ANNUAL_PRODUCT_IDS.ENTERPRISE:
      return 'enterprise';
    default:
      return 'free';
  }
};

// Check if user is on enterprise tier
export const isEnterpriseTier = (productId?: string | null): boolean => {
  return productId === PRODUCT_IDS.ENTERPRISE || productId === ANNUAL_PRODUCT_IDS.ENTERPRISE;
};

// Check if user is on free tier (for watermark, transcription lock, etc.)
export const isFreeTier = (productId?: string | null): boolean => {
  return !productId || getTierName(productId) === 'free';
};

// Check if user is on lifetime pro
export const isLifetimeProTier = (productId?: string | null): boolean => {
  return productId === PRODUCT_IDS.LIFETIME_PRO || productId === PRODUCT_IDS.LIFETIME_PRO_SPRING || productId === PRODUCT_IDS.LIFETIME_PRO_EASTER;
};

// Get display name for tier
export const getTierDisplayName = (productId?: string | null): string => {
  const tier = getTierName(productId);
  switch (tier) {
    case 'lifetime_pro':
      return 'Lifetime Pro';
    case 'pro':
      return 'Pro';
    case 'enterprise':
      return 'Enterprise';
    default:
      return 'Free';
  }
};

// Get credit limit based on subscription product ID
export const getCreditLimit = (productId?: string | null): number => {
  const tier = getTierName(productId);
  switch (tier) {
    case 'lifetime_pro':
      return CREDIT_LIMITS.LIFETIME_PRO;
    case 'pro':
      return CREDIT_LIMITS.PRO;
    case 'enterprise':
      return CREDIT_LIMITS.ENTERPRISE;
    default:
      return CREDIT_LIMITS.FREE;
  }
};

// Get video storage limit based on subscription product ID
export const getVideoLimit = (productId?: string | null): number => {
  const tier = getTierName(productId);
  switch (tier) {
    case 'lifetime_pro':
      return VIDEO_LIMITS.LIFETIME_PRO;
    case 'pro':
      return VIDEO_LIMITS.PRO;
    case 'enterprise':
      return VIDEO_LIMITS.ENTERPRISE;
    default:
      return VIDEO_LIMITS.FREE;
  }
};

export const getVideoLimitForUser = ({
  productId,
  userId,
  isAdmin = false,
}: {
  productId?: string | null;
  userId?: string | null;
  isAdmin?: boolean;
}): number => {
  if (isAdmin) return VIDEO_LIMITS.ENTERPRISE;
  if (userId && VIDEO_LIMIT_OVERRIDE_USER_IDS.includes(userId as (typeof VIDEO_LIMIT_OVERRIDE_USER_IDS)[number])) {
    return VIDEO_LIMITS.ENTERPRISE;
  }

  return getVideoLimit(productId);
};

// Check if user can upgrade to a higher tier
export const canUpgradeTo = (currentProductId: string | null | undefined, targetTier: SubscriptionTier): boolean => {
  const tierOrder: SubscriptionTier[] = ['free', 'pro', 'lifetime_pro', 'enterprise'];
  const currentTier = getTierName(currentProductId);
  const currentIndex = tierOrder.indexOf(currentTier);
  const targetIndex = tierOrder.indexOf(targetTier);
  return targetIndex > currentIndex;
};

// Get the next upgrade tier
export const getNextUpgradeTier = (currentProductId: string | null | undefined): SubscriptionTier | null => {
  const tier = getTierName(currentProductId);
  switch (tier) {
    case 'free':
      return 'pro';
    case 'pro':
    case 'lifetime_pro':
      return 'enterprise';
    case 'enterprise':
      return null; // Already at max
    default:
      return 'pro';
  }
};
