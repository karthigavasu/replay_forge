export const demoInvestigation = {
  id: 'RF-2481',
  title: 'Cart total includes a removed product',
  report: 'When I remove one product from my shopping cart, the total price still includes the removed product.',
  area: 'cart / totals',
  updated: 'Updated 8 min ago',
  steps: [
    { title: 'Open the storefront', detail: 'Navigate to the sample shop', time: '0:00', state: 'done' },
    { title: 'Add two products', detail: 'Canvas Tote · Field Bottle', time: '0:08', state: 'done' },
    { title: 'Remove one product', detail: 'Remove Field Bottle from cart', time: '0:14', state: 'done' },
    { title: 'Observe the subtotal', detail: 'Subtotal still includes the removed product', time: '0:17', state: 'issue' },
  ],
  before: [{ name: 'Canvas Tote', price: '$32.00' }, { name: 'Field Bottle', price: '$36.00' }],
  after: [{ name: 'Canvas Tote', price: '$32.00' }],
  rootCause: 'The displayed subtotal may be retaining the previous cart snapshot after a product is removed.',
  proposedFix: 'Recompute the subtotal from the updated cart state after the remove action completes.',
};
