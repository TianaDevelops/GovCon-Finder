// Script to create Stripe products for GovScout Premium
// Run with: npx tsx server/seed-stripe-products.ts

import { getUncachableStripeClient } from './stripeClient';

async function createProducts() {
  const stripe = await getUncachableStripeClient();

  // Check if product already exists
  const existingProducts = await stripe.products.search({ 
    query: "name:'GovScout Premium'" 
  });

  if (existingProducts.data.length > 0) {
    console.log('GovScout Premium product already exists');
    console.log('Product ID:', existingProducts.data[0].id);
    
    // Get existing prices
    const prices = await stripe.prices.list({ 
      product: existingProducts.data[0].id, 
      active: true 
    });
    prices.data.forEach(price => {
      console.log(`Price ID: ${price.id}, Amount: $${(price.unit_amount || 0) / 100}/${price.recurring?.interval}`);
    });
    return;
  }

  // Create product
  const product = await stripe.products.create({
    name: 'GovScout Premium',
    description: 'Premium subscription for government contracting tools including onboarding checklist, AI summaries, and more.',
    metadata: {
      tier: 'premium',
      feature: 'onboarding_checklist',
    },
  });

  console.log('Created product:', product.id);

  // Create monthly price
  const monthlyPrice = await stripe.prices.create({
    product: product.id,
    unit_amount: 2900, // $29.00
    currency: 'usd',
    recurring: { interval: 'month' },
    metadata: {
      billing_cycle: 'monthly',
    },
  });

  console.log('Created monthly price:', monthlyPrice.id, '- $29/month');

  // Create annual price
  const annualPrice = await stripe.prices.create({
    product: product.id,
    unit_amount: 29000, // $290.00 (2 months free)
    currency: 'usd',
    recurring: { interval: 'year' },
    metadata: {
      billing_cycle: 'annual',
    },
  });

  console.log('Created annual price:', annualPrice.id, '- $290/year');

  console.log('\nDone! Products and prices have been created in Stripe.');
}

createProducts().catch(console.error);
